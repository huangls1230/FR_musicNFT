// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";

/// @title 回声票夹 · 一场音乐节对应一份门票合约
/// @notice 课堂主线是 007 号票。别的场次也可以有 007，因为合约地址不同。
contract FestivalTicket is ERC721 {
    // immutable 在部署时写入一次。分开记录发票人和场次，不能由前端临时指定。
    address public immutable organizer;
    uint256 public immutable edition;

    error OnlyOrganizer();
    error InvalidTicketNumber();
    error AlreadyIssued(uint256 tokenId);

    // 检票员只负责核销。每次出示都由当前持有人亲自发起，不能代发。
    address public immutable gate;
    uint256 public constant WINDOW = 120 seconds;

    struct Request {
        uint256 serial;    // 本场递增的请求号。清空请求后也不重用旧号。
        uint256 deadline;  // 区块时间，截止时刻起失效。
    }

    uint256 private nextSerial;
    mapping(uint256 => Request) public requests;
    mapping(uint256 => uint256) public admittedAt; // 零表示未用，非零为首次入场时间。

    error InvalidGate();
    error OnlyGate();
    error WrongHolder();
    error AlreadyUsed();
    error StaleRequest();
    error ExpiredRequest();

    event Presented(uint256 indexed tokenId, address indexed holder, uint256 serial, uint256 deadline);
    event Admitted(uint256 indexed tokenId, address indexed holder, uint256 serial);

    constructor(uint256 edition_, address gate_) ERC721("Echo Festival", "ECHO") {
        if (gate_ == address(0) || gate_ == msg.sender) revert InvalidGate();
        gate = gate_;
        organizer = msg.sender;
        edition = edition_;
    }

    /// @notice 发到学生地址即完成领票，没有额外的购买或认领步骤。
    /// @dev 先检查权限和参数，再进入标准库。_safeMint 会检查接收地址，
    ///      并发出从零地址到学生的 Transfer 事件，供课堂核对。
    function issue(address student, uint256 tokenId) external {
        if (msg.sender != organizer) revert OnlyOrganizer();
        if (tokenId == 0) revert InvalidTicketNumber();
        if (_ownerOf(tokenId) != address(0)) revert AlreadyIssued(tokenId);
        _safeMint(student, tokenId);
    }

    /// @notice 持票人现场出示。截图无法从当前持有人账户发送这笔交易。
    /// @dev 本次请求默认绑定本合约和票号，任何转移都会清空它。
    ///      再次出示覆盖旧请求。请求号是公开的顺序标识，不是保密口令。
    function present(uint256 tokenId) external {
        if (ownerOf(tokenId) != msg.sender) revert WrongHolder();
        if (admittedAt[tokenId] != 0) revert AlreadyUsed();

        uint256 serial = ++nextSerial;
        uint256 deadline = block.timestamp + WINDOW;
        requests[tokenId] = Request(serial, deadline);
        emit Presented(tokenId, msg.sender, serial, deadline);
    }

    /// @notice 检票员核对现场账户后，按当时看见的持有人与请求号提交。
    /// @dev 读页面和真正打包之间可能发生转赠。所有条件在一笔交易中重新判断，
    ///      所以两个入口同时查到未用，也只有先执行的一笔可以成功。
    function admit(uint256 tokenId, address expectedHolder, uint256 serial) external {
        if (msg.sender != gate) revert OnlyGate();
        if (ownerOf(tokenId) != expectedHolder) revert WrongHolder();
        if (admittedAt[tokenId] != 0) revert AlreadyUsed();

        Request memory current = requests[tokenId];
        if (serial == 0 || serial != current.serial) revert StaleRequest();
        if (block.timestamp >= current.deadline) revert ExpiredRequest();

        // 保留原 NFT 和持有人，只消耗入场资格。仓库以这个时间为准。
        admittedAt[tokenId] = block.timestamp;
        delete requests[tokenId];
        emit Admitted(tokenId, expectedHolder, serial);
    }

    /// @dev ERC-721 的普通、授权、安全转移最终都经过 _update。
    ///      在共同入口拦截已用票，避免只禁用网页按钮而遗漏其他调用路径。
    function _update(address to, uint256 tokenId, address auth)
        internal override returns (address)
    {
        if (admittedAt[tokenId] != 0) revert AlreadyUsed();
        address from = super._update(to, tokenId, auth);
        if (from != address(0)) delete requests[tokenId];
        return from;
    }

    /// @notice 票面资料可离线解码。归属变化要调用 ownerOf，不能信任旧图片。
    /// @dev 把静态信息编码成 data URI，机房不需要配置外部文件服务器。
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        _requireOwned(tokenId);
        string memory label = string.concat(
            "ECHO ", Strings.toString(edition), " #", Strings.toString(tokenId)
        );
        bytes memory svg = abi.encodePacked(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 240">',
            '<rect width="400" height="240" fill="#18182a"/>',
            '<circle cx="325" cy="60" r="120" fill="#b9a4ff"/>',
            '<text x="24" y="205" font-size="32" fill="#fff">', label, '</text></svg>'
        );
        bytes memory json = abi.encodePacked(
            '{"name":"', label, '","image":"data:image/svg+xml;base64,', Base64.encode(svg), '"}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(json));
    }
}

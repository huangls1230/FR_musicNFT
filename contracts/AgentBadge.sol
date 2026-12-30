// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/// @dev 只开放客服需要的两个查询入口。这里不提供任何写门票的方法。
interface ITicketReader {
    function ownerOf(uint256 id) external view returns (address);
    function admittedAt(uint256 id) external view returns (uint256);
}

/// @dev ERC-5192 的最小接口。绑定关系和“今天是否上班”是两条独立规则。
interface IERC5192 {
    event Locked(uint256 tokenId);
    event Unlocked(uint256 tokenId);
    function locked(uint256 tokenId) external view returns (bool);
}

/// @title 音乐节 AI 客服工牌
/// @notice 一场活动、一名客服、一张工牌。刻意不做复杂的多部门权限系统。
/// @dev 门票代表可转赠的入场资格，工牌绑定固定服务地址，二者生命周期不同。
contract AgentBadge is ERC721, IERC5192 {
    uint256 public constant BADGE = 1;
    address public immutable organizer;
    address public immutable agent;
    address public immutable venue;
    bool public active;

    event DutyChanged(bool active);
    error OnlyOrganizer();
    error InvalidBinding();
    error BadgeExists();
    error NoBadge();
    error LockedBadge();
    error OffDuty();
    error WrongVenue();
    error OnlyAgent();
    error NotYourTicket();

    constructor(address venue_, address agent_) ERC721("Echo Service", "STAFF") {
        if (venue_.code.length == 0 || agent_ == address(0) || agent_ == msg.sender) {
            revert InvalidBinding();
        }
        organizer = msg.sender;
        venue = venue_;
        agent = agent_;
    }

    modifier onlyOrganizer() {
        if (msg.sender != organizer) revert OnlyOrganizer();
        _;
    }

    /// @notice 只有主办方可以发牌，不允许领牌人自己为自己授权。
    function issue() external onlyOrganizer {
        if (_ownerOf(BADGE) != address(0)) revert BadgeExists();
        active = true;
        _safeMint(agent, BADGE);
        emit Locked(BADGE);
        emit DutyChanged(true);
    }

    /// @notice 停牌只关闭工具权限，不销毁 NFT，不改学生的入场资格。
    function setActive(bool enabled) external onlyOrganizer {
        if (_ownerOf(BADGE) == address(0)) revert NoBadge();
        active = enabled;
        emit DutyChanged(enabled);
    }

    function locked(uint256 id) public view override returns (bool) {
        _requireOwned(id);
        return true;
    }

    function supportsInterface(bytes4 interfaceId) public view override returns (bool) {
        return interfaceId == type(IERC5192).interfaceId || super.supportsInterface(interfaceId);
    }

    // 只允许第一次铸造。即使有人拿到 approve 授权，也不能借其他入口转出。
    function _update(address to, uint256 id, address auth) internal override returns (address) {
        if (_ownerOf(id) != address(0)) revert LockedBadge();
        return super._update(to, id, auth);
    }

    /// @notice 每次调用时都重新验证工牌、场次和持有人，返回零或真实入场时间。
    /// @dev student 由教学会话提供。合约只能核对地址，无法替代现实身份认证。
    ///      此限制作用于客服工具，链上公开的票态依旧可被直接读取。
    function inspect(address show, address student, uint256 id) external view returns (uint256) {
        if (msg.sender != agent) revert OnlyAgent();
        if (_ownerOf(BADGE) != msg.sender || !locked(BADGE)) revert NoBadge();
        if (!active) revert OffDuty();
        if (show != venue) revert WrongVenue();
        ITicketReader ticket = ITicketReader(venue);
        if (ticket.ownerOf(id) != student) revert NotYourTicket();
        return ticket.admittedAt(id);
    }
}

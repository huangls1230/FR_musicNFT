// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/// @notice 第 8 次课供教师部署的一张样票。学生只需调用查询接口。
/// @dev 继承的 ERC-721 仍可转让。“只读”描述本次练习，没有给合约加锁。
contract ReadOnlySample is ERC721 {
    constructor(address student) ERC721("Echo Sample", "DEMO") {
        _safeMint(student, 7); // 票面的 007 在链上是整数 7。
    }

    /// @dev 故意给一个缺失的图片路径，观察票面资源与所有权的差别。
    function tokenURI(uint256 id) public view override returns (string memory) {
        _requireOwned(id);
        return 'data:application/json,{"name":"Echo #007","image":"missing-poster.svg"}';
    }
}

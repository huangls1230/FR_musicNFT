// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {ERC1155} from "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";

/// 第 19–20 次课对照实验，独立部署，不接入检票台。
/// 同一类贴纸有多份。balanceOf 需要同时传入地址和种类。
contract StickerSample is ERC1155 {
    constructor(address student) ERC1155("") {
        _mint(student, 1, 3, ""); // 三枚同款贴纸
        _mint(student, 2, 1, ""); // 一枚另一款贴纸
    }
}

/// @notice 摘取 ERC-4907 的临时使用权思路供课堂阅读，未实现完整标准。
///         例如甲把相机借给乙，归属仍是甲。本项目主线的门票是直接转赠。
contract LoanSample is ERC721 {
    address private borrower;
    uint64 public expires;

    constructor(address student) ERC721("Camera", "CAM") {
        _safeMint(student, 1);
    }

    function setUser(address user, uint64 until) external {
        require(msg.sender == ownerOf(1), "owner only");
        borrower = user;
        expires = until;
    }

    function userOf() external view returns (address) {
        return block.timestamp < expires ? borrower : address(0);
    }

    // 转移归属时终止旧借用。
    function _update(address to, uint256 id, address auth) internal override returns (address) {
        address from = super._update(to, id, auth);
        delete borrower;
        delete expires;
        return from;
    }
}

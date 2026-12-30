const { ethers, network } = require("hardhat");
const assert = require("node:assert/strict");

describe("第 19–20 次课 · 同类多份和限时使用", () => {
  it("ERC-1155 每一类都有自己的余额", async () => {
    const [, a] = await ethers.getSigners();
    const stickers = await ethers.deployContract("StickerSample", [a.address]);
    assert.equal(await stickers.balanceOf(a.address, 1), 3n);
    assert.equal(await stickers.balanceOf(a.address, 2), 1n);
  });
  it("临时借用到期，归属不变", async () => {
    const [, a, b] = await ethers.getSigners();
    const sample = await ethers.deployContract("LoanSample", [a.address]);
    const until = (await ethers.provider.getBlock("latest")).timestamp + 60;
    await sample.connect(a).setUser(b.address, until);
    assert.equal(await sample.userOf(), b.address);
    await network.provider.send("evm_setNextBlockTimestamp", [until]);
    await network.provider.send("evm_mine");
    assert.equal(await sample.userOf(), ethers.ZeroAddress);
    assert.equal(await sample.ownerOf(1), a.address);
  });
});

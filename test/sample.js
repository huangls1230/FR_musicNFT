const { ethers } = require("hardhat");
const assert = require("node:assert/strict");

describe("第 8 次课 · 样票", () => {
  it("可以单独验证接口、持有人和票面，不存在的编号会失败", async () => {
    const [, a] = await ethers.getSigners();
    const sample = await ethers.deployContract("ReadOnlySample", [a.address]);
    assert.equal(await sample.supportsInterface("0x80ac58cd"), true);
    assert.equal(await sample.ownerOf(7), a.address);
    assert.match(await sample.tokenURI(7), /missing-poster/);
    await assert.rejects(sample.ownerOf(8), /ERC721NonexistentToken/);
  });
});

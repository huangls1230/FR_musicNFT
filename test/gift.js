const assert = require("node:assert/strict");
const { ethers } = require("hardhat");
const { setup } = require("./setup");

describe("第 15–16 次课 · 授权与转赠", () => {
  it("授权不改归属，撤销后乙不能代转，甲仍能直接赠票", async () => {
    const { ticket, a, b } = await setup();
    await ticket.issue(a.address, 7);
    const wallet = ticket.connect(a);
    await wallet.approve(b.address, 7);
    assert.equal(await ticket.ownerOf(7), a.address);
    assert.equal(await ticket.getApproved(7), b.address);
    await wallet.approve(ethers.ZeroAddress, 7);
    await assert.rejects(
      ticket.connect(b).transferFrom(a.address, b.address, 7),
      /ERC721InsufficientApproval/
    );
    await wallet.safeTransferFrom(a.address, b.address, 7);
    assert.equal(await ticket.ownerOf(7), b.address);
    assert.equal(await ticket.balanceOf(a.address), 0n);
    assert.equal(await ticket.balanceOf(b.address), 1n);
  });

  it("转赠后清空单票授权，旧持有人不能继续转赠", async () => {
    const { ticket, a, b, org } = await setup();
    await ticket.issue(a.address, 7);
    await ticket.connect(a).approve(org.address, 7);
    await ticket.connect(a).safeTransferFrom(a.address, b.address, 7);
    assert.equal(await ticket.getApproved(7), ethers.ZeroAddress);
    await assert.rejects(
      ticket.connect(a).transferFrom(b.address, a.address, 7),
      /ERC721InsufficientApproval/
    );
  });
});

const assert = require("node:assert/strict");
const { ethers } = require("hardhat");
const { setup } = require("./setup");

describe("第 9–14 次课 · 发票", () => {
  it("从零地址到甲的 Transfer、归属和 007 票面一致", async () => {
    const { ticket, a } = await setup();
    await (await ticket.issue(a.address, 7)).wait();
    const logs = await ticket.queryFilter(ticket.filters.Transfer());
    assert.equal(logs.length, 1);
    assert.deepEqual([...logs[0].args], [ethers.ZeroAddress, a.address, 7n]);
    assert.equal(await ticket.ownerOf(7), a.address);
    const data = (await ticket.tokenURI(7)).split(",")[1];
    const meta = JSON.parse(Buffer.from(data, "base64"));
    assert.equal(meta.name, "ECHO 1 #7");
    assert.match(meta.image, /^data:image\/svg\+xml;base64,/);
  });

  it("重号、越权、零号和空地址发票失败，原记录不变", async () => {
    const { ticket, a, b } = await setup();
    await ticket.issue(a.address, 7);
    await assert.rejects(ticket.issue(b.address, 7), /AlreadyIssued/);
    await assert.rejects(ticket.connect(a).issue(b.address, 8), /OnlyOrganizer/);
    await assert.rejects(ticket.issue(b.address, 0), /InvalidTicketNumber/);
    await assert.rejects(ticket.issue(ethers.ZeroAddress, 8), /ERC721InvalidReceiver/);
    assert.equal(await ticket.ownerOf(7), a.address);
    assert.equal(await ticket.balanceOf(b.address), 0n);
  });
});

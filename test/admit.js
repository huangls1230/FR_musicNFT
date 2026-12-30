const { ethers, network } = require("hardhat");
const assert = require("node:assert/strict");
const { setup } = require("./setup");

async function start() {
  const roles = await setup();
  const { ticket, a, b, gate } = roles;
  await ticket.issue(a.address, 7);
  return { ...roles, alice: ticket.connect(a), bob: ticket.connect(b), desk: ticket.connect(gate) };
}

describe("第 17–18 次课 · 一次入场", () => {
  it("未出示、错人、错角色、旧请求都失败", async () => {
    const { a, b, ticket, desk, alice, bob } = await start();
    await assert.rejects(desk.admit(7, a.address, 0), /StaleRequest/);
    await assert.rejects(bob.present(7), /WrongHolder/);
    await alice.present(7);
    await assert.rejects(ticket.admit(7, a.address, 1), /OnlyGate/);
    await assert.rejects(desk.admit(7, b.address, 1), /WrongHolder/);
    await alice.present(7);
    await assert.rejects(desk.admit(7, a.address, 1), /StaleRequest/);
    assert.equal(await ticket.admittedAt(7), 0n);
  });

  it("转给乙使甲的请求失效，即使转回甲也不会恢复", async () => {
    const { a, b, alice, bob, desk } = await start();
    await alice.present(7);
    await alice.transferFrom(a.address, b.address, 7);
    await assert.rejects(desk.admit(7, a.address, 1), /WrongHolder/);
    await bob.safeTransferFrom(b.address, a.address, 7);
    await assert.rejects(desk.admit(7, a.address, 1), /StaleRequest/);
    await alice.present(7);
    await desk.admit(7, a.address, 2);
  });

  it("到期边界拒绝，重新出示才可入场", async () => {
    const { a, alice, desk } = await start();
    await alice.present(7);
    const { deadline } = await alice.requests(7);
    await network.provider.send("evm_setNextBlockTimestamp", [Number(deadline)]);
    await assert.rejects(desk.admit(7, a.address, 1), /ExpiredRequest/);
    await alice.present(7);
    await desk.admit(7, a.address, 2);
  });

  it("并发核销仅一笔成功，已用票仍归乙，所有转移入口被锁定", async () => {
    const { ticket, a, b, alice, bob, desk } = await start();
    await alice.safeTransferFrom(a.address, b.address, 7);
    await bob.approve(a.address, 7);
    await bob.present(7);
    const attempts = await Promise.allSettled(
      [1, 2].map(async () => {
        const tx = await desk.admit(7, b.address, 1);
        return tx.wait();
      })
    );
    assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal((await ticket.queryFilter(ticket.filters.Admitted())).length, 1);
    assert.equal(await ticket.ownerOf(7), b.address);
    assert.ok((await ticket.admittedAt(7)) > 0n);
    assert.equal((await ticket.requests(7)).serial, 0n);
    await assert.rejects(desk.admit(7, b.address, 1), /AlreadyUsed/);
    await assert.rejects(bob.present(7), /AlreadyUsed/);
    await assert.rejects(alice.transferFrom(b.address, a.address, 7), /AlreadyUsed/);
    await assert.rejects(bob.safeTransferFrom(b.address, a.address, 7), /AlreadyUsed/);
    await assert.rejects(
      bob["safeTransferFrom(address,address,uint256,bytes)"](b.address, a.address, 7, "0x"),
      /AlreadyUsed/
    );
  });

  it("拒绝空检票地址和主办方兼任", async () => {
    const { org } = await setup();
    for (const addr of [ethers.ZeroAddress, org.address]) {
      await assert.rejects(ethers.deployContract("FestivalTicket", [1, addr]), /InvalidGate/);
    }
  });
});

const assert = require("node:assert/strict");
const { ethers } = require("hardhat");
const { setup } = require("./setup");

async function classroom() {
  const roles = await setup();
  const { ticket, agent, a } = roles;
  const address = await ticket.getAddress();
  const badge = await ethers.deployContract("AgentBadge", [address, agent.address]);
  await ticket.issue(a.address, 7);
  return { ...roles, address, badge, service: badge.connect(agent) };
}
describe("第 24–26 次课 · 只读工牌", () => {
  it("只允许主办方首次发牌，声明 ERC-5192，绑定后不能转移", async () => {
    const { badge, service, agent, b } = await classroom();
    await assert.rejects(badge.locked(1), /ERC721NonexistentToken/);
    await assert.rejects(service.issue(), /OnlyOrganizer/);
    await assert.rejects(badge.setActive(true), /NoBadge/);
    await badge.issue();
    assert.equal(await badge.supportsInterface("0xb45a3c0e"), true);
    assert.equal(await badge.locked(1), true);
    assert.equal((await badge.queryFilter(badge.filters.Locked())).length, 1);
    await assert.rejects(badge.issue(), /BadgeExists/);
    await service.approve(b.address, 1);
    await assert.rejects(badge.connect(b).transferFrom(agent.address, b.address, 1), /LockedBadge/);
    await assert.rejects(service.safeTransferFrom(agent.address, b.address, 1), /LockedBadge/);
  });
  it("无牌、错人、错场或错调用者均被拒绝，不能代为核销", async () => {
    const { service, badge, address, b, a, ticket, agent } = await classroom();
    await assert.rejects(service.inspect(address, a.address, 7), /NoBadge/);
    await badge.issue();
    await assert.rejects(badge.inspect(address, a.address, 7), /OnlyAgent/);
    await assert.rejects(service.inspect(b.address, a.address, 7), /WrongVenue/);
    await assert.rejects(service.inspect(address, b.address, 7), /NotYourTicket/);
    assert.equal(await service.inspect(address, a.address, 7), 0n);
    await ticket.connect(a).present(7);
    await assert.rejects(ticket.connect(agent).admit(7, a.address, 1), /OnlyGate/);
  });
  it("停牌后人工仍可核销，复岗查询得到最新时间", async () => {
    const { service, badge, address, a, ticket, gate } = await classroom();
    await badge.issue();
    await assert.rejects(service.setActive(false), /OnlyOrganizer/);
    await badge.setActive(false);
    await assert.rejects(service.inspect(address, a.address, 7), /OffDuty/);
    await ticket.connect(a).present(7);
    await ticket.connect(gate).admit(7, a.address, 1);
    await badge.setActive(true);
    assert.ok((await service.inspect(address, a.address, 7)) > 0n);
  });
});

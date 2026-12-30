const { ethers } = require("hardhat");

// 第 15–16 次课。让学生先猜每次调用后 ownerOf 和 getApproved 各会返回谁。
async function main() {
  const [, a, b, gate] = await ethers.getSigners();
  const ticket = await ethers.deployContract("FestivalTicket", [1, gate.address]);
  await ticket.waitForDeployment();
  async function inspect(step, tx) {
    await tx.wait();
    console.log(step, "持有人", await ticket.ownerOf(7), "获授权人", await ticket.getApproved(7));
  }
  await inspect("发给甲", await ticket.issue(a.address, 7));
  const wallet = ticket.connect(a);
  await inspect("授权乙", await wallet.approve(b.address, 7));
  await inspect("撤销授权", await wallet.approve(ethers.ZeroAddress, 7));
  await inspect("甲转给乙", await wallet.safeTransferFrom(a.address, b.address, 7));
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

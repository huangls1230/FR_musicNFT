// 在临时链上把 007 发给学生甲。运行结束，链随进程退出。
const { ethers } = require("hardhat");

async function main() {
  const [org, a, , gate] = await ethers.getSigners();
  const ticket = await ethers.deployContract("FestivalTicket", [1, gate.address]);
  await ticket.waitForDeployment();
  const tx = await ticket.connect(org).issue(a.address, 7);
  const receipt = await tx.wait();
  console.log("本场合约", await ticket.getAddress(), "发票区块", receipt.blockNumber);
  console.log("007 持有人", await ticket.ownerOf(7));
  console.log("Transfer", receipt.logs[0].args);
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

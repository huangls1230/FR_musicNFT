const { ethers } = require("hardhat");

// 统一课堂角色顺序，和网页一致。每个用例单独部署，避免上一题改变下一题。
async function setup(edition = 1) {
  const [org, a, b, gate, agent] = await ethers.getSigners();
  const ticket = await ethers.deployContract("FestivalTicket", [edition, gate.address]);
  await ticket.waitForDeployment();
  return { org, a, b, gate, agent, ticket };
}
module.exports = { setup };

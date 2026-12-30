const { ethers } = require("hardhat");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

async function read() {
  const [, student] = await ethers.getSigners();
  const ticket = await ethers.deployContract("ReadOnlySample", [student.address]);
  await ticket.waitForDeployment();
  const uri = await ticket.tokenURI(7);
  const meta = JSON.parse(uri.slice(uri.indexOf(",") + 1));
  const poster = fs.existsSync(path.join(__dirname, meta.image));
  const holder = await ticket.ownerOf(7);
  console.log("票面", meta.name, "海报", poster ? "已载入" : "缺失");
  console.log("本地链", (await ethers.provider.getNetwork()).chainId, "合约", await ticket.getAddress());
  console.log("支持 ERC-721", await ticket.supportsInterface("0x80ac58cd"), "持有人", holder);
  assert.equal(holder, student.address);
  assert.equal(poster, false);
}
read().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

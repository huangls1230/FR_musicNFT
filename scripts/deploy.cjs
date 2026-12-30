const { JsonRpcProvider, ContractFactory } = require("ethers");
const staff = require("../artifacts/contracts/AgentBadge.sol/AgentBadge.json");
const artifact = require("../artifacts/contracts/FestivalTicket.sol/FestivalTicket.json");

async function deploy() {
  const rpc = "http://127.0.0.1:8545";
  const provider = new JsonRpcProvider(rpc, undefined, { cacheTimeout: -1 });
  if ((await provider.getNetwork()).chainId !== 31337n) throw Error("需要教学本地链 31337");
  const [org, a, b, gate, agent] = await provider.listAccounts();
  const factory = new ContractFactory(artifact.abi, artifact.bytecode, org);
  const shows = [];
  async function festival(edition, name, title, date, place, theme) {
    const ticket = await factory.deploy(edition, gate.address);
    await ticket.waitForDeployment();
    shows.push({ edition, name, title, date, place, theme, address: await ticket.getAddress() });
    return ticket;
  }
  const sunset = await festival(
    1,
    "落日回声",
    "SUNSET ECHO",
    "2027.05.22  18:30",
    "校园东草坪",
    "sunset"
  );
  await (await sunset.issue(a.address, 7)).wait();
  // 两场往届活动使用相同票号。用真实的本地交易形成样本，不在浏览器写死场数。
  const archived = [
    await festival(2, "蓝调海岸", "BLUE COAST", "2026.10.17  19:00", "校园小剧场", "ocean"),
    await festival(3, "春日来信", "SPRING MAIL", "2026.04.18  17:30", "校园南广场", "bloom"),
  ];
  for (const ticket of archived) {
    await (await ticket.issue(a.address, 7)).wait();
    await (await ticket.connect(a).present(7)).wait();
    const request = await ticket.requests(7);
    await (await ticket.connect(gate).admit(7, a.address, request.serial)).wait();
  }
  const accounts = [org, a, b, gate, agent].map((signer) => signer.address);
  // 工牌只服务于本期活动，初始尚未发牌。主办方需要在页面明确发牌。
  const badge = await new ContractFactory(staff.abi, staff.bytecode, org).deploy(
    shows[0].address,
    agent.address
  );
  await badge.waitForDeployment();
  const service = { address: await badge.getAddress(), abi: staff.abi };
  provider.destroy();
  return { rpc, service, accounts, shows, abi: artifact.abi };
}
module.exports = { deploy };

const { JsonRpcProvider, ContractFactory } = require("ethers");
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
  const sunset = await festival(1, "落日回声", "SUNSET ECHO", "2027.05.22  18:30", "校园东草坪", "sunset");
  await (await sunset.issue(a.address, 7)).wait();
  const accounts = [org, a, b, gate, agent].map(signer => signer.address);
  provider.destroy();
  return { rpc, accounts, shows, abi: artifact.abi };
}
module.exports = { deploy };

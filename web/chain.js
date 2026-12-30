import { Contract, JsonRpcProvider, ZeroAddress } from "ethers";

export const roles = ["主办方", "学生甲", "学生乙", "检票员", "AI 客服"];
export const number = (id) => String(id).padStart(3, "0");
export const short = (value) => value.slice(0, 6) + "…" + value.slice(-4);

export async function connect() {
  const config = await (await fetch("/session.json", { cache: "no-store" })).json();
  if (config.rpc !== "http://127.0.0.1:8545") throw Error("只允许本机地址");
  const provider = new JsonRpcProvider(config.rpc, undefined, { cacheTimeout: -1 });
  if ((await provider.getNetwork()).chainId !== 31337n) throw Error("错误的网络");
  const shows = config.shows.map((s) => ({
    ...s,
    contract: new Contract(s.address, config.abi, provider),
  }));
  const badge = new Contract(config.service.address, config.service.abi, provider);
  return { ...config, provider, shows, badge };
}

// 首先固定读取的区块，再从事件定位票号。用同一区块的 ownerOf 和 admittedAt 裁定状态。
// 这里的全量回放只面向很小的课堂数据集。
export async function snapshot(session) {
  const { provider, shows, accounts } = session;
  const blockTag = await provider.getBlockNumber();
  const options = { blockTag };
  const results = await Promise.all(
    shows.map(async (show) => {
      const c = show.contract;
      const events = await c.queryFilter("*", 0, blockTag);
      const sales = events.filter((e) => e.eventName === "Transfer" && e.args.from === ZeroAddress);
      const tickets = await Promise.all(
        sales.map(async (e) => {
          const id = e.args.tokenId;
          const [holder, time, request] = await Promise.all([
            c.ownerOf(id, options),
            c.admittedAt(id, options),
            c.requests(id, options),
          ]);
          return {
            key: show.address + "/" + id,
            show,
            id,
            holder,
            owner: accounts.indexOf(holder),
            used: Number(time),
            serial: request.serial,
            deadline: Number(request.deadline),
          };
        })
      );
      const history = events
        .filter((e) => ["Transfer", "Presented", "Admitted"].includes(e.eventName))
        .map((e) => {
          const { tokenId, from, to, holder } = e.args;
          const action =
            e.eventName === "Presented"
              ? "现场出示"
              : e.eventName === "Admitted"
                ? "核销入场"
                : from === ZeroAddress
                  ? "发放门票"
                  : "转赠门票";
          return {
            action,
            id: tokenId,
            hash: e.transactionHash,
            show,
            block: e.blockNumber,
            parties: [from, to, holder].filter((a) => a && a !== ZeroAddress),
          };
        });
      return { tickets, history };
    })
  );
  const issued = (await session.badge.balanceOf(accounts[4], options)) === 1n;
  const active = issued && (await session.badge.active(options));
  return {
    duty: { issued, active },
    block: blockTag,
    tickets: results.flatMap((s) => s.tickets),
    history: results.flatMap((s) => s.history).sort((a, b) => b.block - a.block),
  };
}

// 只使用本地节点的解锁教学账户。交易返回哈希时仍在等待，收到成功回执才算完成。
export async function submit(session, contract, role, method, args) {
  const signer = await session.provider.getSigner(session.accounts[role]);
  const tx = await contract.connect(signer)[method](...args);
  const receipt = await tx.wait();
  if (receipt?.status !== 1) throw Error("未确认");
  return receipt;
}

const errors = {
  AlreadyIssued: "该场次已有这个票号，请换一个号码",
  WrongHolder: "持票人已经变化，请重新查票",
  AlreadyUsed: "这张票已经使用，不能再入场或转赠",
  OnlyGate: "仅检票员可以核销",
  StaleRequest: "没有匹配的出示请求，请重新出示",
  ExpiredRequest: "出示请求已过期，请重新出示",
  ERC721InsufficientApproval: "当前账户没有转赠权限",
};

export function explain(error) {
  const text = [error.message, error.info?.error?.message, error.revert?.name].join(" ");
  return (
    Object.entries(errors).find(([key]) => text.includes(key))?.[1] ??
    "未能确认交易，请刷新核对链上状态后再操作"
  );
}

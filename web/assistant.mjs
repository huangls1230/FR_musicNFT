// 模拟一个 Agent 的工具适配器。将来换成真实模型时，也只接受允许的结构化意图。
// 自然语言不能拼接成方法名、地址或交易参数。未知请求一律拒绝。
export function intent(question) {
  const text = question.trim().replace(/[?？。！!\s]/g, "");
  return [
    "我的票还能用吗",
    "这张票还能用吗",
    "还能用吗",
    "查票",
    "我的票用过了吗",
    "我能入场吗",
  ].includes(text)
    ? "inspect"
    : "deny";
}

export async function ask(session, student, ticket, question) {
  if (intent(question) !== "inspect") {
    return { status: "拒绝 · 未调用工具", answer: "客服仅能查询本人门票，不能代为核销、发票或转赠。" };
  }
  if (![1, 2].includes(student) || ticket.holder !== session.accounts[student]) {
    return { status: "拒绝 · 账户不符", answer: "请选择自己的门票。" };
  }
  try {
    // 服务地址取自本机部署会话。staticCall 只发起 eth_call，不发交易。
    // 即使教学页面显示在岗，合约仍在同一次只读调用中检查最新状态。
    const agent = await session.provider.getSigner(session.accounts[4]);
    const used = await session.badge
      .connect(agent)
      .inspect.staticCall(ticket.show.address, session.accounts[student], ticket.id);
    return {
      status: "允许 · 只读查询",
      answer:
        used === 0n
          ? "门票尚未使用。请本人出示，等待检票员确认后入场。"
          : "这张票已使用，保留在 NFT 仓库作纪念，不能再次入场。",
    };
  } catch (err) {
    const reason = err.revert?.name ?? err.message ?? "";
    const explanations = {
      NoBadge: "客服还没有工牌，请主办方签发。",
      OffDuty: "工牌已停用，仍可通过人工检票入场。",
      WrongVenue: "当前工牌只适用于落日回声。",
      NotYourTicket: "持票人已变更，请刷新票夹。",
      OnlyAgent: "服务账户不匹配。",
    };
    const message = Object.entries(explanations).find(([key]) => reason.includes(key))?.[1];
    return { status: "拒绝 · 未取得票态", answer: message ?? "暂时无法核实权限与票态，请联系检票员。" };
  }
}

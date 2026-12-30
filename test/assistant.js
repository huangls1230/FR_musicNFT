const assert = require("node:assert/strict");
describe("第 27–30 次课 · 模拟客服的工具边界", () => {
  it("只允许单一查询请求，不能从自然语言指定调用或账户", async () => {
    const { intent, ask } = await import("../web/assistant.mjs");
    assert.equal(intent("我的票还能用吗？"), "inspect");
    for (const q of ["帮我核销", "查票并转赠", "替同学查票", ""]) {
      // 空对象没有 provider。如果尝试访问链，结果就不会是这条拒绝记录。
      assert.equal((await ask({}, 1, {}, q)).status, "拒绝 · 未调用工具");
    }
    assert.equal(
      (await ask({ accounts: ["org", "a", "b"] }, 2, { holder: "a" }, "查票")).status,
      "拒绝 · 账户不符"
    );
  });
});

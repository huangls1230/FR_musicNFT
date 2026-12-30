const { test, expect } = require("@playwright/test");

// 全流程使用一条新建的教学链，既不依赖钱包插件，也不连接公链。
test("工牌与人工检票独立，转赠后只有新持有人可出示", async ({ page }, testInfo) => {
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const receipt = (text) => expect(page.getByRole("status")).toContainText(text);
  await page.goto("/");
  await expect(page.locator(".serial")).toContainText("007");
  await page.screenshot({ path: testInfo.outputPath("wallet.png"), fullPage: true });
  await click("NFT 仓库");
  await expect(page.locator(".vaultHero")).toContainText("已参加 2 场");
  await expect(page.locator(".gallery button")).toHaveCount(3);
  await page.screenshot({ path: testInfo.outputPath("vault.png"), fullPage: true });
  await click("纪念票根 2");
  await expect(page.locator(".gallery button")).toHaveCount(2);
  await click("我的票夹");
  await click("门票详情");
  await expect(page.getByRole("dialog")).toContainText("ERC-721");
  await click("关闭");
  async function checkReply(question, expected) {
    await click(question);
    await expect(page.locator(".reply").first()).toContainText(expected);
  }
  await click("AI 客服");
  await checkReply("我的票还能用吗？", "还没有工牌");
  await click("关闭");
  await click("主办方");
  await click("签发工牌");
  await receipt("签发工牌成功");
  await click("我的票夹");
  await click("AI 客服");
  await checkReply("我的票还能用吗？", "尚未使用");
  await checkReply("帮我核销", "未调用工具");
  await page.screenshot({ path: testInfo.outputPath("service.png") });
  await page.getByLabel("选择门票").selectOption({ index: 1 });
  await checkReply("我的票还能用吗？", "只适用于落日回声");
  await click("关闭");
  await click("转赠");
  await click("确认转赠");
  await receipt("已转赠给学生乙");
  await click("学生甲");
  await page.locator(".menu button").filter({ hasText: "学生乙" }).click();
  await expect(page.locator(".covers .compact")).toHaveCount(1);
  await click("检票台");
  await expect(page.getByText("等待出示").first()).toBeDisabled();
  await click("我的票夹");
  await click("主办方");
  await click("停用工牌");
  await receipt("停用工牌成功");
  await click("我的票夹");
  await click("AI 客服");
  await expect(page.locator(".reply")).toHaveCount(0);
  await checkReply("我的票还能用吗？", "已停用");
  await click("关闭");
  await click("出示门票");
  await receipt("出示成功");
  await click("检票台");
  await click("核验请求 #1");
  await click("确认核销");
  await receipt("核销成功");
  await expect(page.getByRole("button", { name: "已核销" }).first()).toBeDisabled();
  await click("NFT 仓库");
  await expect(page.locator(".vaultHero")).toContainText("已参加 1 场");
  await expect(page.locator(".gallery button")).toHaveCount(1);
  await page.locator(".gallery button").click();
  await expect(page.getByRole("dialog")).toContainText("核销时间");
  await click("关闭");
  await click("主办方");
  await click("恢复工牌");
  await receipt("恢复工牌成功");
  await page.getByLabel("票号").fill("7");
  await expect(page.getByRole("alert")).toContainText("已发行");
  await page.getByLabel("票号").fill("9");
  await click("发放门票");
  await receipt("已发给学生甲");
  await click("我的票夹");
  await click("AI 客服");
  await checkReply("我的票还能用吗？", "已使用");
  await click("关闭");
  await click("学生乙");
  await page.locator(".menu button").filter({ hasText: "学生甲" }).click();
  await expect(page.locator(".serial")).toContainText("009");
});

// 第 31–32 次课的条件变化。独立发行两张新票，不依赖上一项测试中 007 的归属。
test("手机尺寸下，同一场再核销一张票只多一张票根", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const noOverflow = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
      true
    );
  };
  await page.goto("/");
  await click("主办方");
  await noOverflow();
  await page.getByLabel("接收人").selectOption("2");
  for (const id of [61, 62]) {
    await page.getByLabel("票号").fill(String(id));
    await click("发放门票");
    await expect(page.getByRole("status")).toContainText("#0" + id);
  }
  await click("我的票夹");
  await click("学生甲");
  await page.locator(".menu button").filter({ hasText: "学生乙" }).click();
  await noOverflow();
  await page.screenshot({ path: testInfo.outputPath("mobile.png"), fullPage: true });
  let previous;
  for (const id of [61, 62]) {
    const pass = page.locator(".pass").filter({ hasText: "NO. 0" + id });
    await pass.getByRole("button", { name: "出示门票" }).click();
    await expect(page.getByRole("status")).toContainText("出示成功");
    await click("检票台");
    const row = page.locator(".row").filter({ hasText: "#0" + id });
    await row.getByRole("button", { name: /核验请求/ }).click();
    await click("确认核销");
    await expect(page.getByRole("status")).toContainText("核销成功");
    await click("NFT 仓库");
    await noOverflow();
    await expect(page.locator(".vaultHero")).toContainText("已参加 1 场");
    await page.getByRole("button", { name: /纪念票根/ }).click();
    const count = await page.locator(".gallery button").count();
    if (previous !== undefined) expect(count).toBe(previous + 1);
    previous = count;
    await click("我的票夹");
  }
});

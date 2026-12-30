const { test, expect } = require("@playwright/test");

// 全流程使用一条新建的教学链，既不依赖钱包插件，也不连接公链。
test("学生转赠、检票员确认、主办方发票", async ({page}) => {
  const click = name => page.getByRole("button", {name,exact:true}).click();
  const receipt = text => expect(page.getByRole("status")).toContainText(text);
  await page.goto("/");
  await expect(page.locator(".serial")).toContainText("007");
  await click("门票详情");
  await expect(page.getByRole("dialog")).toContainText("ERC-721");
  await click("关闭");
  await click("转赠");
  await click("确认转赠");
  await receipt("已转赠给学生乙");
  await click("学生甲");
  await page.locator(".menu button").filter({hasText:"学生乙"}).click();
  await click("检票台");
  await expect(page.getByText("等待出示").first()).toBeDisabled();
  await click("我的票夹");
  await click("出示门票");
  await receipt("出示成功");
  await click("检票台");
  await click("核验请求 #1");
  await click("确认核销");
  await receipt("核销成功");
  await expect(page.getByRole("button",{name:"已核销"}).first()).toBeDisabled();
  await click("主办方");
  await page.getByLabel("票号").fill("7");
  await expect(page.getByRole("alert")).toContainText("已发行");
  await page.getByLabel("票号").fill("9");
  await click("发放门票");
  await receipt("已发给学生甲");
  await click("我的票夹");
  await click("学生乙");
  await page.locator(".menu button").filter({hasText:"学生甲"}).click();
  await expect(page.locator(".serial")).toContainText("009");
});

# EchoPass · 回声票夹

> 给校园音乐节做一张能转给同学、只能入场一次、看完还能收藏的 NFT 门票。

## 📝 项目简介

音乐节开场前，甲临时有事，把 007 号门票的截图发给了乙。现在谁能进场？如果甲在票夹里正式转赠，答案又会怎样？

EchoPass 让你在一台电脑上轮流扮演学生、主办方和检票员，跟着同一张票观察两次变化。**转赠改变持票人，核销改变使用状态。** 截图不会改变链上记录。核销成功后，原票留在实际入场者的 NFT 仓库，成为一张纪念票根。

项目适合 Solidity 入门、React 与智能合约联调、智能体工具权限实训。所有活动和账户均为模拟数据，运行在 Hardhat 本地测试链上。

```mermaid
flowchart LR
    A[主办方发票] --> B[甲持有 007]
    B -->|自己使用| D[持票人现场出示]
    B -->|转赠| C[乙持有 007]
    C --> D
    D --> E{检票员核销}
    E -->|成功回执| F[放行一次并收藏原票]
    E -->|请求失效或已使用| G[拒绝入场]
```

## ✨ 核心功能

- [x] **主办方发票**　指定场次、接收人和票号。同一场次不能重复发行相同票号。
- [x] **学生票夹**　查看持票地址、票面和交易记录。未使用的票可以转赠，转赠后旧出示请求立即失效。
- [x] **现场检票**　持票人发起有效期为 120 秒的请求。合约复核角色、归属、请求号和票态，检票台收到成功回执后才放行。
- [x] **个人 NFT 仓库**　按账户查看未使用门票和纪念票根。同一场核销两张票，收藏两张票根，参加场数只增加一场。
- [x] **模拟 AI 客服**　主办方可以签发、停用或恢复不可转让的工牌。客服在岗时只能查询本人在指定场次的门票，无权代为核销。

## 🛠️ 技术栈

| 模块 | 技术与实现 |
| --- | --- |
| [门票合约](contracts/FestivalTicket.sol) | Solidity 0.8.28、OpenZeppelin Contracts 5.4.0、ERC-721 |
| [员工工牌](contracts/AgentBadge.sol) | ERC-5192 锁定工牌，另设在岗状态与场次限制 |
| [本地测试网](hardhat.config.cjs) | Hardhat 2.28.6、solc-js，链 ID 为 `31337` |
| [可视化界面](web/main.jsx) | React 19、Vite 7、Lucide React |
| [链上交互](web/chain.js) | ethers.js 6、Ethereum JSON-RPC、交易回执与事件查询 |
| [客服工具](web/assistant.mjs) | 本地规则匹配查票意图，使用 `inspect.staticCall` 只读查询。未接入 HelloAgents、ReAct 或外部大模型 |
| [自动化测试](e2e/festival.spec.cjs) | Hardhat、Node.js 断言、Playwright 和 Chrome |

## 🚀 快速开始

### 环境要求

- Git、Node.js 和 npm。建议使用 Node.js 24，仓库声明的版本范围为 `>=22.12.0 <25`。
- 浏览器访问本机页面。运行端到端测试时需安装 Google Chrome。
- 本机端口 `5173` 和 `8545` 空闲。

### 安装依赖

```bash
git clone https://github.com/huangls1230/FR_musicNFT.git
cd FR_musicNFT
npm ci
```

### 配置 API 密钥

无需配置 API 密钥、创建环境变量文件或安装钱包插件。演示使用 Hardhat 自动生成的本地测试账户，请勿导入真实钱包或转入资金。

### 运行项目

```bash
npm run dev
```

启动脚本会编译合约、启动本地链、部署三个音乐节场次和客服工牌合约，再启动前端。终端显示地址后，打开 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。

> **演示数据的保存范围**　刷新页面会重新读取当前链。按 `Ctrl+C` 停止服务后再启动，会重建测试链并恢复样票。角色切换用于本机教学，真实场馆还需要独立的身份认证和现场核验。

## 📖 使用示例

### 在浏览器里走完 007 号票的入场流程

初次启动时，学生甲持有「落日回声」未用票和两张往届票根，学生乙的仓库为空。可通过右上角的账户菜单切换身份。

| 步骤 | 操作 | 预期结果 |
| --- | --- | --- |
| 1 | 学生甲在「我的票夹」把 007 转赠给乙 | 甲的未用票移出，乙收到票，乙的参加场数仍为 0 |
| 2 | 切换到学生乙，点击「出示门票」 | 生成带序号的限时请求 |
| 3 | 在 120 秒内进入「检票台」，核对请求并确认核销 | 成功后显示可以放行一次，重复核销被拒绝 |
| 4 | 回到乙的「NFT 仓库」 | 「已参加」变为 1 场，点开票根能看到核销时间 |

还可以在「主办方」签发工牌，再以学生乙身份向「AI 客服」发送“我的票还能用吗？”和“帮我核销”。前者返回最新票态，后者会被拒绝。停牌后再查一次，人工检票仍可使用。

### 用代码验证归属与核销结果

在仓库根目录执行 `npm run compile`。将下列示例保存为根目录下的 `demo.cjs`，再执行 `node demo.cjs`。示例复用[测试账户与部署函数](test/setup.js)，在独立的临时链上运行，不会改变浏览器里的票。

```js
const { setup } = require("./test/setup");

async function demo() {
  const { ticket, a, b, gate } = await setup();
  const issue = await ticket.issue(a.address, 7);
  const gift = await ticket.connect(a).safeTransferFrom(a.address, b.address, 7);
  const show = await ticket.connect(b).present(7);
  const { serial } = await ticket.requests(7);
  const admit = await ticket.connect(gate).admit(7, b.address, serial);

  for (const [step, tx] of Object.entries({ issue, gift, show, admit })) {
    console.log(step, (await tx.wait()).gasUsed.toString());
  }
  console.log("持有人是乙", (await ticket.ownerOf(7)) === b.address);
  console.log("已经核销", (await ticket.admittedAt(7)) > 0n);
}

demo().catch(console.error);
```

本地运行输出如下。

```text
issue 74092
gift 64622
show 94778
admit 49376
持有人是乙 true
已经核销 true
```

## 🎯 项目亮点

- **同一张票贯穿始终。** 核销只写入入场时间，保留原 NFT。学生能追溯发行、转赠、出示和核销事件。
- **相同票号也能区分场次。** 每场音乐节独立部署合约。[仓库统计逻辑](web/collection.mjs)按已核销门票的合约地址去重，三场活动都可以有自己的 007 号票。
- **用失败场景检验规则。** [核销测试](test/admit.js)覆盖转回原持有人、请求到期和并发提交。[工牌测试](test/badge.js)验证停牌、越权和跨场查询。
- **可以从任一阶段开始练习。** 在[提交历史](https://github.com/huangls1230/FR_musicNFT/commits/main/)中按 M1 至 M9 定位各阶段实现，或直接运行 `npm run read`、`npm run issue`、`npm run gift`。

## 📊 性能评估

在 Node.js 24.22.2、Hardhat 2.28.6 和 Solidity 0.8.28 下，按上例在新合约上依次操作第一张票。表中数据取自每笔交易回执的 `gasUsed`，不含部署成本。

| 操作 | 合约方法 | Gas 消耗 |
| --- | --- | ---: |
| 发给甲 | `issue` | 74,092 |
| 甲转给乙 | `safeTransferFrom` | 64,622 |
| 乙首次出示 | `present` | 94,778 |
| 检票员核销 | `admit` | 49,376 |

Gas 衡量链上计算与存储开销，实际数值会随合约状态、参数和编译配置变化。当前没有公网响应时间、吞吐量或模型准确率的实测数据。

| 验证命令 | 覆盖范围 | 本地结果 |
| --- | --- | --- |
| `npm test` | 合约、仓库统计和客服工具 | 17 / 17 通过 |
| `npm run build` | React 前端构建 | 通过 |
| `npm run e2e` | 桌面浏览器流程与手机尺寸下的场次去重 | 2 / 2 通过 |

运行 `npm run e2e` 前先停止 `npm run dev`。Playwright 会自行启动一条新链和网页服务。

## 🔮 未来计划

- [ ] 增加本地活动与票根的导出、恢复功能。
- [ ] 接入真实智能体，保留只读工具和链上权限复核。
- [ ] 增加多入口检票压测，记录并发量与回执延迟。

## 🤝 贡献指南

欢迎提交 [Issue](https://github.com/huangls1230/FR_musicNFT/issues) 或 [Pull Request](https://github.com/huangls1230/FR_musicNFT/pulls)。报告问题时请写明 Node.js 版本、当前角色、复现步骤和预期结果。提交代码前请运行 `npm test` 和 `npm run build`，涉及页面交互时再运行 `npm run e2e`。

## 📄 许可证

[MIT License](https://opensource.org/license/mit)

## 👤 作者

GitHub [@huangls1230](https://github.com/huangls1230)

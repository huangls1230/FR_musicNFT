// 一键启动本地实训。链进程退出后，下一次运行会重新部署并恢复样票。
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { createServer } = require("node:net");
const { deploy } = require("./deploy.cjs");
const host = "127.0.0.1";
const port = 8545;
let node,
  vite,
  stopping = false;

async function stop(code) {
  if (stopping) return;
  stopping = true;
  node?.kill();
  await vite?.close();
  process.exitCode = code;
}
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => stop(0));

async function start() {
  // 端口被占用时停止，避免对另一条已经运行的链自动发交易。
  const probe = createServer().listen(port, host);
  await once(probe, "listening");
  await new Promise((resolve) => probe.close(resolve));

  node = spawn(
    process.execPath,
    [require.resolve("hardhat/internal/cli/cli"), "node", "--hostname", host, "--port", String(port)],
    { stdio: ["ignore", "pipe", "inherit"] }
  );
  node.on("exit", () => {
    if (!stopping) stop(1);
  });
  // 节点默认会列出开发账户信息。仅检查就绪状态，不转发账户输出。
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("本地节点启动超时")), 30000);
    node.stdout.on("data", (data) => {
      if (data.toString().includes("Started HTTP")) {
        clearTimeout(timer);
        resolve();
      }
    });
    node.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("节点退出"));
    });
  });
  const session = await deploy();
  const { createServer: createVite } = await import("vite");
  vite = await createVite({
    root: "web",
    server: { host, port: 5173, strictPort: true, cors: false },
    plugins: [
      {
        name: "classroom-session",
        configureServer(server) {
          server.middlewares.use("/session.json", (_, response) => {
            response.setHeader("Content-Type", "application/json");
            response.setHeader("Cache-Control", "no-store");
            response.end(JSON.stringify(session));
          });
        },
      },
    ],
  });
  await vite.listen();
  console.log("回声票夹 · Hardhat 31337 · 仅限本机测试");
  vite.printUrls();
}
start().catch((error) => {
  console.error(error.message);
  stop(1);
});

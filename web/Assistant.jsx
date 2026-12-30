import React, { useState } from "react";
import { Bot, Send } from "lucide-react";
import { ask } from "./assistant.mjs";
import { number } from "./chain";

export default function Assistant({ ctx, logs, save }) {
  const { session, mine, role } = ctx;
  const [key, setKey] = useState(mine[0]?.key);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const ticket = mine.find((t) => t.key === key);
  const disabled = !ticket || pending;
  async function query(question) {
    if (disabled || !question.trim()) return;
    setPending(true);
    const reply = await ask(session, role, ticket, question);
    // 仅记录当前页面会话的操作结果。不保存用户输入的自由文本。
    save(role, {
      ...reply,
      label: ticket.show.name + " #" + number(ticket.id),
      time: new Date().toLocaleTimeString("zh-CN"),
    });
    setPending(false);
    setText("");
  }
  return (
    <section className="assistant">
      <p>本地模拟客服 · 仅支持查询你在「落日回声」的门票。每次提问都会重新核验权限。</p>
      {mine.length ? (
        <>
          <select
            aria-label="选择门票"
            disabled={pending}
            value={key ?? ""}
            onChange={(e) => setKey(e.target.value)}
          >
            {!ticket && <option value="">请重新选择门票</option>}
            {mine.map((t) => (
              <option key={t.key} value={t.key}>
                {t.show.name} · #{number(t.id)}
              </option>
            ))}
          </select>
          <div className="choices">
            {["我的票还能用吗？", "帮我核销"].map((q) => (
              <button key={q} disabled={disabled} onClick={() => query(q)}>
                {q}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              query(text);
            }}
          >
            <input
              type="text"
              placeholder="输入“查票”试试"
              aria-label="客服问题"
              maxLength={80}
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={disabled}
            />
            <button className="primary" aria-label="发送问题" disabled={disabled || !text.trim()}>
              <Send />
            </button>
          </form>
        </>
      ) : (
        <p>当前账户没有门票，请先领票。</p>
      )}
      <h3>
        <Bot /> 本次会话记录
      </h3>
      <div className="chatLog" aria-live="polite">
        {pending && <p>正在验证…</p>}
        {!logs.length && !pending && <small>暂无查询记录</small>}
        {logs.map((log, i) => (
          <div key={i} className="reply">
            <small>
              {log.time}　{log.label}
            </small>
            <b>{log.status}</b>
            <div>{log.answer}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

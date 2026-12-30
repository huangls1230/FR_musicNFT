import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Bot,
  BadgeCheck,
  Library,
  AudioLines,
  Ticket,
  ArrowUpRight,
  ArrowLeftRight,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Clock3,
  History,
  Info,
  Plus,
  RefreshCw,
  ScanLine,
  Send,
  TicketCheck,
  X,
  Settings2,
  UserRound,
} from "lucide-react";
import { connect, snapshot, submit, explain, number, short, roles } from "./chain";
import Poster from "./Poster";

import Vault, { Summary } from "./Vault";
import "./style.css";

const Assistant = React.lazy(() => import("./Assistant.jsx"));

function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="line">
        <h2>{title}</h2>
        <button aria-label="关闭" className="icon" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
function Empty({ children }) {
  return (
    <section className="empty">
      <Ticket />
      <p>{children}</p>
    </section>
  );
}
function State({ t, now }) {
  const wait = t.deadline - now;
  return (
    <span className={"state " + (t.used ? "used" : wait > 0 ? "live" : "")}>
      {t.used ? (
        <>
          <CircleCheck />
          已使用
        </>
      ) : wait > 0 ? (
        <>
          <Clock3 />
          待核销 · {wait}s
        </>
      ) : t.deadline ? (
        "出示已过期"
      ) : (
        <>
          <span className="dot" />
          未使用
        </>
      )}
    </span>
  );
}

function Pass({ t, ctx }) {
  const { now, open, busy, transact, role } = ctx;
  const current = t.deadline > now;
  return (
    <article className="pass">
      <Poster show={t.show} />
      <div className="stub">
        <div className="line">
          <State t={t} now={now} />
          <button className="link" onClick={() => open({ info: t })}>
            <Info /> 门票详情
          </button>
        </div>
        <div className="serial">
          <small>门票编号</small>
          <strong>NO. {number(t.id)}</strong>
        </div>
        <div className="line owner">
          <span>持票人</span>
          <b>
            {roles[t.owner]} <code>{short(t.holder)}</code>
          </b>
        </div>
        <div className="line owner">
          <span>票种</span>
          <b>校园音乐节 · 单人票</b>
        </div>
        {t.used ? (
          <div className="sealed">
            <TicketCheck />
            已入场 · 纪念票根
          </div>
        ) : (
          <div className="actions">
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                transact(t.show.contract, role, "present", [t.id], "出示成功，请在 120 秒内到检票台核销")
              }
            >
              <ScanLine />
              {current ? "重新出示" : "出示门票"}
            </button>
            <button disabled={busy} onClick={() => open({ gift: t })}>
              <Send />
              转赠
            </button>
          </div>
        )}
        {current && <span className="request">请求 #{String(t.serial)} · 前往检票台确认</span>}
      </div>
    </article>
  );
}

function Activity({ ctx }) {
  const { data, session, role, open } = ctx;
  const list = data.history.filter(
    (h) => role === 0 || role === 3 || h.parties.includes(session.accounts[role])
  );
  return (
    <section className="activity panel">
      <div className="line">
        <h2>
          <History />
          最近动态
        </h2>
        <span className="muted">区块 #{data.block}</span>
      </div>
      {!list.length && <p>还没有门票记录</p>}
      {list.slice(0, 3).map((row) => (
        <button className="event" key={row.hash} onClick={() => open({ record: row })}>
          <span className="eventIcon">
            {row.action === "转赠门票" ? <ArrowLeftRight /> : <Ticket />}
          </span>
          <span>
            <b>{row.action}</b>
            <small>
              {row.show.name} · #{number(row.id)}
            </small>
          </span>
          <code>{short(row.hash)}</code>
          <ArrowUpRight />
        </button>
      ))}
    </section>
  );
}

function Gate({ ctx }) {
  const { data, open, now, busy } = ctx;
  return (
    <section className="panel">
      <h2>现场检票</h2>
      <p>请核对现场持票账户与请求号。仅凭票面截图无法核销。</p>
      {data.tickets.map((t) => (
        <div key={t.key} className="row">
          <span>
            <b>
              {t.show.name} · #{number(t.id)}
            </b>
            <small>
              {roles[t.owner]}　{short(t.holder)}
            </small>
          </span>
          <State t={t} now={now} />
          <button
            disabled={busy || t.deadline <= now || !!t.used}
            className="primary"
            onClick={() => open({ admit: t })}
          >
            {t.used ? "已核销" : t.deadline > now ? "核验请求 #" + t.serial : "等待出示"}
          </button>
        </div>
      ))}
    </section>
  );
}

function Organizer({ ctx }) {
  const { session, data, transact, busy } = ctx;
  const [recipient, setRecipient] = useState(1);
  const [id, setId] = useState("8");
  const [index, setIndex] = useState(0);
  const show = session.shows[index];
  const duplicate = data.tickets.some((t) => t.show === show && Number(t.id) === Number(id));
  return (
    <section className="panel">
      <h2>
        <Ticket />
        发放门票
      </h2>
      <p>核对接收人和场次。交易确认后，门票直接进入学生票夹。</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!duplicate)
            transact(
              show.contract,
              0,
              "issue",
              [session.accounts[recipient], BigInt(id)],
              "已发给" + roles[recipient] + " · " + show.name + " #" + number(id)
            );
        }}
      >
        <label>
          音乐节
          <select value={index} onChange={(e) => setIndex(+e.target.value)}>
            {session.shows.map((s, i) => (
              <option value={i} key={s.address}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          接收人
          <select value={recipient} onChange={(e) => setRecipient(+e.target.value)}>
            <option value="1">学生甲</option>
            <option value="2">学生乙</option>
          </select>
        </label>
        <label>
          票号
          <input
            required
            type="number"
            min="1"
            max="999999"
            value={id}
            onChange={(e) => setId(e.target.value)}
          />
        </label>
        <button className="primary" disabled={busy || duplicate}>
          <Plus />
          发放门票
        </button>
      </form>
      {duplicate && <p role="alert">本场已发行该票号，请换一个号码。</p>}
    </section>
  );
}

function Staff({ ctx }) {
  const {
    session,
    data: { duty },
    busy,
    transact,
  } = ctx;
  const action = !duty.issued ? "签发工牌" : duty.active ? "停用工牌" : "恢复工牌";
  return (
    <section className="panel staff">
      <div className="line">
        <h2>
          <BadgeCheck />
          AI 客服工牌
        </h2>
        <span className="state">{!duty.issued ? "未发牌" : duty.active ? "在岗" : "已停用"}</span>
      </div>
      <p>服务范围为「{session.shows[0].name}」本人查票。工牌锁定，不可转让。停牌不影响人工检票。</p>
      <small>
        客服账户　<code>{session.accounts[4]}</code>
      </small>
      <small>
        工牌合约　<code>{session.service.address}</code>
      </small>
      <button
        disabled={busy}
        className={duty.active ? "" : "primary"}
        onClick={() =>
          transact(
            session.badge,
            0,
            duty.issued ? "setActive" : "issue",
            duty.issued ? [!duty.active] : [],
            action + "成功"
          )
        }
      >
        {action}
      </button>
    </section>
  );
}

function Details({ ctx, modal, close }) {
  const { session, role, transact, busy, now } = ctx;
  const other = role === 1 ? 2 : 1;
  const { info, gift, admit, record } = modal;
  const t = info || gift || admit;
  const format = (time) => new Date(time * 1000).toLocaleString("zh-CN", { hour12: false });
  if (record)
    return (
      <Dialog title={record.action} close={close}>
        <p>
          {record.show.name} · #{number(record.id)} · 区块 #{record.block}
        </p>
        <small>交易哈希</small>
        <code>{record.hash}</code>
        <small>关联地址</small>
        {record.parties.map((a, i) => (
          <code key={i}>{a}</code>
        ))}
      </Dialog>
    );
  if (info)
    return (
      <Dialog title="门票详情" close={close}>
        <p>
          {t.show.name} · #{number(t.id)} · <State t={t} now={now} />
        </p>
        <small>ERC-721 合约 · Hardhat 31337</small>
        <code>{t.show.address}</code>
        <small>当前持票人 · {roles[t.owner]}</small>
        <code>{t.holder}</code>
        {t.used > 0 && <p>核销时间　{format(t.used)}</p>}
        <p>票面和截图不具备入场效力。请用持票账户发起现场出示。</p>
      </Dialog>
    );
  return (
    <Dialog title={gift ? "转赠给" + roles[other] : "确认现场核销"} close={close}>
      <p>
        {t.show.name} · #{number(t.id)} · {roles[t.owner]}
      </p>
      <code>{gift ? session.accounts[other] : t.holder}</code>
      <p>
        {gift
          ? "转赠确认后，这张票将从你的票夹移出，之前的出示请求立即失效。"
          : "请求 #" + t.serial + "。请核对现场持票人。成功后只能保留票根，不能再次入场或转赠。"}
      </p>
      <button
        className="primary full"
        disabled={busy || (!!admit && t.deadline <= now)}
        onClick={() => {
          close();
          if (gift)
            transact(
              t.show.contract,
              role,
              "safeTransferFrom",
              [t.holder, session.accounts[other], t.id],
              "已转赠给" + roles[other]
            );
          else
            transact(t.show.contract, 3, "admit", [t.id, t.holder, t.serial], "核销成功 · 可以放行一次");
        }}
      >
        <Check />
        {gift ? "确认转赠" : t.deadline <= now ? "已过期" : "确认核销"}
      </button>
    </Dialog>
  );
}

function App({ session }) {
  const [data, setData] = useState(null);
  const [page, setPage] = useState("我的票夹");
  const [student, setStudent] = useState(1);
  const [logs, setLogs] = useState({});
  function save(who, item) {
    setLogs((previous) => ({ ...previous, [who]: [item, ...(previous[who] ?? [])].slice(0, 10) }));
  }
  const [menu, setMenu] = useState(false);
  const [modal, open] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, notify] = useState("");
  const [offline, setOffline] = useState(false);
  const [now, setNow] = useState(Math.floor(Date.now() / 1000));
  const sequence = useRef(0);
  const role = page === "主办方" ? 0 : page === "检票台" ? 3 : student;
  async function refresh() {
    const current = ++sequence.current;
    try {
      const fresh = await snapshot(session);
      if (current === sequence.current) {
        setData(fresh);
        setOffline(false);
      }
    } catch {
      if (current === sequence.current) setOffline(true);
    }
  }
  useEffect(() => {
    refresh();
    const poll = setInterval(refresh, 4000);
    const clock = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
    };
  }, []);
  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => notify(""), 5500);
    return () => clearTimeout(timeout);
  }, [notice]);
  async function transact(c, who, method, args, success) {
    if (busy) return;
    setBusy(true);
    notify("");
    try {
      const receipt = await submit(session, c, who, method, args);
      notify(success + " · 区块 #" + receipt.blockNumber);
    } catch (err) {
      notify(explain(err));
    } finally {
      await refresh();
      setBusy(false);
    }
  }
  function go(next) {
    setPage(next);
    setMenu(false);
    open(null);
    notify("");
  }
  const mine = data?.tickets.filter((t) => t.owner === student).sort((a, b) => a.used - b.used) ?? [];
  const unused = mine.filter((t) => !t.used);
  const ctx = { session, role, data, now, open, busy, transact, mine, go };
  const pages = [
    ["我的票夹", Ticket],
    ["NFT 仓库", Library],
    ["检票台", ScanLine],
    ["主办方", Settings2],
  ];
  if (offline) return <Problem />;
  if (!data) return <p className="loading">正在读取门票…</p>;
  return (
    <>
      <header>
        <div className="bar wrap">
          <div className="brand">
            <AudioLines />
            EchoPass
          </div>
          <nav>
            {pages.map(([name, Icon]) => (
              <button
                key={name}
                disabled={busy}
                className={page === name ? "active" : ""}
                onClick={() => go(name)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <div className="tools">
            <span className="network">
              <span className="dot" />
              Hardhat 本地链
            </span>
            <button
              className="person"
              aria-expanded={menu}
              disabled={busy}
              onClick={() => setMenu(!menu)}
            >
              <span className="avatar">
                <UserRound />
              </span>
              {roles[role]}
              <ChevronDown />
            </button>
            {menu && (
              <>
                <button aria-label="关闭菜单" className="scrim" onClick={() => setMenu(false)} />
                <div className="menu">
                  <small>切换本地测试账户</small>
                  {[1, 2, 3, 0].map((i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (i === 1 || i === 2) setStudent(i);
                        go(i === 0 ? "主办方" : i === 3 ? "检票台" : "我的票夹");
                      }}
                    >
                      {roles[i]} <code>{short(session.accounts[i])}</code>
                      {role === i && <Check />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="line heading">
          <h1>{page}</h1>
          <div className="tools">
            {(role === 1 || role === 2) && (
              <button className="ai" disabled={busy} onClick={() => open({ ai: true })}>
                <Bot />
                AI 客服
              </button>
            )}
            <button
              className="link"
              disabled={busy}
              onClick={async () => {
                await refresh();
                notify("已重新读取链上记录");
              }}
            >
              <RefreshCw />
              刷新
            </button>
          </div>
        </div>
        {page === "我的票夹" &&
          (unused.length ? (
            unused.map((t) => <Pass key={t.key} t={t} ctx={ctx} />)
          ) : (
            <Empty>当前没有未使用的门票。已用票根可在 NFT 仓库查看。</Empty>
          ))}
        {page === "检票台" && <Gate ctx={ctx} />}
        {page === "主办方" && (
          <>
            <Organizer ctx={ctx} />
            <Staff ctx={ctx} />
          </>
        )}
        {page === "NFT 仓库" ? (
          <Vault key={student} ctx={ctx} />
        ) : (
          <div className={"below " + (page === "我的票夹" ? "wallet" : "")}>
            <Activity ctx={ctx} />
            {page === "我的票夹" && <Summary ctx={ctx} />}
          </div>
        )}
      </main>
      {modal?.ai ? (
        <Dialog title="AI 票务客服" close={() => open(null)}>
          <React.Suspense fallback={<p>正在打开客服…</p>}>
            <Assistant ctx={ctx} logs={logs[role] ?? []} save={save} />
          </React.Suspense>
        </Dialog>
      ) : (
        modal && <Details ctx={ctx} modal={modal} close={() => open(null)} />
      )}
      {(busy || notice) && (
        <div className="toast" role="status">
          {busy ? "等待本地链确认…" : notice}
        </div>
      )}
    </>
  );
}
function Problem() {
  return (
    <div className="loading">
      <CircleAlert />
      <p>本地链连接中断，请确认 npm run dev 正在运行。</p>
      <button onClick={() => location.reload()}>重新连接</button>
    </div>
  );
}
const root = createRoot(document.getElementById("root"));
root.render(<p className="loading">连接本地链…</p>);
connect()
  .then((session) => root.render(<App session={session} />))
  .catch(() => root.render(<Problem />));

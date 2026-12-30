import React, { useState } from "react";
import { ArrowUpRight, Disc3, Library } from "lucide-react";
import { number, roles } from "./chain";
import { collection } from "./collection.mjs";
import Poster from "./Poster";

export function Summary({ ctx }) {
  const { count, stubs } = collection(ctx.mine);
  // 封面只取本人确实持有的音乐节，避免空仓库误展示其他同学的票面。
  const covers = [...new Map(ctx.mine.map((t) => [t.show.address, t.show])).values()].slice(0, 3);
  return (
    <button className="panel summary" onClick={() => ctx.go("NFT 仓库")}>
      <div className="line">
        <h2>
          <Library />
          NFT 仓库
        </h2>
        <ArrowUpRight />
      </div>
      <div className="collectionCount">
        已参加 <b>{count}</b> 场
      </div>
      <span className="muted">收藏了 {stubs.length} 张纪念票根</span>
      <div className="covers" aria-hidden="true">
        {covers.map((show) => (
          <Poster key={show.address} show={show} compact />
        ))}
      </div>
    </button>
  );
}

export default function Vault({ ctx }) {
  const [filter, setFilter] = useState("全部");
  const { count, stubs, fresh } = collection(ctx.mine);
  const items = { 全部: ctx.mine, 纪念票根: stubs, 未使用: fresh };
  return (
    <>
      <section className="panel vaultHero">
        <div>
          <small>{roles[ctx.role]} 的校园音乐节足迹</small>
          <div className="collectionCount">
            已参加 <b>{count}</b> 场
          </div>
          <span className="muted">保留已核销的原票。同一场音乐节只计一次。</span>
        </div>
        <Disc3 />
      </section>
      <div className="filters">
        {Object.keys(items).map((name) => (
          <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>
            {name} {items[name].length}
          </button>
        ))}
      </div>
      <div className="gallery">
        {items[filter].map((t) => (
          <button key={t.key} onClick={() => ctx.open({ info: t })}>
            <Poster show={t.show} compact />
            <div className="labels">
              <div className="line">
                <b>
                  {t.show.name} · #{number(t.id)}
                </b>
                <ArrowUpRight />
              </div>
              <small>
                {t.used
                  ? "核销于 " + new Date(t.used * 1000).toLocaleString("zh-CN", { hour12: false })
                  : "未使用 · 请到我的票夹出示"}
              </small>
            </div>
          </button>
        ))}
      </div>
      {!items[filter].length && (
        <div className="empty">
          这里还没有{filter === "纪念票根" ? "已核销的纪念票根" : "符合条件的门票"}
          。试试向主办方领票，再前往检票台。
        </div>
      )}
    </>
  );
}

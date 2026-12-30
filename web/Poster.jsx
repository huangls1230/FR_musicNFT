import React, { useId } from "react";
import { CalendarDays, MapPin } from "lucide-react";

const palettes = {
  sunset: ["#4629ac", "#c469e0", "#ff9877", "#ffda7b", "#2b134d", "#100e29"],
  ocean: ["#172e71", "#077eae", "#5bd4ce", "#d4ffa6", "#004b66", "#041733"],
  bloom: ["#7b254e", "#e05879", "#ffb288", "#fff6a5", "#7c2b60", "#2a1038"],
};

// 同一场的所有票共享这幅矢量海报。票面不包含任何入场授权数据。
function Landscape({ theme }) {
  const id = useId().replace(/:/g, "");
  const [sky, mid, light, sun, far, near] = palettes[theme];
  const url = (name) => "url(#" + id + name + ")";
  const rand = (i) => Math.abs((Math.sin(i * 78.233 + 3.11) * 43758.5453) % 1);
  const ridge = (height, k) =>
    "M0 400 " +
    Array.from(
      { length: 181 },
      (_, i) =>
        "L" +
        i * 4 +
        " " +
        (height +
          19 * Math.sin(i / 16 + k) +
          9 * Math.cos(i / 7 + k) +
          6 * rand(i) -
          Math.abs(i - 114) * 0.36)
    ).join(" ") +
    " V400Z";
  return (
    <svg aria-hidden="true" className="scene" viewBox="0 0 720 400" preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={id + "sky"} x2="0.15" y2="1">
          <stop stopColor={sky} />
          <stop offset=".4" stopColor={mid} />
          <stop offset=".71" stopColor={light} />
          <stop offset="1" stopColor={sun} />
        </linearGradient>
        <linearGradient id={id + "disk"} x2="0" y2="1">
          <stop stopColor="#fffacc" />
          <stop offset="1" stopColor={sun} />
        </linearGradient>
        <linearGradient id={id + "shade"} x2="1" y2="0.15">
          <stop stopColor={near} stopOpacity=".6" />
          <stop offset=".72" stopColor={near} stopOpacity="0" />
        </linearGradient>
        <filter id={id + "grain"}>
          <feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch" />
        </filter>
      </defs>
      <rect width="720" height="400" fill={url("sky")} />
      {Array.from({ length: 95 }, (_, i) => (
        <circle
          key={i}
          cx={rand(i) * 720}
          cy={rand(i + 300) * 185}
          r={rand(i + 44) * 1.4}
          fill="white"
          opacity=".65"
        />
      ))}
      <circle cx="511" cy="182" r="120" fill={sun} opacity=".13" />
      <circle cx="511" cy="182" r="98" fill={url("disk")} />
      <g fill="none" stroke="white" opacity=".68">
        <ellipse cx="505" cy="172" rx="229" ry="40" transform="rotate(-23 505 172)" />
        <ellipse cx="505" cy="172" rx="270" ry="51" transform="rotate(-23 505 172)" opacity=".45" />
      </g>
      {[
        [386, 65],
        [619, 117],
        [671, 44],
        [339, 181],
      ].map(([x, y]) => (
        <path
          key={x}
          transform={"translate(" + x + " " + y + ")"}
          d="M0 -12 2 -2 10 0 2 2 0 12 -2 2 -10 0 -2 -2Z"
          fill="#fff"
        />
      ))}
      {[0, 1, 2].map((k) => (
        <path key={k} d={ridge(245 + k * 26, 5 + k * 2)} fill={far} opacity={0.3 + k * 0.21} />
      ))}
      <rect width="720" height="400" fill={url("shade")} />
      <rect
        width="720"
        height="400"
        filter={url("grain")}
        opacity=".17"
        style={{ mixBlendMode: "overlay" }}
      />
      <g fill={near}>
        {[0, 1, 2].map((k) => (
          <g
            key={k}
            transform={
              "translate(" +
              (k === 0 ? 110 : k === 1 ? 603 : 370) +
              " " +
              (k === 0 ? 250 : k === 1 ? 233 : 266) +
              ")"
            }
          >
            <path d="M0 95V0H3V95Z M3 0 C19 -12 27 12 49 -1 L48 25 Q34 30 21 24 T3 24Z" />
          </g>
        ))}
        {Array.from({ length: 88 }, (_, i) => {
          const x = i * 8.4,
            y = 298 + 28 * rand(i + 70) + 11 * Math.cos(i / 6);
          return (
            <g
              key={i}
              transform={"translate(" + x + " " + y + ") scale(" + (0.65 + rand(i) * 0.54) + ")"}
            >
              <circle r="8" />
              <path d="M-18 100V23Q-18 7 -4 7H4Q18 7 18 23V100Z" />
              {i % 4 === 0 && (
                <path
                  d="M-10 22L-26 -12 -23 -41M12 22L24 -9 35 -35"
                  fill="none"
                  stroke={near}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              )}
              {i % 5 === 0 && (
                <path d="M-12 19L-20 -20 -10 -42L-8 -56L-5 -48 -1 -57 0 -43 -11 -18 0 19Z" />
              )}
            </g>
          );
        })}
        <rect y="341" width="720" height="59" />
      </g>
    </svg>
  );
}

export default function Poster({ show, compact = false }) {
  return (
    <div className={"poster " + (compact ? "compact" : "")}>
      <Landscape theme={show.theme} />
      <div className="posterType">
        <div className="kicker">
          <span>✳</span> CAMPUS MUSIC FESTIVAL
        </div>
        <strong>{show.name}</strong>
        <div className="latin">{show.title}</div>
      </div>
      {!compact && (
        <div className="when">
          <span>
            <CalendarDays />
            {show.date}
          </span>
          <span>
            <MapPin />
            {show.place}
          </span>
        </div>
      )}
    </div>
  );
}

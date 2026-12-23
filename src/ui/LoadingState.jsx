import { useEffect, useId, useState } from "react";

const BADGE_URL = "https://alumni.saylaniit.com/launchpad/proovix";
const BADGE_IMG = "https://alumni.saylaniit.com/launchpad/proovix/badge.png";
const EXPECTED_WAIT = 40; // seconds, typical cold start

/* ---------- Animation timeline (one loop = 5 floors built) ---------- */
const T = 16; // seconds per loop
const C = 0.17; // fraction of loop per floor
const TX = 110; // tower centre x
const PX = 205; // pickup (material pile) x
const HUP = 48; // hook height when raised
const GROUND = 208;
const FH = 26; // floor height
const FLOORS = 5;
const SPLINE = "0.45 0 0.55 1";

const pts = [];
for (let k = 0; k < FLOORS; k++) {
  const hy = GROUND - FH * k - 32; // hook y so load bottom sits on floor k
  [
    [0, TX, HUP, 0, 1],
    [0.12, PX, HUP, 0, 1],
    [0.3, PX, GROUND - 32, 0, 1],
    [0.32, PX, GROUND - 32, 1, 0],
    [0.48, PX, HUP, 1, 0],
    [0.66, TX, HUP, 1, 0],
    [0.86, TX, hy, 1, 0],
    [0.88, TX, hy, 0, 0],
  ].forEach(([f, x, y, att, pile]) => pts.push({ t: (k + f) * C, x, y, att, pile }));
}
[FLOORS * C, 0.97, 1].forEach((t) =>
  pts.push({ t, x: TX, y: HUP, att: 0, pile: 1 })
);

const KT = pts.map((p) => p.t.toFixed(4)).join(";");
const SP = Array(pts.length - 1).fill(SPLINE).join(";");

const zigH = (x0, x1, yT, yB, n) =>
  Array.from({ length: n + 1 }, (_, i) => `${x0 + ((x1 - x0) * i) / n},${i % 2 ? yT : yB}`).join(" ");
const zigV = (n) =>
  Array.from({ length: n + 1 }, (_, i) => `${i % 2 ? 256 : 268},${GROUND - (178 * i) / n}`).join(" ");

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  !!window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// SMIL helper: renders nothing when the user prefers reduced motion
const A = ({ name, values, kt = KT, discrete = false, transform = false }) => {
  if (prefersReducedMotion()) return null;
  const Tag = transform ? "animateTransform" : "animate";
  const n = kt.split(";").length;
  return (
    <Tag
      attributeName={name}
      {...(transform ? { type: "translate" } : {})}
      values={values.join(";")}
      keyTimes={kt}
      calcMode={discrete ? "discrete" : "spline"}
      {...(discrete ? {} : { keySplines: Array(n - 1).fill(SPLINE).join(";") })}
      dur={`${T}s`}
      repeatCount="indefinite"
    />
  );
};

function LoadingState({
  message = "Loading Proovix",
  subtext = "Preparing your workspace...",
  fullScreen = true,
  showColdStartNote = fullScreen,
  showBadge = fullScreen,
}) {
  const uid = useId().replace(/:/g, "");
  const slab = `px-slab-${uid}`;
  const reduce = prefersReducedMotion();

  // Seconds elapsed, used to explain a slow first load (free-tier cold start)
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const progress = Math.min(92, (elapsed / EXPECTED_WAIT) * 92);
  const step =
    elapsed < 5
      ? "Connecting to the server…"
      : elapsed < 30
      ? "Waking up the server…"
      : "Still working — thanks for your patience.";
  const showNote = showColdStartNote && elapsed >= 4;

  const floorKT = (k) => `0;${((k + 0.88) * C).toFixed(4)};0.97;1`;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden px-4 text-center select-none ${
        fullScreen
          ? "fixed inset-0 z-[9999] min-h-screen bg-[var(--pv-illustration-bg)]"
          : "min-h-[60vh] rounded-2xl bg-transparent"
      }`}
    >
      {fullScreen && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60 [background-image:linear-gradient(var(--pv-marketing-grid-line)_1px,transparent_1px),linear-gradient(90deg,var(--pv-marketing-grid-line)_1px,transparent_1px)] [background-size:36px_36px] [mask-image:radial-gradient(circle_at_center,black,transparent_70%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,var(--pv-effects-amber-glow)_0%,transparent_60%)]"
          />
        </>
      )}

      <svg
        viewBox="0 0 360 234"
        className="relative w-[24rem] max-h-[34vh] max-w-[92vw]"
        aria-hidden="true"
      >
        <defs>
          {/* one building module: slab + lit windows */}
          <g id={slab}>
            <rect width="72" height="26" rx="1.5" fill="var(--pv-illustration-crane-dark)" />
            <rect width="72" height="3" fill="var(--pv-illustration-crane-top)" />
            {[8, 24, 40, 56].map((x) => (
              <rect key={x} x={x} y="9" width="10" height="10" rx="1" fill="var(--pv-illustration-cabin-light)" opacity="0.92" />
            ))}
          </g>
        </defs>

        {/* clouds */}
        {[
          { y: 26, d: 42, s: 1 },
          { y: 58, d: 60, s: 0.7 },
        ].map((c, i) => (
          <g key={i} fill="var(--pv-marketing-line)" transform={`translate(${i ? 200 : 20} ${c.y}) scale(${c.s})`}>
            <ellipse cx="0" cy="0" rx="22" ry="7" />
            <ellipse cx="12" cy="-6" rx="14" ry="8" />
            {!reduce && (
              <animateTransform
                attributeName="transform"
                type="translate"
                values={`-70 ${c.y};430 ${c.y}`}
                dur={`${c.d}s`}
                repeatCount="indefinite"
              />
            )}
          </g>
        ))}

        {/* far skyline */}
        <g fill="var(--pv-marketing-line)">
          <rect x="4" y="176" width="20" height="32" />
          <rect x="26" y="156" width="24" height="52" />
          <rect x="300" y="170" width="22" height="38" />
          <rect x="324" y="150" width="28" height="58" />
        </g>

        {/* ground */}
        <rect x="0" y={GROUND} width="360" height="5" fill="var(--pv-illustration-ground)" />

        {/* tower blueprint outline */}
        <rect
          x={TX - 36}
          y={GROUND - FH * FLOORS}
          width="72"
          height={FH * FLOORS}
          fill="none"
          stroke="var(--pv-illustration-mast)"
          strokeWidth="1"
          strokeDasharray="4 4"
          opacity="0.7"
        />

        {/* built floors */}
        {Array.from({ length: FLOORS }, (_, k) => (
          <g key={k} opacity={reduce ? 1 : 0}>
            <use href={`#${slab}`} x={TX - 36} y={GROUND - FH * (k + 1)} />
            <A name="opacity" values={[0, 1, 1, 0]} kt={floorKT(k)} discrete />
          </g>
        ))}

        {/* finishing flag */}
        <g opacity={reduce ? 1 : 0}>
          <line x1={TX} y1={GROUND - FH * FLOORS} x2={TX} y2={GROUND - FH * FLOORS - 20} stroke="var(--pv-illustration-outline)" strokeWidth="1.5" />
          <polygon
            points={`${TX},${GROUND - FH * FLOORS - 20} ${TX + 15},${GROUND - FH * FLOORS - 15} ${TX},${GROUND - FH * FLOORS - 10}`}
            fill="var(--pv-illustration-green)"
          />
          <A name="opacity" values={[0, 1, 1, 0]} kt={`0;${(FLOORS * C).toFixed(4)};0.97;1`} discrete />
        </g>

        {/* material pile */}
        <g stroke="var(--pv-marketing-hi-vis)" strokeWidth="1.5">
          <use href={`#${slab}`} x={PX - 36} y={GROUND - FH} />
          <A name="opacity" values={pts.map((p) => p.pile)} discrete />
        </g>

        {/* ---- tower crane ---- */}
        <g>
          <rect x="248" y={GROUND - 3} width="28" height="4" fill="var(--pv-illustration-outline)" />
          <polyline points={zigV(10)} fill="none" stroke="var(--pv-marketing-hi-vis)" strokeWidth="1.6" />
          <line x1="256" y1="30" x2="256" y2={GROUND} stroke="var(--pv-marketing-hi-vis)" strokeWidth="2.4" />
          <line x1="268" y1="30" x2="268" y2={GROUND} stroke="var(--pv-marketing-hi-vis)" strokeWidth="2.4" />
          {/* jib + counter-jib */}
          <polyline points={zigH(64, 330, 28, 38, 24)} fill="none" stroke="var(--pv-marketing-hi-vis)" strokeWidth="1.5" />
          <line x1="64" y1="38" x2="330" y2="38" stroke="var(--pv-marketing-hi-vis)" strokeWidth="2.4" />
          <line x1="64" y1="28" x2="330" y2="28" stroke="var(--pv-marketing-hi-vis)" strokeWidth="2.4" />
          <rect x="306" y="38" width="18" height="16" rx="2" fill="var(--pv-illustration-outline)" />
          <rect x="272" y="30" width="14" height="10" rx="1.5" fill="var(--pv-marketing-ink)" />
          <rect x="275" y="32" width="8" height="4" rx="1" fill="var(--pv-illustration-window)" />
          {/* apex + pendants */}
          <polygon points="256,28 268,28 262,10" fill="var(--pv-marketing-hi-vis)" />
          <line x1="262" y1="10" x2="68" y2="28" stroke="var(--pv-marketing-muted)" strokeWidth="0.8" />
          <line x1="262" y1="10" x2="320" y2="28" stroke="var(--pv-marketing-muted)" strokeWidth="0.8" />
          <circle cx="262" cy="8" r="2.2" fill="var(--pv-illustration-red)">
            {!reduce && (
              <animate attributeName="opacity" values="1;0.15;1" dur="1.2s" repeatCount="indefinite" />
            )}
          </circle>

          {/* trolley + cable */}
          <g transform={`translate(${TX} 0)`}>
            <A name="transform" values={pts.map((p) => `${p.x} 0`)} transform />
            <rect x="-7" y="38" width="14" height="6" rx="1.5" fill="var(--pv-marketing-ink)" />
            <line x1="0" y1="44" x2="0" y2={HUP} stroke="var(--pv-marketing-ink)" strokeWidth="1.2">
              <A name="y2" values={pts.map((p) => p.y)} />
            </line>
          </g>

          {/* hook + load */}
          <g transform={`translate(${TX} ${HUP})`}>
            <A name="transform" values={pts.map((p) => `${p.x} ${p.y}`)} transform />
            <path d="M-3 0h6v4a3 3 0 0 1-6 0z" fill="var(--pv-marketing-ink)" />
            <g opacity="0">
              <line x1="0" y1="4" x2="-36" y2="6" stroke="var(--pv-marketing-ink)" strokeWidth="0.9" />
              <line x1="0" y1="4" x2="36" y2="6" stroke="var(--pv-marketing-ink)" strokeWidth="0.9" />
              <g stroke="var(--pv-marketing-hi-vis)" strokeWidth="1.5">
                <use href={`#${slab}`} x="-36" y="6" />
              </g>
              <A name="opacity" values={pts.map((p) => p.att)} discrete />
            </g>
          </g>
        </g>

        {/* floor progress segments */}
        {Array.from({ length: FLOORS }, (_, k) => (
          <rect key={k} x={122 + k * 24} y="224" width="20" height="4" rx="2" fill={reduce ? "var(--pv-marketing-hi-vis)" : "var(--pv-illustration-ground)"}>
            <A name="fill" values={["var(--pv-illustration-ground)", "var(--pv-marketing-hi-vis)", "var(--pv-marketing-hi-vis)", "var(--pv-illustration-ground)"]} kt={floorKT(k)} discrete />
          </rect>
        ))}
      </svg>

      <div className="relative mt-6 flex flex-col items-center">
        <h2 className="text-base font-semibold tracking-tight text-slate-900">
          {message}
        </h2>
        {subtext && (
          <p className="mt-1 text-sm font-normal text-slate-500">{subtext}</p>
        )}
      </div>

      {showColdStartNote && (
        <div
          className={`relative mt-6 w-full max-w-sm transition-opacity duration-700 ${
            showNote ? "opacity-100" : "opacity-0"
          }`}
        >
          <div
            aria-hidden="true"
            className="h-1 w-full overflow-hidden rounded-full bg-slate-200"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-[width] duration-1000 ease-linear"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="mt-3 text-xs font-medium text-slate-700">{step}</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            The first visit can take 30–40 seconds because our server runs on a
            free hosting tier and sleeps when idle. After that, it&apos;s fast.
          </p>
        </div>
      )}

      {showBadge && (
        <a
          href={BADGE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="relative mt-8 inline-block opacity-90 transition-opacity hover:opacity-100"
        >
          <img
            src={BADGE_IMG}
            alt="Live on Alumni Link Launchpad by Saylani IT"
            width={332}
            height={76}
            className="h-auto w-full max-w-[220px]"
          />
        </a>
      )}

      <span className="sr-only">
        {message}. {subtext}
      </span>
    </div>
  );
}

export default LoadingState;
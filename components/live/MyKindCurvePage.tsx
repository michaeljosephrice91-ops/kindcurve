"use client";

import { useMemo, useState } from "react";
import { KCLogo } from "@/components/KCLogo";
import { DEEP, Range, monthName, useToday, useWidth } from "@/components/live/parts";
import { countEvent } from "@/lib/analytics";
import { gbp } from "@/lib/foundation";
import type { MyCharity, MyKindCurve } from "@/lib/myGiving";
import { buildPortfolio, firstMonthOf, monthlyTotal, ringArcs } from "@/lib/portfolio";
import { EVIDENCE, averageGiving, indexToMonth, lastGiftMonth, monthToIndex } from "@/lib/steadyGiving";

/**
 * One person's Kind Curve, for real: the charities they picked, how they split
 * a monthly gift, and how it adds up. It shows how Kind Curve works by example,
 * then hands over to the demo.
 *
 * The ring is the Kind Curve mark drawn with this person's own split.
 *
 * Charts are plain SVG and HTML, so the page opens quickly on a phone in the
 * middle of a conversation.
 */

/** "The Foundation" at the start of a line, "the Foundation" inside a sentence. */
const inSentence = (name: string) => name.replace(/^The /, "the ");

function listOf(parts: string[]): string {
  return parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

const NUMBER_WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

export function MyKindCurvePage({
  mine,
  now,
  site = "",
}: {
  mine: MyKindCurve;
  /** Server render time, as an ISO string. The browser's clock takes over. */
  now: string;
  /** Put before links into the site. Empty on the site itself. */
  site?: string;
}) {
  const today = useToday(now);
  const gifts = useMemo(() => mine.charities.map((c) => c.gift), [mine]);
  const perMonth = monthlyTotal(gifts);

  return (
    <main className="bg-kc-cream text-[#12333b] dark:bg-kc-dark dark:text-gray-100">
      <header style={{ background: DEEP }} className="text-kc-cream overflow-hidden">
        <Split mine={mine} perMonth={perMonth} />
        <AddingUp charities={mine.charities} today={today} />
      </header>
      <WhyMonthly perMonth={perMonth} />
      <BuildYours href={`${site}/onboarding/q1`} />
      <SmallPrint site={site} />
    </main>
  );
}

// ---------------------------------------------------------------------------
// 1. What I give to, and how it's split
// ---------------------------------------------------------------------------

function Split({ mine, perMonth }: { mine: MyKindCurve; perMonth: number }) {
  const n = mine.charities.length;
  return (
    <div className="max-w-[1040px] mx-auto px-6 pt-5">
      <div className="flex items-center gap-2.5 mb-8">
        <KCLogo size={30} variant="white" />
        <span className="font-semibold tracking-tight">Kind Curve</span>
      </div>

      <div className="sm:grid sm:grid-cols-[320px_1fr] sm:gap-14 sm:items-center">
        <Ring mine={mine} />
        <div>
          <h1 className="text-[38px] sm:text-[46px] leading-[1.05] font-semibold tracking-tight text-center sm:text-left mt-7 sm:mt-0">
            {mine.name}&apos;s <span className="whitespace-nowrap">Kind Curve</span>
          </h1>
          <p className="text-[17px] leading-relaxed text-kc-cream/80 text-center sm:text-left mt-3 mb-7 [text-wrap:balance]">
            {gbp(perMonth)} a month, split between {NUMBER_WORDS[n] ?? n} charities.
          </p>
          <ul>
            {mine.charities.map((c) => (
              <li key={c.name} className="grid grid-cols-[14px_1fr_auto] gap-x-3.5 py-3.5 border-t border-kc-cream/20">
                <span aria-hidden className="w-3.5 h-3.5 rounded-full mt-[5px]" style={{ background: c.colour }} />
                <span className="min-w-0">
                  <span className="block text-[17px] font-semibold leading-snug">{c.name}</span>
                  <span className="block text-[15px] leading-snug text-kc-cream/75 mt-0.5">{c.about}</span>
                </span>
                <span className="text-[17px] font-semibold tabular-nums">{gbp(c.gift.monthly)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="text-[17px] leading-relaxed border-t border-kc-cream/20 pt-5">
        That&apos;s how Kind Curve works. You pick your causes, split one
        monthly gift between them, and watch it add up.
      </p>
    </div>
  );
}

const RING = { radius: 42, stroke: 13, gap: 3 };

function Ring({ mine }: { mine: MyKindCurve }) {
  const amounts = mine.charities.map((c) => c.gift.monthly);
  const arcs = ringArcs(amounts, RING);
  const around = 2 * Math.PI * RING.radius;
  const label = `The split: ${listOf(mine.charities.map((c) => `${gbp(c.gift.monthly)} to ${inSentence(c.name)}`))}.`;

  return (
    <div className="relative w-[280px] h-[280px] sm:w-[320px] sm:h-[320px] mx-auto">
      {/* The ring draws itself once. With no scripts, or with motion turned down, it's simply there. */}
      <style>{`
        @keyframes kc-arc { from { stroke-dasharray: 0.01 ${around.toFixed(2)}; } }
        @keyframes kc-arc-label { from { opacity: 0; } }
        @media (prefers-reduced-motion: no-preference) {
          .kc-arc { animation: kc-arc 900ms cubic-bezier(0.22, 0.7, 0.2, 1) both; }
          .kc-arc-label { animation: kc-arc-label 300ms 700ms both; }
        }
      `}</style>
      <svg viewBox="0 0 100 100" className="w-full h-full block" role="img" aria-label={label}>
        {arcs.map((a, i) => (
          <circle
            key={mine.charities[i].name}
            className="kc-arc"
            cx="50"
            cy="50"
            r={RING.radius}
            fill="none"
            stroke={mine.charities[i].colour}
            strokeWidth={RING.stroke}
            strokeLinecap="round"
            strokeDasharray={`${a.dash.toFixed(2)} ${(around - a.dash).toFixed(2)}`}
            strokeDashoffset={(-a.offset).toFixed(2)}
            transform="rotate(-90 50 50)"
          />
        ))}
        {arcs.map((a, i) => {
          const angle = ((a.middle - 90) * Math.PI) / 180;
          return (
            <text
              key={mine.charities[i].name}
              className="kc-arc-label"
              x={(50 + RING.radius * Math.cos(angle)).toFixed(2)}
              y={(50 + RING.radius * Math.sin(angle)).toFixed(2)}
              dy="0.35em"
              textAnchor="middle"
              fontSize="6"
              fontWeight="700"
              fill="#041a20"
            >
              {gbp(amounts[i])}
            </text>
          );
        })}
      </svg>
      {mine.photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mine.photo}
          alt={mine.name}
          width={176}
          height={176}
          className="absolute inset-0 m-auto w-[62%] h-[62%] rounded-full object-cover"
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. How it adds up
// ---------------------------------------------------------------------------

function AddingUp({ charities, today }: { charities: MyCharity[]; today: Date }) {
  const gifts = useMemo(() => charities.map((c) => c.gift), [charities]);
  const first = firstMonthOf(gifts);
  const start = monthToIndex(first);
  const last = lastGiftMonth(today, gifts[0].giftDay);
  const done = Math.max(0, monthToIndex(last) - start + 1);

  const minYears = Math.min(10, Math.max(1, Math.ceil((done + 1) / 12)));
  const [chosen, setChosen] = useState(5);
  const years = Math.max(chosen, minYears);
  const end = indexToMonth(start + years * 12 - 1);
  const points = useMemo(() => buildPortfolio(gifts, end), [gifts, end]);
  const atEnd = points[points.length - 1];
  const soFar = points[done - 1]?.total ?? 0;
  const yearsOut = `${years} ${years === 1 ? "year" : "years"}`;

  const [touched, setTouched] = useState<number | null>(null);
  const { ref, width } = useWidth<HTMLDivElement>(390);
  const H = 236;
  const TOP = 34;
  const step = width / points.length;
  const gap = step > 12 ? 4 : step > 5 ? 1.5 : 0.5;
  const y = (v: number) => (v / (atEnd.total || 1)) * (H - TOP);
  const todayX = done * step;
  const at = touched === null ? null : points[Math.min(points.length - 1, Math.max(0, touched))];
  const pointAt = (e: React.PointerEvent<SVGSVGElement>) =>
    setTouched(Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / step));

  return (
    <section>
      <div className="max-w-[1040px] mx-auto px-6 pt-12">
        <h2 className="text-[32px] sm:text-[40px] leading-[1.08] font-semibold tracking-tight [text-wrap:balance] mb-6">How mine adds up</h2>
        <div className="flex gap-10 sm:gap-20 items-end">
          <div>
            <p className="text-[15px] text-kc-cream/80">Given so far</p>
            <p className="text-[44px] sm:text-[56px] leading-[1.1] font-semibold tracking-[-0.03em]">{gbp(soFar)}</p>
          </div>
          <div>
            <p className="text-[15px] text-kc-cream/80">After {yearsOut}</p>
            <p className="text-[44px] sm:text-[56px] leading-[1.1] font-semibold tracking-[-0.03em]">{gbp(atEnd.total)}</p>
          </div>
        </div>
        <p className="text-[15px] leading-relaxed text-kc-cream/80 mt-1.5">
          {done === 0
            ? `It starts in ${monthName(first)}.`
            : `Counted to the end of ${monthName(last)}. The faded bars are still to come.`}
        </p>
      </div>

      <div ref={ref} className="max-w-[1040px] mx-auto mt-4">
        <svg
          width={width}
          height={H}
          role="img"
          aria-label={`Running total month by month: ${gbp(soFar)} so far, and ${gbp(atEnd.total)} by ${monthName(end)} if nothing changes.`}
          className="block touch-pan-y select-none"
          onPointerDown={pointAt}
          onPointerMove={pointAt}
          onPointerLeave={() => setTouched(null)}
          onPointerCancel={() => setTouched(null)}
        >
          {points.map((p, i) => {
            let base = H;
            return (
              // Until the first month counts there's nothing to fade against.
              <g key={p.month} opacity={at ? (p === at ? 1 : 0.4) : done === 0 || i < done ? 1 : 0.42}>
                {p.each.map((v, j) => {
                  const h = y(v);
                  base -= h;
                  // A sliver of background between shares, once they're tall enough to spare it.
                  const between = h > 6 && j < p.each.length - 1 ? 2 : 0;
                  return (
                    <rect
                      key={j}
                      x={i * step + gap / 2}
                      y={base + between}
                      width={Math.max(0.6, step - gap)}
                      height={Math.max(0, h - between)}
                      fill={charities[j].colour}
                    />
                  );
                })}
              </g>
            );
          })}
          {done > 0 && !at && (
            <text
              x={todayX + (todayX < width * 0.7 ? 6 : -6)}
              y={TOP - 14}
              textAnchor={todayX < width * 0.7 ? "start" : "end"}
              fill="#FFF9EB"
              fontSize={14}
              fontWeight={600}
            >
              Today
            </text>
          )}
          {done > 0 && !at && <line x1={todayX} x2={todayX} y1={TOP - 26} y2={H} stroke="#FFF9EB" strokeWidth={1.5} />}
          {at && (
            <text x={24} y={TOP - 14} fill="#FFF9EB" fontSize={15}>
              <tspan fontWeight={700}>{gbp(at.total)}</tspan> by the end of {monthName(at.month)}
            </text>
          )}
        </svg>
      </div>

      <div className="bg-black/20">
        <div className="max-w-[1040px] mx-auto px-6 py-5">
          <Range
            id="look-ahead"
            label="Look ahead"
            value={years}
            min={minYears}
            max={10}
            step={1}
            onChange={setChosen}
            out={yearsOut}
            tone="dark"
          />
          <p className="text-[15px] leading-relaxed text-kc-cream/85 mt-2">
            If I keep going until {monthName(end)}, that&apos;s{" "}
            {listOf(charities.map((c, i) => `${gbp(atEnd.each[i])} to ${inSentence(c.name)}`))}.
          </p>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 3. Why every month
// ---------------------------------------------------------------------------

function WhyMonthly({ perMonth }: { perMonth: number }) {
  const YEARS = 10;
  const { monthly, onceAYear } = averageGiving(perMonth, YEARS)[YEARS - 1];
  const near = (v: number) => gbp(Math.round(v / 10) * 10);
  const link = "underline underline-offset-2 decoration-1";
  const stop = Math.round(EVIDENCE.directDebitStop.value * 100);
  const again = Math.round(EVIDENCE.givesAgainNextYear.value * 100);

  return (
    <section className="max-w-[1040px] mx-auto px-6 py-14">
      <h2 className="text-[32px] sm:text-[40px] leading-[1.08] font-semibold tracking-tight [text-wrap:balance] mb-3">Why every month</h2>
      <p className="text-[17px] leading-relaxed max-w-[60ch] mb-7">
        People who give monthly end up giving more, because more of them keep
        going. Most people stop at some point, so after ten years the average
        person giving {gbp(perMonth * 12)} a year has given this much.
      </p>
      <dl className="max-w-[620px] space-y-5">
        <Bar label="Every month" value={near(monthly)} share={1} colour="#267D91" />
        <Bar label="Once a year" value={near(onceAYear)} share={onceAYear / monthly} colour="#E07060" />
      </dl>
      <p className="text-[14px] leading-relaxed max-w-[66ch] mt-7 text-[#12333b]/80 dark:text-gray-400">
        Assumes {stop}% of direct debits are cancelled each month, a{" "}
        <a className={link} href={EVIDENCE.directDebitStop.url}>UK benchmark from 2019</a>, and {again}% of donors give
        again the next year, from{" "}
        <a className={link} href={EVIDENCE.givesAgainNextYear.url}>US figures for 2025</a>. Some of the gap will be down
        to who signs up to give monthly.
      </p>
    </section>
  );
}

function Bar({ label, value, share, colour }: { label: string; value: string; share: number; colour: string }) {
  return (
    <div>
      <dt className="text-[15px]">{label}</dt>
      <dd className="flex items-center gap-3 mt-1.5">
        <span aria-hidden className="h-7 rounded-r-[4px]" style={{ background: colour, width: `${share * 72}%` }} />
        <span className="text-[20px] font-semibold tracking-tight">{value}</span>
      </dd>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 4. The ask, and the small print
// ---------------------------------------------------------------------------

function BuildYours({ href }: { href: string }) {
  return (
    <section className="bg-kc-green text-[#062a32]">
      <div className="max-w-[1040px] mx-auto px-6 py-14">
        <h2 className="text-[32px] sm:text-[40px] leading-[1.08] font-semibold tracking-tight [text-wrap:balance] mb-3">
          It curves when you start yours
        </h2>
        <p className="text-[17px] leading-relaxed max-w-[54ch] mb-7">
          On my own, I&apos;m a straight line. What bends it is someone else
          picking their causes and starting too.
        </p>
        <a
          href={href}
          onClick={() => countEvent("built_from_live")}
          className="inline-flex items-center justify-center min-h-[52px] w-full sm:w-auto px-10 rounded-full font-semibold text-kc-cream bg-[#0b3b45] hover:bg-[#12505d] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#062a32]"
        >
          Build yours
        </a>
        <p className="text-[14px] mt-3">
          Takes about two minutes. It&apos;s a demonstration, so there&apos;s no account and no payment.
        </p>
      </div>
    </section>
  );
}

function SmallPrint({ site }: { site: string }) {
  return (
    <footer style={{ background: DEEP }} className="text-kc-cream">
      <div className="max-w-[1040px] mx-auto px-6 pt-10 pb-12 text-[15px] leading-relaxed text-kc-cream/85">
        <p className="max-w-[62ch]">
          These are my own gifts, counted at the end of each month. If I miss
          one, it&apos;ll show. The money goes straight to the charities, not
          through Kind Curve, and none of them is involved in this page.
        </p>
        <p className="mt-4">
          <a className="underline underline-offset-2 decoration-1 text-kc-cream" href={`${site}/model`}>
            How Kind Curve&apos;s numbers are built
          </a>
        </p>
      </div>
    </footer>
  );
}

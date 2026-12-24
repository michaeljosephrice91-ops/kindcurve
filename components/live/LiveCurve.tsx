"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { KCLogo } from "@/components/KCLogo";
import { countEvent } from "@/lib/analytics";
import { DEFAULT_SPLIT, encodeSplit, gbp } from "@/lib/foundation";
import type { LiveGiving } from "@/lib/myGiving";
import {
  EVIDENCE,
  buildLedger,
  givingAgain,
  indexToMonth,
  lastGiftMonth,
  monthToIndex,
  peopleAfter,
  stillGiving,
  yearsGivenMonthly,
  yearsGivenOnceAYear,
  type Month,
} from "@/lib/steadyGiving";

/**
 * One person's giving, live, with the working shown.
 *
 * The page tells one story in order: my gift is a straight line; most of what
 * monthly giving adds is people staying; the only thing that bends the line
 * into a curve is each giver bringing in someone else.
 *
 * Charts are plain SVG and HTML. There is no charting library here, so the
 * page stays light enough to open on a phone in the middle of a conversation.
 */

const DEEP = "#0b3b45";
const SPREAD_STEPS = [0, 0.5, 1, 1.5, 2];
const SPREAD_WORDS: Record<number, string> = {
  0: "nobody",
  0.5: "one between two",
  1: "one person",
  1.5: "three between two",
  2: "two people",
};

function monthName(m: Month): string {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1, 15).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function useWidth<T extends HTMLElement>(initial: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth || initial);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [initial]);
  return { ref, width };
}

export function LiveCurve({
  giving,
  now,
  startHref,
}: {
  giving: LiveGiving;
  /** Server render time, as an ISO string. The browser's clock takes over. */
  now: string;
  startHref?: string;
}) {
  const [today, setToday] = useState(() => new Date(now));
  useEffect(() => {
    setToday(new Date());
    const t = setInterval(() => setToday(new Date()), 60 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  const { gift, name, to } = giving;
  const last = lastGiftMonth(today, gift.giftDay);
  const start = monthToIndex(gift.firstMonth);
  const done = Math.max(0, monthToIndex(last) - start + 1);
  const soFar = buildLedger(gift, last)[done - 1];
  const amountNow = [...(gift.changes ?? [])]
    .filter((c) => c.from <= last)
    .sort((a, b) => a.from.localeCompare(b.from))
    .pop()?.monthly ?? gift.monthly;

  const href =
    startHref ??
    `/foundation?s=${encodeSplit(DEFAULT_SPLIT)}&from=${encodeURIComponent(name)}`;

  return (
    <main className="bg-kc-cream text-[#12333b] dark:bg-kc-dark dark:text-gray-100">
      <Hero
        name={name}
        to={to}
        photo={giving.photo}
        amount={amountNow}
        firstMonth={gift.firstMonth}
        reached={soFar?.reached ?? 0}
        fromMe={soFar?.fromMe ?? 0}
        fromMatch={soFar?.fromMatch ?? 0}
        gift={gift}
        done={done}
        next={indexToMonth(Math.max(start, monthToIndex(last) + 1))}
      />
      <Staying />
      <Spreading />
      <MyNumber broughtIn={giving.broughtIn} href={href} />
      <Working />
    </main>
  );
}

// ---------------------------------------------------------------------------
// 1. My gift: a straight line
// ---------------------------------------------------------------------------

function Hero({
  name, to, photo, amount, firstMonth, reached, fromMe, fromMatch, gift, done, next,
}: {
  name: string;
  to: string;
  photo?: string;
  amount: number;
  firstMonth: Month;
  reached: number;
  fromMe: number;
  fromMatch: number;
  gift: LiveGiving["gift"];
  done: number;
  next: Month;
}) {
  const minYears = Math.min(10, Math.max(1, Math.ceil((done + 1) / 12)));
  const [years, setYears] = useState(minYears);
  const horizon = Math.max(years, minYears) * 12;
  const end = indexToMonth(monthToIndex(firstMonth) + horizon - 1);
  const ledger = useMemo(() => buildLedger(gift, end), [gift, end]);
  const atEnd = ledger[ledger.length - 1];

  const { ref, width } = useWidth<HTMLDivElement>(390);
  const H = 232;
  const TOP = 30;
  const max = atEnd?.reached || 1;
  const step = width / ledger.length;
  const gap = step > 12 ? 4 : step > 5 ? 1.5 : 0.5;
  const y = (v: number) => (v / max) * (H - TOP);
  const todayX = done * step;

  return (
    <header style={{ background: DEEP }} className="text-kc-cream overflow-hidden">
      <div className="max-w-[1040px] mx-auto px-6 pt-5">
        <div className="flex items-center gap-2.5 mb-9">
          <KCLogo size={30} variant="white" />
          <span className="font-semibold tracking-tight">Kind Curve</span>
        </div>

        <div className="flex items-center gap-5 mb-4">
          {photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt={name} width={104} height={104} className="w-[104px] h-[104px] rounded-full object-cover shrink-0" />
          )}
          <h1 className="text-[38px] sm:text-[46px] leading-[1.05] font-semibold tracking-tight">
            {name}&apos;s curve
          </h1>
        </div>
        <p className="text-[17px] leading-relaxed text-kc-cream/80 max-w-[34ch] sm:max-w-none mb-8">
          My own giving, kept up to date. {gbp(amount)} a month to {to}{" "}
          {done > 0 ? "since" : "from"} {monthName(firstMonth)}.
        </p>

        <p className="text-[76px] sm:text-[104px] leading-[0.95] font-semibold tracking-[-0.04em] tabular-nums">
          {gbp(reached)}
        </p>
        <p className="text-[17px] mt-2">
          has reached {to} so far.{" "}
          <span className="text-kc-cream/80">
            {done > 0
              ? `${gbp(fromMe)} from me, ${gbp(fromMatch)} matched.`
              : `My first ${gbp(amount)} goes in ${monthName(next)}.`}
          </span>
        </p>
      </div>

      <div ref={ref} className="max-w-[1040px] mx-auto mt-5">
        <svg
          width={width}
          height={H}
          role="img"
          aria-label={`Running total each month. ${gbp(reached)} so far, and ${gbp(max)} by ${monthName(end)} if nothing changes.`}
          className="block"
        >
          {ledger.map((p, i) => {
            const past = i < done;
            const w = Math.max(0.6, step - gap);
            return (
              <g key={p.month} opacity={past ? 1 : 0.32}>
                <rect x={i * step + gap / 2} y={H - y(p.fromMe)} width={w} height={y(p.fromMe)} fill="#FFF9EB" />
                <rect x={i * step + gap / 2} y={H - y(p.reached)} width={w} height={y(p.fromMatch)} fill="#4BB78F" />
              </g>
            );
          })}
          {done > 0 && (
            <g>
              <line x1={todayX} x2={todayX} y1={TOP - 6} y2={H} stroke="#E07060" strokeWidth={2} />
              <text
                x={todayX + (todayX < width * 0.7 ? 8 : -8)}
                y={TOP + 6}
                textAnchor={todayX < width * 0.7 ? "start" : "end"}
                fill="#FFF9EB"
                fontSize={14}
                fontWeight={600}
              >
                Today
              </text>
            </g>
          )}
        </svg>
      </div>

      <div className="bg-black/20">
        <div className="max-w-[1040px] mx-auto px-6 py-5">
          <Range
            id="look-ahead"
            label="Look ahead"
            value={Math.max(years, minYears)}
            min={minYears}
            max={10}
            step={1}
            onChange={setYears}
            out={`${Math.max(years, minYears)} ${Math.max(years, minYears) === 1 ? "year" : "years"}`}
            tone="dark"
          />
          <p className="text-[15px] leading-relaxed text-kc-cream/85 mt-2">
            If I keep going until {monthName(end)}, that&apos;s{" "}
            <strong className="font-semibold text-kc-cream">{gbp(atEnd?.reached ?? 0)}</strong>, with{" "}
            {gbp(atEnd?.fromMe ?? 0)} of it from me.
            {done > 0 && ` Next gift: ${monthName(next)}.`}
          </p>
        </div>
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// 2. Staying
// ---------------------------------------------------------------------------

function Staying() {
  const [years, setYears] = useState(5);
  const monthly = Math.round(stillGiving(100, years));
  const once = Math.round(givingAgain(100, years));
  const YEARLY = 240;
  const monthlyTotal = 100 * YEARLY * yearsGivenMonthly(years);
  const onceTotal = 100 * YEARLY * yearsGivenOnceAYear(years);
  const top = 100 * YEARLY * yearsGivenMonthly(10);
  const near = (v: number) => gbp(Math.round(v / 1000) * 1000);

  return (
    <section className="max-w-[1040px] mx-auto px-6 pt-14 pb-14">
      <h2 className="text-[32px] sm:text-[40px] leading-[1.08] font-semibold tracking-tight mb-3">
        Monthly works because people stay
      </h2>
      <p className="text-[17px] leading-relaxed max-w-[60ch] mb-7">
        A hundred people start giving £20 a month through payroll. Another
        hundred give the same £240 in one go, and are asked again each year.
      </p>

      <Range
        id="staying-years"
        label="Move the years on"
        value={years}
        min={1}
        max={10}
        step={1}
        onChange={setYears}
        out={`After ${years} ${years === 1 ? "year" : "years"}`}
      />

      <div className="grid grid-cols-2 gap-6 sm:gap-14 mt-6">
        <Crowd title="Every month" left={monthly} total={near(monthlyTotal)} share={monthlyTotal / top} color="#267D91" />
        <Crowd title="Once a year" left={once} total={near(onceTotal)} share={onceTotal / top} color="#E07060" />
      </div>

      <p className="text-[17px] leading-relaxed max-w-[60ch] mt-7">
        Same yearly amount. The difference is who&apos;s still there.
      </p>
    </section>
  );
}

function Crowd({ title, left, total, share, color }: {
  title: string; left: number; total: string; share: number; color: string;
}) {
  return (
    <div className="min-w-0 max-w-[340px]">
      <p className="text-[17px] font-semibold mb-3">{title}</p>
      <div className="grid grid-cols-10 gap-[3px] sm:gap-1.5" role="img" aria-label={`${left} of 100 still giving`}>
        {Array.from({ length: 100 }, (_, i) => (
          <span
            key={i}
            className="aspect-square rounded-full border transition-colors duration-200 motion-reduce:transition-none"
            style={{ borderColor: color, background: i < left ? color : "transparent", opacity: i < left ? 1 : 0.35 }}
          />
        ))}
      </div>
      <p className="mt-3.5 leading-tight">
        <span className="text-[34px] sm:text-[44px] font-semibold tracking-tight tabular-nums">{left}</span>{" "}
        <span className="text-[15px]">still giving</span>
      </p>
      <div className="h-2.5 rounded-full mt-3" style={{ background: color, width: `${Math.max(3, share * 100)}%` }} />
      <p className="text-[15px] mt-1.5 tabular-nums">{total} given</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. Spreading: the only part that curves
// ---------------------------------------------------------------------------

function Spreading() {
  const [each, setEach] = useState(1);
  const { ref, width } = useWidth<HTMLDivElement>(342);
  const H = 250;
  const PAD = { top: 16, right: 40, bottom: 26, left: 0 };
  const max = peopleAfter(100, 2, 10);
  const x = (t: number) => PAD.left + (t / 10) * (width - PAD.left - PAD.right);
  const y = (n: number) => H - PAD.bottom - (n / max) * (H - PAD.top - PAD.bottom);
  const path = (r: number) =>
    Array.from({ length: 41 }, (_, i) => i / 4)
      .map((t, i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(peopleAfter(100, r, t)).toFixed(1)}`)
      .join(" ");
  const after = Math.round(peopleAfter(100, each, 10));

  // End labels, lowest first, nudged apart so none touch.
  const labels = SPREAD_STEPS.map((r) => ({ r, n: peopleAfter(100, r, 10), at: 0 }));
  labels.forEach((l, i) => {
    const ideal = y(l.n) + 5;
    l.at = i === 0 ? ideal + 4 : Math.min(ideal, labels[i - 1].at - 16);
  });

  return (
    <section className="bg-kc-green text-[#062a32]">
      <div className="max-w-[1040px] mx-auto px-6 py-14">
        <h2 className="text-[32px] sm:text-[40px] leading-[1.08] font-semibold tracking-tight mb-3">
          It only curves if it spreads
        </h2>
        <p className="text-[17px] leading-relaxed max-w-[60ch] mb-7">
          On my own, I&apos;m a straight line, and everyone stops in the end:
          after about seven years, on average. What bends the line is each of us
          bringing in someone else before we do.
        </p>

        <Range
          id="spread"
          label="Before stopping, each giver brings in"
          value={each}
          min={0}
          max={2}
          step={0.5}
          onChange={setEach}
          out={SPREAD_WORDS[each]}
          tone="green"
        />

        <p className="mt-6 leading-tight">
          <span className="text-[56px] sm:text-[72px] font-semibold tracking-[-0.03em] tabular-nums">{after}</span>{" "}
          <span className="text-[17px]">people giving after ten years, from 100 at the start</span>
        </p>

        <div ref={ref} className="mt-4">
          <svg width={width} height={H} role="img" className="block overflow-visible"
            aria-label={`Number of givers over ten years. With ${SPREAD_WORDS[each]} brought in by each giver, 100 become ${after}.`}>
            <line x1={x(0)} x2={x(10)} y1={y(0)} y2={y(0)} stroke="#062a32" strokeOpacity={0.35} />
            {[0, 5, 10].map((t) => (
              <text key={t} x={x(t)} y={H - 6} fontSize={14} fill="#062a32"
                textAnchor={t === 0 ? "start" : t === 10 ? "end" : "middle"}>
                {t === 0 ? "Now" : `${t} years`}
              </text>
            ))}
            {SPREAD_STEPS.filter((r) => r !== each).map((r) => (
              <path key={r} d={path(r)} fill="none" stroke="#062a32" strokeOpacity={0.3} strokeWidth={1.5} />
            ))}
            <path d={path(each)} fill="none" stroke="#FFF9EB" strokeWidth={5} strokeLinecap="round" />
            {labels.map(({ r, n, at }) => (
              <text key={r} x={x(10) + 8} y={at} fontSize={14} fontWeight={r === each ? 700 : 400} fill="#062a32">
                {Math.round(n)}
              </text>
            ))}
          </svg>
        </div>

        <p className="text-[17px] leading-relaxed max-w-[60ch] mt-5 font-medium">
          Below one, it fades. At one, it holds. Above one, it compounds.
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 4. My number, and the ask
// ---------------------------------------------------------------------------

function MyNumber({ broughtIn, href }: { broughtIn: number; href: string }) {
  return (
    <section className="max-w-[1040px] mx-auto px-6 py-14 sm:grid sm:grid-cols-[auto_1fr] sm:gap-12 sm:items-center">
      <div className="mb-5 sm:mb-0">
        <p className="text-[104px] sm:text-[150px] leading-[0.85] font-semibold tracking-[-0.05em] tabular-nums text-kc-teal dark:text-kc-cyan">
          {broughtIn}
        </p>
        <p className="text-[17px] mt-3">{broughtIn === 1 ? "person" : "people"} brought in by me so far</p>
      </div>
      <div className="max-w-[46ch]">
        <h2 className="text-[32px] sm:text-[40px] leading-[1.08] font-semibold tracking-tight mb-3">
          {broughtIn === 0 ? "I need one" : "One each keeps it going"}
        </h2>
        <p className="text-[17px] leading-relaxed mb-6">
          If everyone who gives finds one more person, it never runs out.
          That&apos;s the whole idea.
        </p>
        <a
          href={href}
          onClick={() => countEvent("started_from_live")}
          className="inline-flex items-center justify-center min-h-[52px] w-full sm:w-auto px-8 rounded-full font-semibold text-kc-cream bg-[#0b3b45] hover:bg-[#12505d] dark:bg-kc-cyan dark:text-[#062a32] dark:hover:bg-[#5fe0f1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kc-teal"
        >
          Start yours from mine
        </a>
        <p className="text-[14px] mt-3 opacity-75">
          Opens a one-minute calculator. It doesn&apos;t take a payment or your details.
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// 5. The working
// ---------------------------------------------------------------------------

function Working() {
  const link = "underline underline-offset-2 decoration-1";
  const rows: { what: string; kind: string; body: React.ReactNode }[] = [
    { what: "My gift", kind: "Fact", body: "What I actually give. If I miss a month, it stays on the record." },
    {
      what: "The match", kind: "Rule",
      body: "£2 for every £1 in the first year, then £1 for £1. The Foundation sets it and can change it.",
    },
    {
      what: "Seven years", kind: "Published",
      body: (
        <>
          How long the average payroll giver stays, from a paper by the{" "}
          <a className={link} href={EVIDENCE.payrollYears.url}>Behavioural Insights Team</a>. It gives no source
          for the figure.
        </>
      ),
    },
    {
      what: `${Math.round(EVIDENCE.givesAgainNextYear.value * 100)}% give again`, kind: "Published",
      body: (
        <>
          The share of donors who gave again the next year, from{" "}
          <a className={link} href={EVIDENCE.givesAgainNextYear.url}>US figures on 7.8 million people</a>. It counts
          monthly givers too, so it&apos;s kind to one-off giving. Some of the gap will be down to who signs up for
          payroll in the first place.
        </>
      ),
    },
    {
      what: "Bringing people in", kind: "Unknown",
      body: "Nobody has measured it here. That's what my number is for. It assumes there's always someone new to ask, so in one office it would level off.",
    },
  ];
  return (
    <footer style={{ background: DEEP }} className="text-kc-cream">
      <div className="max-w-[1040px] mx-auto px-6 pt-14 pb-12">
        <h2 className="text-[28px] sm:text-[34px] leading-[1.1] font-semibold tracking-tight mb-6">
          What&apos;s known, and what isn&apos;t
        </h2>
        <dl>
          {rows.map((r) => (
            <div key={r.what} className="grid sm:grid-cols-[220px_1fr] gap-x-8 gap-y-1 py-4 border-t border-kc-cream/20">
              <dt className="text-[17px] font-semibold flex sm:block items-baseline justify-between gap-3">
                {r.what}
                <span className="text-[14px] font-medium text-[#8fe0c2] sm:block sm:mt-0.5">{r.kind}</span>
              </dt>
              <dd className="text-[16px] leading-relaxed text-kc-cream/85 max-w-[62ch]">{r.body}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[14px] leading-relaxed text-kc-cream/75 mt-8 max-w-[62ch]">
          My own page, not an official Foundation page. Nothing here takes a
          payment or stores your details.
        </p>
      </div>
    </footer>
  );
}

// ---------------------------------------------------------------------------
// Slider
// ---------------------------------------------------------------------------

function Range({
  id, label, value, min, max, step, onChange, out, tone = "light",
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  out: string;
  tone?: "light" | "dark" | "green";
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-[15px]">{label}</label>
        <output htmlFor={id} className="text-[17px] font-semibold tabular-nums text-right">{out}</output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-valuetext={out}
        className={`live-range live-range-${tone} w-full`}
      />
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { BackButton, Card, PageShell } from "@/components/ui/shared";
import { Toggle, Stat, FoundationDisclaimer } from "@/components/foundation/FoundationShared";
import { groupTotals, pushResult, gbp, FEATURES, type GroupRow } from "@/lib/foundation";

/**
 * Foundation-wide view: a what-if planner for the Foundation team.
 *
 * Rows are practices, regions or teams. Totals show what steady monthly giving
 * adds up to, and the scenario shows what a push on uptake or average gift
 * would add. Nothing entered is saved or sent anywhere: it lives in this tab.
 */

let nextId = 4;

const STARTER_ROWS: GroupRow[] = [
  { id: "1", name: "Practice A", people: 120, uptakePct: 55, avgMonthly: 15 },
  { id: "2", name: "Practice B", people: 60, uptakePct: 40, avgMonthly: 12 },
  { id: "3", name: "Practice C", people: 25, uptakePct: 30, avgMonthly: 10 },
];

export default function FoundationOverviewPage() {
  // Out of pilot scope: only available when the flag is on.
  if (!FEATURES.foundationOverview) {
    return (
      <PageShell>
        <div className="min-h-screen flex flex-col items-center justify-center text-center py-16">
          <p className="text-[12px] uppercase tracking-[0.14em] text-kc-teal dark:text-kc-cyan mb-2">
            Foundation edition
          </p>
          <h1 className="text-[24px] font-bold mb-3">Not part of the pilot yet</h1>
          <p className="text-gray-500 dark:text-gray-400 text-[15px] max-w-[360px] mb-8 leading-relaxed">
            The Foundation-wide view is turned off for now. Start with a personal
            curve or your practice&apos;s view.
          </p>
          <Link
            href="/foundation"
            className="text-[14px] text-kc-teal dark:text-kc-cyan underline underline-offset-2"
          >
            Build a personal curve
          </Link>
          <Link
            href="/foundation/practice"
            className="mt-3 text-[14px] text-kc-teal dark:text-kc-cyan underline underline-offset-2"
          >
            Your practice&apos;s view
          </Link>
        </div>
      </PageShell>
    );
  }

  return <FoundationOverviewInner />;
}

function FoundationOverviewInner() {
  const [rows, setRows] = useState<GroupRow[]>(STARTER_ROWS);
  const [matched, setMatched] = useState(true);
  const [uptakeLift, setUptakeLift] = useState(10);
  const [giftLift, setGiftLift] = useState(0);

  const now = useMemo(() => groupTotals(rows, matched), [rows, matched]);
  const push = useMemo(
    () => pushResult(rows, matched, uptakeLift, giftLift),
    [rows, matched, uptakeLift, giftLift]
  );

  const ranked = useMemo(
    () => [...rows].sort((a, b) => b.uptakePct - a.uptakePct),
    [rows]
  );

  const update = (id: string, patch: Partial<GroupRow>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const remove = (id: string) => setRows((rs) => rs.filter((r) => r.id !== id));
  const add = () =>
    setRows((rs) => [
      ...rs,
      { id: String(nextId++), name: `Practice ${String.fromCharCode(64 + rs.length + 1)}`, people: 20, uptakePct: 30, avgMonthly: 10 },
    ]);

  return (
    <PageShell>
      <BackButton href="/foundation" />
      <p className="text-[12px] uppercase tracking-[0.14em] text-kc-teal dark:text-kc-cyan mb-2">
        Foundation edition
      </p>
      <h1 className="text-[28px] font-bold mb-2">Foundation-wide view</h1>
      <p className="text-gray-500 dark:text-gray-400 text-[15px] mb-6 leading-relaxed">
        What steady monthly giving adds up to across practices, and what a
        push on uptake would add. Rows can be practices, regions or teams.
      </p>

      <Card className="mb-4">
        <div className="grid grid-cols-2 gap-4">
          <Stat label="Giving monthly" value={`${now.givers} of ${now.people}`} />
          <Stat label="Uptake" value={`${Math.round(now.uptakePct)}%`} />
          <Stat label="Raised a year" value={gbp(now.raised)} />
          <Stat label={matched ? "With match" : "Reaches"} value={gbp(now.withMatch)} accent />
        </div>
        <div className="border-t border-[#e8e4da] dark:border-kc-border mt-4 pt-2">
          <Toggle
            checked={matched}
            onChange={setMatched}
            label="Matched"
            hint="£2 for every £1 in a giver's first year, then £1 for £1. Today's givers are counted at £1 for £1."
          />
        </div>
      </Card>

      <Card className="mb-4">
        <p className="text-[15px] font-medium mb-1">What a push would add</p>
        <p className="text-[13px] text-gray-500 dark:text-gray-400 mb-4">
          Applied to every row, with uptake capped at 100%.
        </p>
        <Slider
          label="Uptake up by"
          value={uptakeLift}
          onChange={setUptakeLift}
          min={0}
          max={40}
          step={5}
          format={(v) => `${v} points`}
        />
        <div className="h-4" />
        <Slider
          label="Average gift up by"
          value={giftLift}
          onChange={setGiftLift}
          min={0}
          max={20}
          step={1}
          format={(v) => `£${v} a month`}
        />
        <div className="grid grid-cols-3 gap-3 mt-5">
          <Stat label="Extra givers" value={`+${push.extraGivers}`} />
          <Stat label={matched ? "Year 1, matched" : "Extra a year"} value={`+${gbp(push.extraYear1WithMatch)}`} accent />
          <Stat label={matched ? "After, matched" : "Extra a year"} value={`+${gbp(push.extraOngoingWithMatch)}`} />
        </div>
        {matched && (
          <p className="text-[12.5px] text-gray-400 mt-2">
            {gbp(push.extraRaised)} a year raised. New givers are double matched
            in their first year; bigger gifts from existing givers are matched
            £1 for £1.
          </p>
        )}
      </Card>

      <Card className="mb-4">
        <p className="text-[15px] font-medium mb-4">Uptake by row</p>
        <ul className="space-y-3">
          {ranked.map((r) => (
            <li key={r.id}>
              <div className="flex justify-between text-[14px] mb-1">
                <span className="truncate pr-3">{r.name || "Unnamed"}</span>
                <span className="font-semibold tabular-nums shrink-0">{r.uptakePct}%</span>
              </div>
              <div className="h-2.5 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-kc-teal to-kc-green"
                  style={{ width: `${Math.min(100, r.uptakePct)}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <p className="text-[15px] font-medium mt-6 mb-3">Rows</p>
      <div className="space-y-3">
        {rows.map((r) => (
          <Card key={r.id} className="!p-4">
            <div className="flex items-center gap-2 mb-3">
              <input
                value={r.name}
                onChange={(e) => update(r.id, { name: e.target.value.slice(0, 40) })}
                className="flex-1 min-w-0 bg-transparent outline-none text-[16px] font-semibold"
                aria-label="Row name"
              />
              <button
                onClick={() => remove(r.id)}
                className="text-gray-400 hover:text-kc-coral p-1"
                aria-label={`Remove ${r.name}`}
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <NumField label="People" value={r.people} min={0} onChange={(v) => update(r.id, { people: v })} />
              <NumField label="% giving" value={r.uptakePct} min={0} max={100} onChange={(v) => update(r.id, { uptakePct: v })} />
              <NumField label="Avg £/month" value={r.avgMonthly} min={0} onChange={(v) => update(r.id, { avgMonthly: v })} />
            </div>
          </Card>
        ))}
      </div>
      <button
        onClick={add}
        className="w-full mt-3 py-3.5 rounded-full border border-dashed border-kc-teal/50 dark:border-kc-cyan/50 text-kc-teal dark:text-kc-cyan text-[15px] inline-flex items-center justify-center gap-2"
      >
        <Plus size={18} /> Add a row
      </button>

      <p className="text-[12.5px] text-gray-400 mt-4 leading-relaxed">
        Nothing you enter here is saved or sent anywhere. It stays in this
        browser tab and is gone when you close it.
      </p>

      <Link
        href="/foundation/practice"
        className="block text-center text-[14px] text-kc-teal dark:text-kc-cyan underline underline-offset-2 mt-6"
      >
        Single practice view
      </Link>

      <FoundationDisclaimer />
    </PageShell>
  );
}

function Slider({
  label,
  value,
  onChange,
  min,
  max,
  step,
  format,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[14px]">{label}</span>
        <span className="text-[14px] font-semibold tabular-nums text-kc-teal dark:text-kc-cyan">
          {format(value)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full"
        style={{ accentColor: "#267D91" }}
        aria-label={label}
      />
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
  min,
  max,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max?: number;
}) {
  return (
    <label className="block">
      <span className="block text-[11.5px] text-gray-500 dark:text-gray-400 mb-1">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => {
          let v = parseFloat(e.target.value);
          if (!Number.isFinite(v)) v = 0;
          v = Math.max(min, max !== undefined ? Math.min(max, v) : v);
          onChange(v);
        }}
        className="w-full min-w-0 px-3 py-2 rounded-xl border border-[#e8e4da] dark:border-kc-border bg-transparent text-[15px] font-semibold tabular-nums outline-none focus:border-kc-teal dark:focus:border-kc-cyan"
      />
    </label>
  );
}

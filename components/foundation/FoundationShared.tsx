"use client";

import dynamic from "next/dynamic";
import { ArrowUpRight } from "lucide-react";
import {
  FOUNDATION_THEMES,
  SIGNUP_URL,
  PRACTICE_PROGRESS,
  MATCH_YEAR1,
  gbp,
} from "@/lib/foundation";
import { countEvent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

// Lazy-load the whole donut as a single unit (see components/DonutChart.tsx).
const DonutChart = dynamic(() => import("@/components/DonutChart"), { ssr: false });

export function SplitDonut({ split, size = 200 }: { split: number[]; size?: number }) {
  const data = FOUNDATION_THEMES.map((t, i) => ({
    name: t.label,
    value: split[i],
    color: t.color,
  })).filter((d) => d.value > 0);
  return (
    <div className="flex justify-center" style={{ minHeight: size }}>
      <DonutChart data={data} size={size} />
    </div>
  );
}

export function SplitLegend({ split }: { split: number[] }) {
  return (
    <ul className="space-y-2">
      {FOUNDATION_THEMES.map((t, i) =>
        split[i] > 0 ? (
          <li key={t.id} className="flex items-center justify-between text-[14px]">
            <span className="flex items-center gap-2.5">
              <span
                className="inline-block w-3 h-3 rounded-full"
                style={{ backgroundColor: t.color }}
              />
              {t.label}
            </span>
            <span className="font-semibold tabular-nums">{split[i]}%</span>
          </li>
        ) : null
      )}
    </ul>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-start justify-between gap-4 text-left py-2"
      aria-pressed={checked}
    >
      <span>
        <span className="block text-[15px] font-medium">{label}</span>
        {hint && (
          <span className="block text-[13px] text-gray-500 dark:text-gray-400 leading-snug mt-0.5">
            {hint}
          </span>
        )}
      </span>
      <span
        className={cn(
          "relative shrink-0 mt-0.5 w-11 h-6 rounded-full transition-colors",
          checked ? "bg-kc-teal dark:bg-kc-cyan" : "bg-gray-300 dark:bg-gray-700"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-5" : "translate-x-0"
          )}
        />
      </span>
    </button>
  );
}

export function Pills<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "px-3.5 py-2 rounded-full text-[14px] border transition-colors",
            o.value === value
              ? "border-kc-teal dark:border-kc-cyan bg-kc-teal/10 dark:bg-kc-cyan/10 text-kc-teal dark:text-kc-cyan font-medium"
              : "border-[#e8e4da] dark:border-kc-border bg-white dark:bg-kc-card text-gray-600 dark:text-gray-300"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div>
      <p className="text-[12px] uppercase tracking-wide text-gray-400 dark:text-gray-500">{label}</p>
      <p
        className={cn(
          "text-[22px] font-bold tabular-nums",
          accent ? "text-kc-teal dark:text-kc-cyan" : ""
        )}
      >
        {value}
      </p>
    </div>
  );
}

/**
 * The single hand-off to the real payroll giving sign-up. Opens in a new tab
 * and records a counts-only "signup_clicked" event. Kind Curve never handles
 * the sign-up itself.
 */
export function SignUpButton({
  label = "Sign up for payroll giving",
  variant = "primary",
}: {
  label?: string;
  variant?: "primary" | "secondary";
}) {
  return (
    <a
      href={SIGNUP_URL}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => countEvent("signup_clicked")}
      className={cn(
        "w-full py-4 px-6 rounded-full font-semibold text-base inline-flex items-center justify-center gap-2 transition-all",
        variant === "primary"
          ? "bg-gradient-to-r from-kc-teal to-kc-cyan text-white shadow-[0_4px_16px_rgba(38,125,145,0.3)]"
          : "border border-[#e8e4da] dark:border-kc-border bg-white dark:bg-kc-card text-gray-700 dark:text-gray-200"
      )}
    >
      {label}
      <ArrowUpRight size={18} />
    </a>
  );
}

/**
 * Live progress toward the practice's annual target. Figures come from
 * lib/foundation PRACTICE_PROGRESS, updated by hand between check-ins. Render
 * only when FEATURES.practiceProgress is on (the caller checks the flag).
 */
export function PracticeProgress() {
  const { practiceName, target, raised } = PRACTICE_PROGRESS;
  const pct = target > 0 ? Math.min(100, (raised / target) * 100) : 0;
  const withMatchYear1 = raised * (1 + MATCH_YEAR1);
  return (
    <div className="rounded-3xl border border-[#e8e4da] dark:border-kc-border bg-white dark:bg-kc-card p-6 mb-4">
      <p className="text-[12px] uppercase tracking-wide text-gray-400 dark:text-gray-500 mb-1">
        {practiceName} · year one
      </p>
      <p className="text-[26px] font-bold tabular-nums mb-0.5">
        {gbp(raised)}{" "}
        <span className="text-[15px] font-medium text-gray-400 dark:text-gray-500">
          of {gbp(target)} raised
        </span>
      </p>
      <div
        className="h-3 rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden mt-3"
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${practiceName} progress toward annual target`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-kc-teal to-kc-green transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[13px] text-gray-500 dark:text-gray-400 mt-3 leading-relaxed">
        {raised > 0 ? (
          <>
            With first-year matching, that&apos;s about{" "}
            <span className="font-semibold text-kc-teal dark:text-kc-cyan">
              {gbp(withMatchYear1)}
            </span>{" "}
            to the Foundation. {Math.round(pct)}% of the {gbp(target)} target.
          </>
        ) : (
          <>Giving is just getting started. Every monthly gift moves this along.</>
        )}
      </p>
    </div>
  );
}

export function FoundationDisclaimer() {
  return (
    <p className="text-gray-400/80 dark:text-gray-600 text-[12.5px] leading-relaxed mt-12 text-center">
      A concept demonstration by Kind Curve, not an official Foundation page.
      No account, no
      payment, no money moves. The match ratio and tax rates are stated
      assumptions; check current terms before relying on them.
    </p>
  );
}

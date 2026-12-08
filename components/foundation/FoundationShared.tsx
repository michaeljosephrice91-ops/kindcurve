"use client";

import dynamic from "next/dynamic";
import { FOUNDATION_THEMES } from "@/lib/foundation";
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

export function FoundationDisclaimer() {
  return (
    <p className="text-gray-400/80 dark:text-gray-600 text-[12.5px] leading-relaxed mt-12 text-center">
      A concept demonstration by Kind Curve. Not affiliated with or endorsed by
      St. James&apos;s Place or its Charitable Foundation. No account, no
      payment, no money moves. The match ratio and tax rates are stated
      assumptions; check current terms before relying on them.
    </p>
  );
}

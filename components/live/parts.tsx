"use client";

import { useEffect, useRef, useState } from "react";
import type { Month } from "@/lib/steadyGiving";

/** Pieces shared by the live pages. Plain HTML, no libraries. */

export const DEEP = "#0b3b45";

export function monthName(m: Month): string {
  const [y, mo] = m.split("-").map(Number);
  return new Date(y, mo - 1, 15).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

/** The server's render time first, then the browser's own clock, checked hourly. */
export function useToday(now: string): Date {
  const [today, setToday] = useState(() => new Date(now));
  useEffect(() => {
    setToday(new Date());
    const t = setInterval(() => setToday(new Date()), 60 * 60 * 1000);
    return () => clearInterval(t);
  }, []);
  return today;
}

export function useWidth<T extends HTMLElement>(initial: number) {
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

/** A slider with its label and current value, sized for a thumb. */
export function Range({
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

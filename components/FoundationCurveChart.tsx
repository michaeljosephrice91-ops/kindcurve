"use client";

/**
 * FoundationCurveChart — cumulative giving over time for the Foundation edition.
 *
 * Same blank-chart-trap rule as ImpactChart: the whole chart lives in ONE
 * client component importing recharts normally, and the page lazy-loads this
 * component as a single unit. Never split recharts sub-components into
 * separate dynamic() imports.
 */

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import type { CurvePoint } from "@/lib/foundation";

export default function FoundationCurveChart({
  data,
  showMatch,
  showCost,
  height = 240,
  giveLabel = "Your gift",
  matchLabel = "Reaching the Foundation (with match)",
  costLabel = "Cost to your take-home pay",
}: {
  data: CurvePoint[];
  showMatch: boolean;
  showCost: boolean;
  height?: number;
  /** Series labels — overridden on the practice view ("Raised by the practice"). */
  giveLabel?: string;
  matchLabel?: string;
  costLabel?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -4, bottom: 0 }}>
        <defs>
          <linearGradient id="fcMatch" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4BB78F" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#4BB78F" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="fcGive" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#267D91" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#267D91" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" strokeOpacity={0.5} />
        <XAxis
          dataKey="year"
          stroke="#9ca3af"
          tick={{ fontSize: 10, fill: "#9ca3af" }}
          tickLine={false}
        />
        <YAxis
          stroke="#9ca3af"
          tick={{ fontSize: 10, fill: "#9ca3af" }}
          tickLine={false}
          width={52}
          tickFormatter={(v: number) =>
            v >= 1000 ? `£${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : `£${v}`
          }
        />
        <Tooltip
          contentStyle={{
            borderRadius: 12,
            fontSize: 13,
            border: "1px solid #e5e7eb",
            backgroundColor: "rgba(255,255,255,0.97)",
          }}
          formatter={(value: number, name: string) => [
            `£${Math.round(value).toLocaleString("en-GB")}`,
            name,
          ]}
        />
        {showMatch && (
          <Area
            type="monotone"
            dataKey="withMatch"
            name={matchLabel}
            stroke="#4BB78F"
            strokeWidth={3}
            fill="url(#fcMatch)"
          />
        )}
        <Area
          type="monotone"
          dataKey="youGive"
          name={giveLabel}
          stroke="#267D91"
          strokeWidth={2.5}
          fill="url(#fcGive)"
        />
        {showCost && (
          <Area
            type="monotone"
            dataKey="youCost"
            name={costLabel}
            stroke="#9ca3af"
            strokeWidth={2}
            strokeDasharray="5 5"
            fill="none"
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  );
}

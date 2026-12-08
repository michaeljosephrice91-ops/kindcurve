"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { motion } from "framer-motion";
import { Equal, Receipt, Share2, Check, Copy } from "lucide-react";
import { KCLogo } from "@/components/KCLogo";
import {
  BackButton,
  TealButton,
  SecondaryButton,
  Card,
  PageShell,
} from "@/components/ui/shared";
import {
  SplitDonut,
  SplitLegend,
  Toggle,
  Pills,
  Stat,
  SignUpButton,
  FoundationDisclaimer,
} from "@/components/foundation/FoundationShared";
import {
  FOUNDATION_THEMES,
  DEFAULT_SPLIT,
  TAX_BANDS,
  STEP_UPS,
  YEARS,
  MATCH_YEAR1,
  FEATURES,
  type TaxBandId,
  type GiftInputs,
  decodeSplit,
  rebalance,
  buildCurve,
  monthlyCost,
  shareUrl,
  gbp,
  gbp2,
} from "@/lib/foundation";
import { countEvent } from "@/lib/analytics";

// Lazy-load the whole chart as one unit (see components/FoundationCurveChart.tsx).
const FoundationCurveChart = dynamic(
  () => import("@/components/FoundationCurveChart"),
  { ssr: false }
);

const TIERS = [5, 10, 20, 50];

const MECHANISM = [
  {
    icon: Equal,
    title: "Matched",
    body: "Every pound is matched: £2 for every £1 in your first year, then £1 for £1.",
  },
  {
    icon: Receipt,
    title: "Cheaper than it looks",
    body: "Through payroll, gifts come out before tax. A £10 gift costs a basic-rate taxpayer £8.",
  },
  {
    icon: Share2,
    title: "Worth passing on",
    body: "Share what your giving stands for (never the amount), and colleagues can start theirs from yours.",
  },
];

type Step = 0 | 1 | 2 | 3;

export default function FoundationPage() {
  const [step, setStep] = useState<Step>(0);
  const [forkedFrom, setForkedFrom] = useState<string>("");

  // Gift
  const [monthly, setMonthly] = useState<number>(10);
  const [custom, setCustom] = useState<string>("");
  const [viaPayroll, setViaPayroll] = useState(true);
  const [taxBand, setTaxBand] = useState<TaxBandId>("basic");
  const [matched, setMatched] = useState(true);
  const [stepUp, setStepUp] = useState<number>(0);

  // Causes
  const [split, setSplit] = useState<number[]>([...DEFAULT_SPLIT]);

  // Share
  const [name, setName] = useState("");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://kindcurve.co.uk");

  // A share link can send someone here with ?s=<split>&n=<name> to start
  // from a colleague's split (the "fork").
  useEffect(() => {
    setOrigin(window.location.origin);
    const params = new URLSearchParams(window.location.search);
    const s = decodeSplit(params.get("s"));
    if (s) {
      setSplit(s);
      setForkedFrom((params.get("from") || "").slice(0, 24));
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
    // Count a "calculator used" the first time someone reaches the curve.
    if (step === 3) countEvent("calculator_used");
  }, [step]);

  const effectiveMonthly = custom ? Math.max(0, parseFloat(custom) || 0) : monthly;
  const giftValid = effectiveMonthly >= 1;

  const inputs: GiftInputs = useMemo(
    () => ({
      monthly: effectiveMonthly,
      viaPayroll,
      taxBand,
      matched,
      stepUp,
    }),
    [effectiveMonthly, viaPayroll, taxBand, matched, stepUp]
  );

  const curve = useMemo(() => buildCurve(inputs), [inputs]);
  const year1 = curve[1];
  const yearN = curve[YEARS];
  const cost = monthlyCost(inputs);
  const link = shareUrl(origin, split, name);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      countEvent("share_created");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", link);
      countEvent("share_created");
    }
  };

  // ---------------------------------------------------------------- Step 0
  if (step === 0) {
    return (
      <PageShell>
        <div className="min-h-screen flex flex-col items-center justify-center text-center py-16">
          <motion.div
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-6"
          >
            <KCLogo size={84} />
          </motion.div>
          <p className="text-[12px] uppercase tracking-[0.14em] text-kc-teal dark:text-kc-cyan mb-3">
            Foundation edition
          </p>
          <motion.h1
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-[30px] font-normal tracking-tight mb-4 leading-tight"
          >
            Your monthly gift, matched, and kept going.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="text-gray-600 dark:text-gray-300 text-[17px] leading-relaxed max-w-[430px] mb-10"
          >
            See what a steady monthly gift to the
            Foundation adds up to, what it really costs you, and
            what you&apos;d like it to stand for.
          </motion.p>

          {forkedFrom && (
            <p className="text-[14px] text-kc-teal dark:text-kc-cyan mb-6">
              Starting from {forkedFrom}&apos;s split. You can change it.
            </p>
          )}

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="w-full max-w-[430px] text-left space-y-4 mb-10"
          >
            {MECHANISM.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-3">
                <Icon size={18} className="text-kc-teal dark:text-kc-cyan shrink-0 mt-[3px]" />
                <div>
                  <p className="text-[15px] font-medium leading-snug">{title}</p>
                  <p className="text-[14px] leading-relaxed text-gray-500 dark:text-gray-400">
                    {body}
                  </p>
                </div>
              </div>
            ))}
          </motion.div>

          <div className="w-full">
            <TealButton onClick={() => setStep(1)}>Build my curve</TealButton>
            <p className="text-gray-400 dark:text-gray-500 text-[13px] mt-3">
              Takes about a minute.
            </p>
            <Link
              href="/foundation/practice"
              className="inline-block mt-4 text-[13px] text-kc-teal dark:text-kc-cyan underline underline-offset-2"
            >
              Or see what a whole practice could raise
            </Link>
            {FEATURES.foundationOverview && (
              <Link
                href="/foundation/overview"
                className="block mt-2 text-[13px] text-kc-teal dark:text-kc-cyan underline underline-offset-2"
              >
                Foundation-wide view
              </Link>
            )}
          </div>

          <FoundationDisclaimer />
        </div>
      </PageShell>
    );
  }

  // ---------------------------------------------------------------- Step 1
  if (step === 1) {
    return (
      <PageShell>
        <BackButton onClick={() => setStep(0)} />
        <StepDots step={1} />
        <h1 className="text-[28px] font-bold mt-4 mb-2">Your monthly gift</h1>
        <p className="text-gray-500 dark:text-gray-400 text-[15px] mb-6 leading-relaxed">
          Pick an amount. You can change it later.
        </p>

        <div className="grid grid-cols-4 gap-2.5 mb-3">
          {TIERS.map((t) => (
            <button
              key={t}
              onClick={() => {
                setMonthly(t);
                setCustom("");
              }}
              className={`py-4 rounded-2xl text-[20px] font-bold transition-all ${
                !custom && monthly === t
                  ? "bg-[#FEFDF8] dark:bg-kc-border border-2 border-kc-teal dark:border-kc-cyan text-kc-teal dark:text-kc-cyan"
                  : "bg-white dark:bg-kc-card border border-[#e8e4da] dark:border-kc-border"
              }`}
            >
              £{t}
            </button>
          ))}
        </div>
        <Card className={`!p-4 mb-6 ${custom ? "!border-2 !border-kc-teal dark:!border-kc-cyan" : ""}`}>
          <label className="text-sm text-gray-500 dark:text-gray-400 mb-1.5 block">
            Or another amount
          </label>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-gray-400">£</span>
            <input
              type="number"
              min="1"
              step="1"
              inputMode="decimal"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="e.g. 25"
              className="flex-1 min-w-0 w-full text-xl font-bold bg-transparent border-none outline-none placeholder:text-gray-300 dark:placeholder:text-gray-600"
            />
            <span className="text-sm text-gray-400 shrink-0">/month</span>
          </div>
        </Card>

        <Card className="mb-4 !p-5 space-y-2">
          <Toggle
            checked={viaPayroll}
            onChange={setViaPayroll}
            label="Through payroll"
            hint="Taken from gross pay before income tax, so it costs you less than it gives."
          />
          {viaPayroll && (
            <div className="pb-1">
              <Pills
                options={TAX_BANDS.map((b) => ({ value: b.id as TaxBandId, label: b.label }))}
                value={taxBand}
                onChange={setTaxBand}
              />
              <p className="text-[12.5px] text-gray-400 mt-2">
                England, Wales and NI rates. Scottish rates differ.
              </p>
            </div>
          )}
          <div className="border-t border-[#e8e4da] dark:border-kc-border pt-2">
            <Toggle
              checked={matched}
              onChange={setMatched}
              label="Matched"
              hint="£2 for every £1 in your first year, then £1 for £1."
            />
          </div>
          <div className="border-t border-[#e8e4da] dark:border-kc-border pt-3">
            <p className="text-[15px] font-medium mb-2">Grow it each year?</p>
            <Pills
              options={STEP_UPS.map((s) => ({ value: s.value, label: s.label }))}
              value={stepUp}
              onChange={setStepUp}
            />
          </div>
        </Card>

        {giftValid && (
          <p className="text-center text-[14px] text-gray-500 dark:text-gray-400 mb-5">
            {gbp2(effectiveMonthly)} a month
            {viaPayroll && <> costs you {gbp2(cost)}</>}
            {matched && (
              <> and sends {gbp2(effectiveMonthly * (1 + MATCH_YEAR1))} to the Foundation in your first year</>
            )}.
          </p>
        )}

        <TealButton onClick={() => setStep(2)} disabled={!giftValid}>
          Next
        </TealButton>
      </PageShell>
    );
  }

  // ---------------------------------------------------------------- Step 2
  if (step === 2) {
    return (
      <PageShell>
        <BackButton onClick={() => setStep(1)} />
        <StepDots step={2} />
        <h1 className="text-[28px] font-bold mt-4 mb-2">What should it stand for?</h1>
        <p className="text-gray-500 dark:text-gray-400 text-[15px] mb-5 leading-relaxed">
          Split 100% across the Foundation&apos;s themes. This is what you share.
        </p>

        <Card className="mb-4">
          <SplitDonut split={split} size={190} />
          <div className="space-y-4 mt-4">
            {FOUNDATION_THEMES.map((t, i) => (
              <div key={t.id}>
                <div className="flex items-center justify-between text-[14px] mb-1.5">
                  <span className="flex items-center gap-2">
                    <span
                      className="inline-block w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: t.color }}
                    />
                    {t.label}
                  </span>
                  <span className="font-semibold tabular-nums">{split[i]}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={split[i]}
                  onChange={(e) => setSplit(rebalance(split, i, Number(e.target.value)))}
                  className="w-full"
                  style={{ accentColor: t.color }}
                  aria-label={t.label}
                />
              </div>
            ))}
          </div>
        </Card>

        <p className="text-[13px] text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
          The Foundation pools gifts, and its grant committees decide where the
          money goes. Your split doesn&apos;t direct your gift. It says what
          you&apos;d like your giving to stand for.
        </p>

        <TealButton onClick={() => setStep(3)}>See my curve</TealButton>
        <SecondaryButton onClick={() => setSplit([...DEFAULT_SPLIT])}>
          Reset to an even split
        </SecondaryButton>
      </PageShell>
    );
  }

  // ---------------------------------------------------------------- Step 3
  return (
    <PageShell>
      <BackButton onClick={() => setStep(2)} />
      <StepDots step={3} />
      <h1 className="text-[28px] font-bold mt-4 mb-2">Your curve</h1>
      <p className="text-gray-500 dark:text-gray-400 text-[15px] mb-5 leading-relaxed">
        {gbp2(effectiveMonthly)} a month
        {stepUp > 0 && <>, growing {Math.round(stepUp * 100)}% a year</>}, over {YEARS} years.
      </p>

      <Card className="mb-4 !px-3">
        <FoundationCurveChart data={curve} showMatch={matched} showCost={viaPayroll} />
      </Card>

      <Card className="mb-4">
        <p className="text-[13px] font-medium text-gray-500 dark:text-gray-400 mb-3">First year</p>
        <div className="grid grid-cols-3 gap-3 mb-5">
          <Stat label="Costs you" value={gbp(year1.youCost)} />
          <Stat label="You give" value={gbp(year1.youGive)} />
          <Stat label={matched ? "With match" : "Reaches"} value={gbp(year1.withMatch)} accent />
        </div>
        <p className="text-[13px] font-medium text-gray-500 dark:text-gray-400 mb-3">After {YEARS} years</p>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Costs you" value={gbp(yearN.youCost)} />
          <Stat label="You give" value={gbp(yearN.youGive)} />
          <Stat label={matched ? "With match" : "Reaches"} value={gbp(yearN.withMatch)} accent />
        </div>
        {viaPayroll && matched && year1.youCost > 0 && (
          <p className="text-[14px] mt-5 leading-relaxed">
            In your first year, every £1 out of your take-home pay puts{" "}
            <span className="font-semibold text-kc-teal dark:text-kc-cyan">
              {gbp2(year1.withMatch / year1.youCost)}
            </span>{" "}
            into the Foundation.
          </p>
        )}
      </Card>

      <Card className="mb-4">
        <p className="text-[13px] font-medium text-gray-500 dark:text-gray-400 mb-3">
          What your giving stands for
        </p>
        <SplitDonut split={split} size={170} />
        <div className="mt-3">
          <SplitLegend split={split} />
        </div>
      </Card>

      <div className="mb-4">
        <SignUpButton />
        <p className="text-center text-[12.5px] text-gray-400 dark:text-gray-500 mt-2.5 leading-relaxed">
          Opens the payroll giving sign-up. Kind Curve doesn&apos;t take any
          payment or details.
        </p>
      </div>

      <Card className="mb-4">
        <p className="text-[15px] font-medium mb-1">Share your curve</p>
        <p className="text-[13px] text-gray-500 dark:text-gray-400 mb-4 leading-relaxed">
          The link carries your split and, if you add it, your first name.
          Never the amount. Anyone who opens it can start theirs from yours.
        </p>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="First name (optional)"
          maxLength={24}
          className="w-full mb-3 px-4 py-3 rounded-2xl border border-[#e8e4da] dark:border-kc-border bg-white dark:bg-kc-card text-[15px] outline-none focus:border-kc-teal dark:focus:border-kc-cyan"
        />
        <TealButton onClick={copyLink}>
          <span className="inline-flex items-center gap-2">
            {copied ? <Check size={18} /> : <Copy size={18} />}
            {copied ? "Link copied" : "Copy share link"}
          </span>
        </TealButton>
        <p className="text-[12px] text-gray-400 mt-3 break-all">{link}</p>
      </Card>

      <Link
        href="/foundation/practice"
        className="block text-center text-[14px] text-kc-teal dark:text-kc-cyan underline underline-offset-2 mt-6"
      >
        See what a whole practice could raise
      </Link>

      <FoundationDisclaimer />
    </PageShell>
  );
}

function StepDots({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex gap-1.5" aria-label={`Step ${step} of 3`}>
      {[1, 2, 3].map((s) => (
        <span
          key={s}
          className={`h-1.5 flex-1 rounded-full ${
            s <= step ? "bg-kc-teal dark:bg-kc-cyan" : "bg-gray-200 dark:bg-gray-800"
          }`}
        />
      ))}
    </div>
  );
}

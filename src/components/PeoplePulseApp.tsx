"use client";

import React, { useState } from "react";
import {
  UserPlus,
  Award,
  BarChart3,
  ShieldCheck,
} from "lucide-react";
import { INITIAL_PC_POLICIES } from "@/lib/pcKnowledge";
import type { PolicyDoc } from "@/types/people";
import { OnboardingHubView } from "./OnboardingHubView";
import { PerformanceCopilotView } from "./PerformanceCopilotView";
import { HeadcountAnalyticsView } from "./HeadcountAnalyticsView";

type TabId = "onboarding" | "performance" | "headcount";

export function PeoplePulseApp() {
  const [activeTab, setActiveTab] = useState<TabId>("onboarding");
  const [policies, setPolicies] = useState<PolicyDoc[]>(INITIAL_PC_POLICIES);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-[1440px] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 px-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-center shadow-2xs">
              <img
                src="/hoerbiger-logo.png"
                alt="HOERBIGER Logo"
                className="h-7 w-auto object-contain"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-900">
                  PeoplePulse AI — Global P&amp;C Innovation Hub
                </h1>
                <span className="rounded bg-sky-50 border border-sky-200 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-sky-800">
                  Onboarding RAG · Performance · Workforce Analytics
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Illustrative AI People Solutions Prototype for Global Compression People &amp; Culture (HOERBIGER Vienna).
              </p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
            <TabBtn
              active={activeTab === "onboarding"}
              onClick={() => setActiveTab("onboarding")}
              icon={<UserPlus className="h-3.5 w-3.5 text-sky-600" />}
              label="1. Global Onboarding & RAG"
            />
            <TabBtn
              active={activeTab === "performance"}
              onClick={() => setActiveTab("performance")}
              icon={<Award className="h-3.5 w-3.5 text-indigo-600" />}
              label="2. Performance & Bias Check"
            />
            <TabBtn
              active={activeTab === "headcount"}
              onClick={() => setActiveTab("headcount")}
              icon={<BarChart3 className="h-3.5 w-3.5 text-emerald-600" />}
              label="3. Headcount & P&C Reports"
            />
          </nav>
        </div>
      </header>

      <div className="mx-auto w-full max-w-[1440px] px-4 pt-3">
        <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-sky-950">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-sky-700 shrink-0" />
            <span>
              <strong>Responsible HR AI &amp; Illustrative Demo Notice:</strong> All policies and workforce metrics are synthetic samples. AI acts strictly as a human-assisted copilot with automatic GDPR PII masking—never making automated employment decisions.
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-[1440px] px-4 py-4 flex-1">
        <div className={activeTab === "onboarding" ? "block" : "hidden"}>
          <OnboardingHubView
            policies={policies}
            onAddPolicy={(doc) => setPolicies((prev) => [doc, ...prev])}
          />
        </div>
        <div className={activeTab === "performance" ? "block" : "hidden"}>
          <PerformanceCopilotView />
        </div>
        <div className={activeTab === "headcount" ? "block" : "hidden"}>
          <HeadcountAnalyticsView />
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-6">
        <div className="mx-auto max-w-[1440px] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <span>
            PeoplePulse AI — Illustrative Global People &amp; Culture AI Prototype (Next.js + Gemini + RAG)
          </span>
          <span className="font-mono">Ali Ayadi, MSc · Vienna</span>
        </div>
      </footer>
    </div>
  );
}

function TabBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
        active
          ? "bg-slate-900 text-white shadow-xs"
          : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

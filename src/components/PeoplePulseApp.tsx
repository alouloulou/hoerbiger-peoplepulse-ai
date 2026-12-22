"use client";

import React, { useState } from "react";
import {
  UserPlus,
  ClipboardCheck,
  BarChart3,
  ShieldCheck,
  X,
  ChevronDown,
  ChevronUp,
  Sparkles,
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
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [learnMoreOpen, setLearnMoreOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#1F2937] flex flex-col">
      {/* Persistent Top Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E5E7EB]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand */}
          <div className="flex items-center gap-3.5 min-w-0">
            <img
              src="/hoerbiger-logo.png"
              alt="HOERBIGER"
              className="h-7 w-auto object-contain shrink-0"
            />
            <div className="h-6 w-px bg-[#E5E7EB] shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-semibold tracking-tight text-[#172B4D] truncate">
                  PeoplePulse AI
                </span>
              </div>
              <p className="text-[11px] text-[#6B7280] truncate hidden sm:block">
                Global P&amp;C Innovation Hub
              </p>
            </div>
          </div>

          {/* Right: Status & Avatar */}
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="hidden md:inline-flex items-center rounded-full border border-[#E5E7EB] bg-[#F7F8FA] px-2.5 py-1 text-[11px] font-medium text-[#6B7280]">
              Illustrative MVP
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5F0] border border-[#C6E6D7] px-2.5 py-1 text-[11px] font-medium text-[#27845B]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#27845B]" />
              <Sparkles className="h-3 w-3" />
              <span className="hidden sm:inline">Gemini AI Ready</span>
            </span>
            <div
              title="Ali Ayadi — P&C AI Prototype"
              className="h-8 w-8 rounded-full bg-[#172B4D] text-white text-xs font-semibold flex items-center justify-center select-none"
            >
              AA
            </div>
          </div>
        </div>

        {/* Main Horizontal Navigation Tabs */}
        <div className="border-t border-[#E5E7EB] bg-white">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto py-2">
            <NavTab
              active={activeTab === "onboarding"}
              onClick={() => setActiveTab("onboarding")}
              icon={<UserPlus className="h-4 w-4" />}
              label="Onboarding & Policy RAG"
            />
            <NavTab
              active={activeTab === "performance"}
              onClick={() => setActiveTab("performance")}
              icon={<ClipboardCheck className="h-4 w-4" />}
              label="Performance & Bias Check"
            />
            <NavTab
              active={activeTab === "headcount"}
              onClick={() => setActiveTab("headcount")}
              icon={<BarChart3 className="h-4 w-4" />}
              label="Workforce & Reports"
            />
          </div>
        </div>
      </header>

      {/* Slim Responsible AI Banner */}
      {!bannerDismissed && (
        <div className="bg-[#EEF2FF]/75 border-b border-[#DDE4FA]">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-2.5">
            <div className="flex items-start sm:items-center justify-between gap-3 text-[12px] text-[#172B4D]">
              <div className="flex items-start sm:items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#3159B7] shrink-0 mt-0.5 sm:mt-0" />
                <p className="leading-snug">
                  <strong className="font-semibold">Responsible AI:</strong> This illustrative
                  application uses synthetic employee data and fictional P&amp;C policies. Personal
                  identifiers are masked before external AI processing. AI outputs require human
                  review and do not make automated employment decisions.{" "}
                  <button
                    type="button"
                    onClick={() => setLearnMoreOpen((v) => !v)}
                    className="inline-flex items-center gap-0.5 font-semibold text-[#3159B7] hover:underline cursor-pointer ml-1"
                  >
                    Learn more
                    {learnMoreOpen ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                </p>
              </div>
              <button
                type="button"
                aria-label="Dismiss banner"
                onClick={() => setBannerDismissed(true)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-white/70 hover:text-[#1F2937] cursor-pointer shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {learnMoreOpen && (
              <div className="mt-2 pt-2 border-t border-[#DDE4FA] grid grid-cols-1 md:grid-cols-3 gap-3 text-[11.5px] text-[#4B5563]">
                <div>
                  <strong className="text-[#172B4D]">Illustrative Privacy Safeguard:</strong> Emails,
                  phone numbers, and IBANs are masked with regex prior to external API calls. This
                  is a prototype safeguard, not a full enterprise GDPR compliance suite.
                </div>
                <div>
                  <strong className="text-[#172B4D]">Human-in-the-Loop Governance:</strong> Review
                  drafts, language checks, and onboarding plans are strictly decision-support aids
                  requiring manager or P&amp;C approval.
                </div>
                <div>
                  <strong className="text-[#172B4D]">Deterministic Workforce Math:</strong> All KPI
                  totals, attrition rates, and chart figures are calculated deterministically from
                  the loaded dataset—never invented by the LLM.
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content Workspace (Preserves Form State Across Tabs) */}
      <main className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 py-6 flex-1">
        <div className={activeTab === "onboarding" ? "block" : "hidden"}>
          <OnboardingHubView
            policies={policies}
            onAddPolicy={(doc) => setPolicies((prev) => [doc, ...prev])}
            onDeletePolicy={(id) => setPolicies((prev) => prev.filter((p) => p.id !== id))}
          />
        </div>
        <div className={activeTab === "performance" ? "block" : "hidden"}>
          <PerformanceCopilotView />
        </div>
        <div className={activeTab === "headcount" ? "block" : "hidden"}>
          <HeadcountAnalyticsView />
        </div>
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white mt-8">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6B7280]">
          <span>
            PeoplePulse AI — Illustrative Global P&amp;C Innovation Hub · Next.js + Gemini + TF-IDF RAG
          </span>
          <span className="font-medium text-[#172B4D]">Ali Ayadi, MSc · Vienna</span>
        </div>
      </footer>
    </div>
  );
}

function NavTab({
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
      className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
        active
          ? "bg-[#EEF2FF] text-[#3159B7] font-semibold"
          : "text-[#6B7280] hover:text-[#1F2937] hover:bg-[#F7F8FA]"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

"use client";

import React, { useState } from "react";
import {
  UserPlus,
  Sparkles,
  Loader2,
  Send,
  BookOpen,
  Upload,
  CheckCircle2,
  Mail,
} from "lucide-react";
import type {
  OnboardingPlanOutput,
  PolicyDoc,
  RetrievedPolicyChunk,
} from "@/types/people";
import { chunkPolicyText } from "@/lib/pcKnowledge";

interface OnboardingHubViewProps {
  policies: PolicyDoc[];
  onAddPolicy: (doc: PolicyDoc) => void;
}

const ROLES = [
  "Compression Project Engineer",
  "People & Culture Partner",
  "Manufacturing Operations Lead",
  "Field Service Specialist",
  "Digital & AI Solutions Specialist",
];

const COUNTRIES = [
  "Austria (Vienna)",
  "Germany (Munich / Schongau)",
  "USA (Houston)",
  "Poland (Niepołomice)",
  "China (Shanghai)",
];

export function OnboardingHubView({
  policies,
  onAddPolicy,
}: OnboardingHubViewProps) {
  const [hireName, setHireName] = useState("Elena Novak");
  const [role, setRole] = useState(ROLES[0]);
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [isPlanning, setIsPlanning] = useState(false);
  const [plan, setPlan] = useState<OnboardingPlanOutput | null>(null);

  // Policy RAG Chatbot
  const [question, setQuestion] = useState(
    "How does hybrid work operate in Vienna, and what is required for a short EU workation?"
  );
  const [isAsking, setIsAsking] = useState(false);
  const [qa, setQa] = useState<{
    answer: string;
    actionItems: string[];
    citations: { docId: string; docTitle: string; reason: string }[];
    retrievedChunks: RetrievedPolicyChunk[];
    piiRedactions: number;
    modelUsed: string;
    latencyMs: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGeneratePlan(e: React.FormEvent) {
    e.preventDefault();
    if (isPlanning) return;
    setIsPlanning(true);
    setError(null);
    try {
      const resp = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "plan",
          hireName,
          role,
          country,
          docs: policies,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Onboarding plan failed");
      setPlan(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Onboarding plan failed");
    } finally {
      setIsPlanning(false);
    }
  }

  async function handleAskPolicy(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || isAsking) return;
    setIsAsking(true);
    setError(null);
    try {
      const resp = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "qa", question, docs: policies }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Policy Q&A failed");
      setQa(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Policy Q&A failed");
    } finally {
      setIsAsking(false);
    }
  }

  function handleUploadPolicy(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "").trim();
      if (!content) return;
      onAddPolicy({
        id: `PC-${String(policies.length + 1).padStart(2, "0")}`,
        title: file.name.replace(/\.[^.]+$/, ""),
        topic: "Onboarding",
        content,
        chunkCount: Math.max(1, chunkPolicyText(content).length),
        isIllustrative: false,
      });
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
          <strong>Error:</strong> {error}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left 7 Cols: 30-60-90 Day Global Onboarding Plan Generator */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-sky-600" />
              Global 30-60-90 Day Onboarding Copilot
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Generate a localized onboarding roadmap, country checklist, and welcome email grounded in P&amp;C policy documents.
            </p>
          </div>

          <form onSubmit={handleGeneratePlan} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <input
              type="text"
              value={hireName}
              onChange={(e) => setHireName(e.target.value)}
              placeholder="New hire name"
              className="rounded-lg border border-slate-300 px-3 py-2"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2"
            >
              {COUNTRIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={isPlanning}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {isPlanning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-400" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                )}
                Generate Localized Onboarding Plan
              </button>
            </div>
          </form>

          {plan && (
            <div className="space-y-3 pt-2 border-t border-slate-100 text-xs">
              <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-3 space-y-1">
                <div className="font-bold text-sky-950 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-sky-700" />
                    Welcome Email Draft — {plan.welcomeEmailSubject}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {plan.modelUsed} · {plan.latencyMs}ms
                  </span>
                </div>
                <p className="text-[11px] text-slate-700 leading-relaxed whitespace-pre-line">
                  {plan.welcomeEmailBody}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <PhaseCard title="Days 1–30: Foundation" items={plan.day1to30} />
                <PhaseCard title="Days 31–60: Contribution" items={plan.day31to60} />
                <PhaseCard title="Days 61–90: Ownership" items={plan.day61to90} />
              </div>

              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-1">
                <div className="text-[11px] font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  Country-Specific Checklist ({plan.country})
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                  {plan.countrySpecificChecklist.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Right 5 Cols: P&C Policy RAG Chatbot + Upload */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-sky-600" />
                P&amp;C Policy RAG Assistant ({policies.length} Docs)
              </h3>
              <p className="text-[11px] text-slate-500">
                Answers onboarding, hybrid work &amp; learning questions with source citations and GDPR PII masking.
              </p>
            </div>
            <label className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 cursor-pointer">
              <Upload className="h-3 w-3" />
              Upload Policy (.txt/.md)
              <input type="file" accept=".txt,.md" onChange={handleUploadPolicy} className="hidden" />
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              "How does hybrid work operate in Vienna, and what is required for a short EU workation?",
              "When do Day 60 and Day 90 onboarding check-ins happen?",
              "What is the approval rule for external training above EUR 1,500?",
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => setQuestion(q)}
                className="rounded-full border border-slate-200 bg-slate-50 hover:border-sky-400 px-2.5 py-1 text-[10px] text-slate-700 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleAskPolicy} className="space-y-2">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={isAsking || !question.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-700 px-3 py-2 text-xs font-semibold text-white hover:bg-sky-800 disabled:opacity-50 cursor-pointer"
            >
              {isAsking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Ask P&amp;C RAG Assistant
            </button>
          </form>

          {qa && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                <span>{qa.modelUsed} · {qa.latencyMs}ms</span>
                {qa.piiRedactions > 0 && (
                  <span className="text-amber-700 font-semibold">GDPR: {qa.piiRedactions} PII masked</span>
                )}
              </div>
              <p className="text-slate-800 leading-relaxed">{qa.answer}</p>
              {qa.actionItems.length > 0 && (
                <ul className="list-disc pl-4 text-[11px] text-slate-700 space-y-0.5">
                  {qa.actionItems.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              )}
              <div className="pt-2 border-t border-slate-200 space-y-1">
                {qa.citations.map((c, i) => (
                  <div key={i} className="rounded bg-white border border-slate-200 px-2 py-1 text-[10px]">
                    <span className="font-mono font-bold text-sky-700">{c.docId}</span> ·{" "}
                    <strong>{c.docTitle}</strong> — {c.reason}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PhaseCard({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1">
      <div className="text-[11px] font-bold text-slate-900">{title}</div>
      <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-700">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </div>
  );
}

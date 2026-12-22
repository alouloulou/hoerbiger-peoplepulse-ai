"use client";

import React, { useState } from "react";
import {
  Award,
  Sparkles,
  Loader2,
  ShieldAlert,
  Target,
  MessageCircle,
  Download,
} from "lucide-react";
import type { PerformanceReviewOutput } from "@/types/people";

const NOTE_PRESETS = [
  {
    label: "Compression Engineer (Strong Delivery + Bias Test)",
    role: "Compression Project Engineer",
    notes:
      "Anna fixed 3 urgent compressor valve delivery delays in Q2 and built a Python spreadsheet macro that saved the Vienna team 5 hours every week. Great teamwork with Poland plant. Sometimes she is too quiet in big executive calls and seems a bit shy, needs more confidence in English presentations.",
  },
  {
    label: "Field Service Lead (High Customer Impact)",
    role: "Field Service Specialist",
    notes:
      "Markus handled 14 customer site visits across Germany and Austria with zero safety incidents and mentored two junior technicians. Always busy, sometimes forgets to log expense reports on time and pushes back too emotionally when schedules change last minute.",
  },
  {
    label: "Global P&C Coordinator (Cross-Site Rollout)",
    role: "People & Culture Coordinator",
    notes:
      "Lukas coordinated the new hybrid onboarding survey across 5 countries with 84% response rate. Very reliable and fair with colleagues. Should take more ownership of quarterly headcount slide decks without waiting for instructions.",
  },
];

export function PerformanceCopilotView() {
  const [employeeRole, setEmployeeRole] = useState(NOTE_PRESETS[0].role);
  const [managerNotes, setManagerNotes] = useState(NOTE_PRESETS[0].notes);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PerformanceReviewOutput | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!managerNotes.trim() || isLoading) return;
    setIsLoading(true);
    setError(null);
    try {
      const resp = await fetch("/api/performance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeRole, managerNotes }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Performance copilot failed");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Performance copilot failed");
    } finally {
      setIsLoading(false);
    }
  }

  function handleExportMarkdown() {
    if (!result) return;
    const md = [
      `# Performance Review Draft — ${employeeRole}`,
      `\n## Executive Summary\n${result.executiveSummary}`,
      `\n## HOERBIGER Core Values Alignment`,
      ...result.valueAlignment.map((v) => `- **${v.value} (${v.rating}):** ${v.evidence}`),
      `\n## SMART Development Goals`,
      ...result.smartGoals.map((g, i) => `${i + 1}. **${g.goal}** — Metric: ${g.metric} (${g.timeline})`),
      `\n## 1-on-1 Coaching Questions`,
      ...result.coachingQuestions.map((q) => `- ${q}`),
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hoerbiger_performance_review_draft.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Award className="h-4 w-4 text-indigo-600" />
            Performance Review, Bias Check &amp; SMART Goals Copilot
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Converts rough manager notes into an objective, bias-checked review aligned with HOERBIGER&apos;s four core values (*Pioneering Spirit, Courage, Fairness, Closeness*).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {NOTE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setEmployeeRole(p.role);
                setManagerNotes(p.notes);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 hover:border-indigo-400 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleGenerate} className="space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={employeeRole}
              onChange={(e) => setEmployeeRole(e.target.value)}
              placeholder="Employee role"
              className="sm:w-72 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={isLoading || !managerNotes.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
              Draft Fair Review &amp; Run Bias Check
            </button>
          </div>
          <textarea
            value={managerNotes}
            onChange={(e) => setManagerNotes(e.target.value)}
            rows={3}
            placeholder="Paste rough manager bullet notes here (GDPR PII like emails/phones are auto-redacted)..."
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
          />
        </form>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
            <strong>Error:</strong> {error}
          </div>
        )}
      </div>

      {result && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left 7 Cols: Executive Summary + 4 Core Values */}
          <div className="xl:col-span-7 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-900">
                  Structured Review Draft (Human Review Required)
                </h3>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-slate-500">
                    {result.modelUsed} · {result.latencyMs}ms
                  </span>
                  <button
                    type="button"
                    onClick={handleExportMarkdown}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <Download className="h-3 w-3" /> Export .md
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                {result.executiveSummary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {result.valueAlignment.map((v, i) => (
                  <div key={i} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{v.value}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          v.rating === "Exceeding"
                            ? "bg-emerald-100 text-emerald-900"
                            : v.rating === "Strong"
                            ? "bg-sky-100 text-sky-900"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {v.rating}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug">{v.evidence}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* SMART Goals */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Target className="h-4 w-4 text-indigo-600" />
                Recommended SMART Development Goals
              </h3>
              {result.smartGoals.map((g, i) => (
                <div key={i} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs">
                  <div className="font-bold text-slate-900">{i + 1}. {g.goal}</div>
                  <div className="text-[11px] text-slate-600 mt-1">
                    <strong>KPI:</strong> {g.metric} · <strong>Target:</strong> {g.timeline}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right 5 Cols: Bias & Fairness Guardrail + Coaching Questions */}
          <div className="xl:col-span-5 space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-5 shadow-xs space-y-2.5">
              <h3 className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-amber-600" />
                Bias &amp; Fairness Guardrail ({result.biasCheckFlags.length} Flagged)
              </h3>
              {result.biasCheckFlags.length === 0 ? (
                <p className="text-xs text-emerald-800">
                  No subjective or bias-prone wording detected in the manager notes.
                </p>
              ) : (
                result.biasCheckFlags.map((b, i) => (
                  <div key={i} className="rounded-lg border border-amber-200 bg-white p-3 text-xs space-y-1">
                    <div className="text-[11px] text-rose-700 font-semibold">
                      Flagged: &quot;{b.originalPhrase}&quot;
                    </div>
                    <div className="text-[11px] text-slate-600">{b.risk}</div>
                    <div className="text-[11px] text-emerald-800 font-medium">
                      Objective Rewrite: &quot;{b.objectiveRewrite}&quot;
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <MessageCircle className="h-4 w-4 text-sky-600" />
                Suggested 1-on-1 Dialogue Questions
              </h3>
              <ul className="list-disc pl-4 space-y-1.5 text-xs text-slate-700">
                {result.coachingQuestions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

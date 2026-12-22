"use client";

import React, { useState } from "react";
import {
  ClipboardCheck,
  Sparkles,
  Loader2,
  ShieldAlert,
  Target,
  MessageCircle,
  Download,
  Copy,
  Check,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
} from "lucide-react";
import type { PerformanceReviewOutput } from "@/types/people";

const NOTE_PRESETS = [
  {
    id: "eng",
    label: "Compression Engineer",
    role: "Compression Project Engineer",
    notes:
      "Anna resolved 3 urgent compressor valve delivery delays in Q2 and built a Python spreadsheet macro that saved the Vienna team 5 hours per week. Great teamwork with the Poland plant. Sometimes she is too quiet and shy in executive calls and needs more confidence presenting in English.",
  },
  {
    id: "field",
    label: "Field Service Lead",
    role: "Field Service Specialist",
    notes:
      "Markus completed 14 customer site visits across Germany and Austria with zero safety incidents and mentored two junior technicians. Always busy, occasionally submits expense reports late, and pushes back too emotionally when schedules change last minute.",
  },
  {
    id: "pc",
    label: "Global P&C Coordinator",
    role: "People & Culture Coordinator",
    notes:
      "Lukas coordinated the global hybrid onboarding survey across 5 countries achieving an 84% response rate. Very reliable and fair with colleagues. Should take more proactive ownership of quarterly headcount slide decks instead of waiting for instructions.",
  },
];

const VALUE_DESCRIPTIONS: Record<string, string> = {
  "Pioneering Spirit": "Drives practical innovation and continuous improvement.",
  Courage: "Speaks up constructively and takes ownership of tough challenges.",
  Fairness: "Acts transparently, respectfully, and objectively with others.",
  Closeness: "Collaborates closely with colleagues and customers across borders.",
};

export function PerformanceCopilotView() {
  const [selectedPreset, setSelectedPreset] = useState(NOTE_PRESETS[0].id);
  const [employeeRole, setEmployeeRole] = useState(NOTE_PRESETS[0].role);
  const [managerNotes, setManagerNotes] = useState(NOTE_PRESETS[0].notes);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PerformanceReviewOutput | null>(null);
  const [editableSummary, setEditableSummary] = useState("");
  const [flagStatus, setFlagStatus] = useState<Record<number, "pending" | "accepted" | "rejected">>({});
  const [editableRewrites, setEditableRewrites] = useState<Record<number, string>>({});
  const [questionsOpen, setQuestionsOpen] = useState(true);
  const [copied, setCopied] = useState(false);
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
      const typed = data as PerformanceReviewOutput;
      setResult(typed);
      setEditableSummary(typed.executiveSummary);
      const initStatus: Record<number, "pending" | "accepted" | "rejected"> = {};
      const initRewrites: Record<number, string> = {};
      typed.biasCheckFlags.forEach((f, idx) => {
        initStatus[idx] = "pending";
        initRewrites[idx] = f.objectiveRewrite;
      });
      setFlagStatus(initStatus);
      setEditableRewrites(initRewrites);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Performance copilot failed");
    } finally {
      setIsLoading(false);
    }
  }

  function handleAcceptRewrite(idx: number) {
    const rewrite = (editableRewrites[idx] || "").trim();
    if (rewrite && !editableSummary.includes(rewrite)) {
      setEditableSummary((prev) => `${prev.trim()} ${rewrite}`);
    }
    setFlagStatus((prev) => ({ ...prev, [idx]: "accepted" }));
  }

  function handleRejectRewrite(idx: number) {
    const rewrite = (editableRewrites[idx] || "").trim();
    if (rewrite) {
      setEditableSummary((prev) =>
        prev.replace(` ${rewrite}`, "").replace(rewrite, "").trim()
      );
    }
    setFlagStatus((prev) => ({ ...prev, [idx]: "rejected" }));
  }

  function buildMarkdown(): string {
    if (!result) return "";
    return [
      `# Performance Review Draft — ${employeeRole}`,
      `> Note: Human-assisted AI draft requiring manager review and approval.`,
      `\n## Executive Summary\n${editableSummary}`,
      `\n## HOERBIGER Core Values Alignment`,
      ...result.valueAlignment.map((v) => `- **${v.value} (${v.rating}):** ${v.evidence}`),
      `\n## SMART Development Goals`,
      ...result.smartGoals.map(
        (g, i) => `${i + 1}. **${g.goal}** — Metric: ${g.metric} (Target: ${g.timeline})`
      ),
      `\n## Suggested 1-on-1 Questions`,
      ...result.coachingQuestions.map((q) => `- ${q}`),
    ].join("\n");
  }

  function handleCopy() {
    navigator.clipboard?.writeText(buildMarkdown());
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleExportMarkdown() {
    const blob = new Blob([buildMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "peoplepulse_performance_review_draft.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Page Heading */}
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-[26px] font-semibold tracking-tight text-[#172B4D]">
            Performance Review Copilot
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] border border-[#D4DEFA] px-2.5 py-0.5 text-[11px] font-semibold text-[#3159B7]">
            <Sparkles className="h-3 w-3" /> Fairness-Assisted
          </span>
        </div>
        <p className="text-[13.5px] text-[#6B7280] mt-0.5">
          Turn manager feedback into constructive, fair and actionable performance reviews.
        </p>
      </div>

      {/* 2-Column Editor Workspace (45% / 55%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (5/12 ≈ 42%): Manager Feedback Input */}
        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#172B4D] flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#3159B7]" />
              Manager Feedback
            </h2>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              Select a synthetic example or enter your own rough performance notes.
            </p>
          </div>

          {/* 3 Selectable Preset Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {NOTE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPreset(p.id);
                  setEmployeeRole(p.role);
                  setManagerNotes(p.notes);
                }}
                className={`text-left rounded-lg border p-2.5 transition-colors cursor-pointer ${
                  selectedPreset === p.id
                    ? "border-[#3159B7] bg-[#EEF2FF]/70 text-[#172B4D]"
                    : "border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#C7D2FE] text-[#374151]"
                }`}
              >
                <div className="text-[11.5px] font-semibold leading-tight">{p.label}</div>
                <div className="text-[10px] text-[#6B7280] mt-0.5 truncate">{p.role}</div>
              </button>
            ))}
          </div>

          <form onSubmit={handleGenerate} className="space-y-3.5">
            <label className="block space-y-1.5">
              <span className="text-[12px] font-medium text-[#374151] block">Employee role</span>
              <input
                type="text"
                value={employeeRole}
                onChange={(e) => setEmployeeRole(e.target.value)}
                className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2 text-[13px] text-[#1F2937] focus:border-[#3159B7] focus:outline-none"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-[12px] font-medium text-[#374151] block">Manager notes</span>
              <textarea
                value={managerNotes}
                onChange={(e) => setManagerNotes(e.target.value)}
                rows={7}
                placeholder="Describe the employee's achievements, strengths, challenges and development opportunities..."
                className="w-full rounded-lg border border-[#E5E7EB] px-3 py-2.5 text-[13px] text-[#1F2937] leading-relaxed focus:border-[#3159B7] focus:outline-none"
              />
            </label>

            {error && (
              <div className="rounded-lg border border-[#F5C6C5] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#B91C1C]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !managerNotes.trim()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#3159B7] hover:bg-[#274896] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors disabled:opacity-55 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Drafting review and checking wording...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Draft Fair Review &amp; Run Bias Check
                </>
              )}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN (7/12 ≈ 58%): AI Review Results */}
        <div className="lg:col-span-7 space-y-5">
          {!result ? (
            <div className="rounded-xl border border-dashed border-[#D1D5DB] bg-white p-10 text-center space-y-2">
              <ClipboardCheck className="h-9 w-9 text-[#9CA3AF] mx-auto" />
              <div className="text-[14px] font-semibold text-[#172B4D]">
                No review drafted yet
              </div>
              <p className="text-[12.5px] text-[#6B7280] max-w-md mx-auto">
                Click <strong>Draft Fair Review &amp; Run Bias Check</strong> to generate an editable executive summary, HOERBIGER core-values alignment, fairness suggestions, and SMART goals.
              </p>
            </div>
          ) : (
            <>
              {/* A. Editable Executive Summary */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-semibold text-[#172B4D]">
                      AI-Generated Review
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF5E7] border border-[#F5DFB8] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A6700]">
                      <AlertTriangle className="h-3 w-3" />
                      Human Review Required
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 text-[11.5px] font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-[#27845B]" /> : <Copy className="h-3.5 w-3.5" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportMarkdown}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 text-[11.5px] font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> Export .md
                    </button>
                  </div>
                </div>

                <textarea
                  value={editableSummary}
                  onChange={(e) => setEditableSummary(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[13px] text-[#1F2937] leading-relaxed focus:bg-white focus:border-[#3159B7] focus:outline-none"
                />
                <div className="text-[11px] text-[#6B7280] flex items-center justify-between">
                  <span>Editable draft · Illustrative suggestions only</span>
                  <span className="font-mono">{result.modelUsed} · {result.latencyMs}ms</span>
                </div>
              </div>

              {/* B. Fairness & Language Check Panel (Amber Accent) */}
              <div className="rounded-xl border border-[#F5DFB8] bg-[#FFF5E7]/65 p-5 space-y-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#172B4D] flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-[#D69A32]" />
                    Fairness &amp; Language Check ({result.biasCheckFlags.length})
                  </h3>
                  <p className="text-[12px] text-[#6B7280] mt-0.5">
                    Identifies potentially subjective wording and suggests objective, behavior-based alternatives.
                  </p>
                </div>

                {result.biasCheckFlags.length === 0 ? (
                  <div className="rounded-lg bg-white border border-[#E5E7EB] p-3 text-[12.5px] text-[#27845B]">
                    No clearly subjective or personality-based phrases flagged in the notes.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {result.biasCheckFlags.map((flag, idx) => {
                      const status = flagStatus[idx] || "pending";
                      return (
                        <div
                          key={idx}
                          className="rounded-lg border border-[#F2D5A2] bg-white p-3.5 space-y-2 text-[12.5px]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-semibold text-[#B91C1C]">
                              Original: &quot;{flag.originalPhrase}&quot;
                            </span>
                            {status !== "pending" && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                  status === "accepted"
                                    ? "bg-[#EAF5F0] text-[#27845B]"
                                    : "bg-[#F3F4F6] text-[#6B7280]"
                                }`}
                              >
                                {status === "accepted" ? "Accepted" : "Dismissed"}
                              </span>
                            )}
                          </div>
                          <p className="text-[12px] text-[#6B7280]">{flag.risk}</p>
                          <div className="space-y-1">
                            <span className="text-[11px] font-medium text-[#27845B] block">
                              Suggested objective alternative (editable):
                            </span>
                            <input
                              type="text"
                              value={editableRewrites[idx] ?? flag.objectiveRewrite}
                              onChange={(e) =>
                                setEditableRewrites((prev) => ({ ...prev, [idx]: e.target.value }))
                              }
                              className="w-full rounded-md border border-[#E5E7EB] px-2.5 py-1.5 text-[12px] text-[#1F2937]"
                            />
                          </div>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => handleAcceptRewrite(idx)}
                              className="rounded-md bg-[#27845B] hover:bg-[#1f6b49] px-2.5 py-1 text-[11.5px] font-semibold text-white cursor-pointer"
                            >
                              Accept Suggestion
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRejectRewrite(idx)}
                              className="rounded-md border border-[#E5E7EB] bg-white hover:bg-[#F7F8FA] px-2.5 py-1 text-[11.5px] font-medium text-[#6B7280] cursor-pointer"
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* C. HOERBIGER Core Values Alignment (2x2 Grid) */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#172B4D]">
                    HOERBIGER Core Values Alignment
                  </h3>
                  <p className="text-[12px] text-[#6B7280]">
                    Illustrative drafting suggestions grounded in manager notes—not formal scores.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {result.valueAlignment.map((v, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-semibold text-[#172B4D]">{v.value}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                            v.rating === "Exceeding"
                              ? "bg-[#EAF5F0] text-[#27845B]"
                              : v.rating === "Strong"
                              ? "bg-[#EEF2FF] text-[#3159B7]"
                              : "bg-[#FFF5E7] text-[#9A6700]"
                          }`}
                        >
                          {v.rating}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6B7280]">
                        {VALUE_DESCRIPTIONS[v.value] || ""}
                      </p>
                      <p className="text-[12.5px] text-[#374151] leading-snug pt-0.5">
                        {v.evidence}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* D. SMART Development Goals */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
                <h3 className="text-[15px] font-semibold text-[#172B4D] flex items-center gap-2">
                  <Target className="h-4 w-4 text-[#3159B7]" />
                  SMART Development Goals
                </h3>
                <div className="space-y-2.5">
                  {result.smartGoals.map((g, i) => (
                    <div
                      key={i}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] p-3.5 text-[13px] space-y-1"
                    >
                      <div className="font-semibold text-[#172B4D]">
                        {i + 1}. {g.goal}
                      </div>
                      <div className="text-[12px] text-[#6B7280] flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          <strong className="text-[#374151]">KPI:</strong> {g.metric}
                        </span>
                        <span>
                          <strong className="text-[#374151]">Target:</strong> {g.timeline}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* E. Collapsible Suggested 1-on-1 Questions + Bottom Actions */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-3">
                <button
                  type="button"
                  onClick={() => setQuestionsOpen((v) => !v)}
                  className="w-full flex items-center justify-between text-[14px] font-semibold text-[#172B4D] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-[#3159B7]" />
                    Suggested 1-on-1 Dialogue Questions
                  </span>
                  {questionsOpen ? <ChevronUp className="h-4 w-4 text-[#6B7280]" /> : <ChevronDown className="h-4 w-4 text-[#6B7280]" />}
                </button>
                {questionsOpen && (
                  <ul className="list-disc pl-5 space-y-1.5 text-[13px] text-[#374151]">
                    {result.coachingQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                )}

                <div className="pt-3 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11.5px] font-medium text-[#9A6700]">
                    Human manager approval required before sharing
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setResult(null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-3 py-1.5 text-[12px] font-medium text-[#6B7280] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reset
                    </button>
                    <button
                      type="button"
                      onClick={handleExportMarkdown}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#172B4D] hover:bg-[#0f1d36] px-3.5 py-1.5 text-[12px] font-semibold text-white cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" /> Export Markdown
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  Upload,
  Sparkles,
  Loader2,
  Send,
  FileText,
  AlertTriangle,
} from "lucide-react";
import {
  INITIAL_WORKFORCE_DATA,
  parseWorkforceCsv,
  summarizeWorkforce,
} from "@/lib/workforceData";
import type { WorkforceRow } from "@/types/people";

export function HeadcountAnalyticsView() {
  const [rows, setRows] = useState<WorkforceRow[]>(INITIAL_WORKFORCE_DATA);
  const [datasetLabel, setDatasetLabel] = useState("Illustrative Global Compression Dataset (10 Site-Depts)");
  const [question, setQuestion] = useState(
    "Which country and department has the highest attrition rate, and where are the biggest open hiring gaps?"
  );
  const [isAsking, setIsAsking] = useState(false);
  const [qa, setQa] = useState<{
    answer: string;
    supportingMetrics: string[];
    suggestedAction: string;
    modelUsed: string;
    latencyMs: number;
  } | null>(null);

  const [isReporting, setIsReporting] = useState(false);
  const [report, setReport] = useState<{
    headline: string;
    keyHighlights: string[];
    riskAreas: string[];
    recommendedActions: string[];
    modelUsed: string;
    latencyMs: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const summary = useMemo(() => summarizeWorkforce(rows), [rows]);

  function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseWorkforceCsv(String(reader.result || ""));
      if (parsed.length > 0) {
        setRows(parsed);
        setDatasetLabel(`Uploaded CSV: ${file.name} (${parsed.length} rows)`);
        setQa(null);
        setReport(null);
      } else {
        setError("CSV needs columns: country,department,headcount,openRoles,voluntaryExitsYtd,avgTimeToHireDays,engagementScore");
      }
    };
    reader.readAsText(file);
  }

  async function handleAsk(e: React.FormEvent) {
    e.preventDefault();
    if (!question.trim() || isAsking) return;
    setIsAsking(true);
    setError(null);
    try {
      const resp = await fetch("/api/headcount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "qa", question, rows }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Workforce Q&A failed");
      setQa(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Workforce Q&A failed");
    } finally {
      setIsAsking(false);
    }
  }

  async function handleGenerateReport() {
    if (isReporting) return;
    setIsReporting(true);
    setError(null);
    try {
      const resp = await fetch("/api/headcount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "report", rows }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Report generation failed");
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Report generation failed");
    } finally {
      setIsReporting(false);
    }
  }

  const maxCountryHc = Math.max(...summary.byCountry.map((c) => c.headcount), 1);

  return (
    <div className="space-y-4">
      {/* Header + CSV Upload + Executive Report Trigger */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-emerald-600" />
              Global Headcount, Attrition &amp; P&amp;C Reporting Copilot
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{datasetLabel}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              Upload Workforce CSV
              <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
            </label>
            <button
              type="button"
              disabled={isReporting}
              onClick={handleGenerateReport}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              {isReporting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-400" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-emerald-400" />
              )}
              Generate Monthly Executive Report
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-800">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 text-center">
          <Kpi label="Global Headcount" value={summary.totalHeadcount.toLocaleString()} />
          <Kpi label="Open Positions" value={String(summary.totalOpenRoles)} />
          <Kpi label="YTD Attrition" value={`${summary.overallAttritionPct}%`} />
          <Kpi label="Avg Time-to-Hire" value={`${summary.avgTimeToHireDays}d`} />
          <Kpi label="Avg Engagement" value={`${summary.avgEngagement}/100`} />
        </div>

        {/* Visual Bar Chart by Country */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-slate-800">Headcount &amp; Open Roles by Country</div>
            {summary.byCountry.map((c) => (
              <div key={c.country} className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-800">{c.country}</span>
                  <span className="font-mono text-slate-600">
                    {c.headcount} HC · {c.openRoles} Open ·{" "}
                    <strong className={c.attritionPct >= 10 ? "text-rose-700" : "text-emerald-700"}>
                      {c.attritionPct}% Attr.
                    </strong>
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-700"
                    style={{ width: `${Math.round((c.headcount / maxCountryHc) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <div className="text-xs font-bold text-slate-800">Attrition Rate by Department</div>
            {summary.byDepartment.map((d) => (
              <div key={d.department} className="space-y-1 text-[11px]">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-800">{d.department}</span>
                  <span className="font-mono text-slate-600">
                    {d.attritionPct}% · {d.openRoles} open roles
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      d.attritionPct >= 10 ? "bg-rose-600" : d.attritionPct >= 7 ? "bg-amber-500" : "bg-emerald-600"
                    }`}
                    style={{ width: `${Math.min(100, Math.round(d.attritionPct * 6))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Natural Language Q&A + Executive Report */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            Ask Natural-Language Questions About Workforce Data
          </h3>
          <form onSubmit={handleAsk} className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={isAsking || !question.trim()}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
            >
              {isAsking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Ask
            </button>
          </form>

          {qa && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
              <div className="text-[10px] font-mono text-slate-500">
                {qa.modelUsed} · {qa.latencyMs}ms
              </div>
              <p className="text-slate-800 leading-relaxed">{qa.answer}</p>
              <div className="flex flex-wrap gap-1.5">
                {qa.supportingMetrics.map((m, i) => (
                  <span key={i} className="rounded bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-mono text-slate-700">
                    {m}
                  </span>
                ))}
              </div>
              <div className="rounded bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] text-emerald-950">
                <strong>Recommended Next Step:</strong> {qa.suggestedAction}
              </div>
            </div>
          )}
        </div>

        <div className="xl:col-span-6 rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <FileText className="h-4 w-4 text-sky-600" />
            Monthly Global P&amp;C Executive Report
          </h3>
          {!report ? (
            <p className="text-xs text-slate-500">
              Click <strong>Generate Monthly Executive Report</strong> above to synthesize a data-grounded leadership brief from the current workforce dataset.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              <div className="rounded-lg bg-slate-900 text-white p-3 font-semibold">
                {report.headline}
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1">
                <div className="font-bold text-slate-800 text-[11px]">Key Highlights</div>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-700">
                  {report.keyHighlights.map((h, i) => <li key={i}>{h}</li>)}
                </ul>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-3 space-y-1">
                <div className="font-bold text-amber-950 text-[11px] flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" /> Risk Areas
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-amber-950">
                  {report.riskAreas.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 space-y-1">
                <div className="font-bold text-emerald-950 text-[11px]">Recommended P&amp;C Actions</div>
                <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-emerald-950">
                  {report.recommendedActions.map((a, i) => <li key={i}>{a}</li>)}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="text-[10px] uppercase text-slate-500">{label}</div>
      <div className="text-base font-extrabold font-mono text-slate-900 mt-0.5">{value}</div>
    </div>
  );
}

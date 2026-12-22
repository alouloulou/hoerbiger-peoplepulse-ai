"use client";

import React, { useMemo, useState } from "react";
import {
  Users,
  Briefcase,
  TrendingDown,
  Clock,
  HeartHandshake,
  Upload,
  Sparkles,
  Loader2,
  Send,
  FileText,
  AlertTriangle,
  Copy,
  Check,
  Download,
  Filter,
} from "lucide-react";
import {
  INITIAL_WORKFORCE_DATA,
  parseWorkforceCsv,
  summarizeWorkforce,
} from "@/lib/workforceData";
import type { WorkforceRow } from "@/types/people";

export function HeadcountAnalyticsView() {
  const [rows, setRows] = useState<WorkforceRow[]>(INITIAL_WORKFORCE_DATA);
  const [datasetLabel, setDatasetLabel] = useState("Illustrative Global Compression Dataset (10 rows)");
  const [countryFilter, setCountryFilter] = useState<string | null>(null);
  const [deptFilter, setDeptFilter] = useState<string | null>(null);
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [hoveredDept, setHoveredDept] = useState<string | null>(null);

  const [question, setQuestion] = useState("");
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
    generatedDate: string;
  } | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredRows = useMemo(() => {
    return rows.filter(
      (r) =>
        (!countryFilter || r.country === countryFilter) &&
        (!deptFilter || r.department === deptFilter)
    );
  }, [rows, countryFilter, deptFilter]);

  const summary = useMemo(() => summarizeWorkforce(filteredRows), [filteredRows]);
  const fullSummary = useMemo(() => summarizeWorkforce(rows), [rows]);
  const deptChartSummary = useMemo(
    () => summarizeWorkforce(countryFilter ? rows.filter((r) => r.country === countryFilter) : rows),
    [rows, countryFilter]
  );
  const countryChartSummary = useMemo(
    () => summarizeWorkforce(deptFilter ? rows.filter((r) => r.department === deptFilter) : rows),
    [rows, deptFilter]
  );

  function handleCsvUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseWorkforceCsv(String(reader.result || ""));
      if (parsed.length > 0) {
        setRows(parsed);
        setCountryFilter(null);
        setDeptFilter(null);
        setDatasetLabel(`Uploaded CSV: ${file.name} (${parsed.length} rows)`);
        setQa(null);
        setReport(null);
        setError(null);
      } else {
        setError(
          "Invalid CSV format. Expected columns: country,department,headcount,openRoles,voluntaryExitsYtd,avgTimeToHireDays,engagementScore"
        );
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  async function submitQuestion(rawQ: string) {
    const q = rawQ.trim();
    if (!q || isAsking) return;
    setQuestion(q);
    setIsAsking(true);
    setError(null);
    try {
      const resp = await fetch("/api/headcount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "qa", question: q, rows: filteredRows }),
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
        body: JSON.stringify({ mode: "report", rows: filteredRows }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Report generation failed");
      setReport({
        ...data,
        generatedDate: new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Report generation failed");
    } finally {
      setIsReporting(false);
    }
  }

  function buildReportMarkdown(): string {
    if (!report) return "";
    return [
      `# Monthly Global P&C Executive Report`,
      `Date: ${report.generatedDate} | Dataset: ${datasetLabel}`,
      `> Illustrative synthetic workforce data — deterministic calculations verified from loaded dataset.`,
      `\n## Executive Headline\n${report.headline}`,
      `\n## Workforce Overview`,
      `- Global Headcount: ${summary.totalHeadcount.toLocaleString()}`,
      `- Open Positions: ${summary.totalOpenRoles}`,
      `- YTD Attrition: ${summary.overallAttritionPct}%`,
      `- Average Time-to-Hire: ${summary.avgTimeToHireDays} days`,
      `- Average Engagement: ${summary.avgEngagement}/100`,
      `\n## Key Highlights`,
      ...report.keyHighlights.map((h) => `- ${h}`),
      `\n## Risk Areas`,
      ...report.riskAreas.map((r) => `- ${r}`),
      `\n## Recommended P&C Actions`,
      ...report.recommendedActions.map((a) => `- ${a}`),
    ].join("\n");
  }

  function handleCopyReport() {
    navigator.clipboard?.writeText(buildReportMarkdown());
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 1800);
  }

  function handleDownloadReportMd() {
    const blob = new Blob([buildReportMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "peoplepulse_monthly_pc_executive_report.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleDownloadCsvSummary() {
    const header = "Country,Department,Headcount,OpenRoles,VoluntaryExitsYTD,AvgTimeToHireDays,EngagementScore";
    const body = filteredRows.map(
      (r) =>
        `${r.country},${r.department},${r.headcount},${r.openRoles},${r.voluntaryExitsYtd},${r.avgTimeToHireDays},${r.engagementScore}`
    );
    const blob = new Blob([[header, ...body].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "peoplepulse_workforce_summary.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxCountryHc = Math.max(...fullSummary.byCountry.map((c) => c.headcount), 1);
  const maxDeptAttr = Math.max(...fullSummary.byDepartment.map((d) => d.attritionPct), 15);

  return (
    <div className="space-y-5">
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-[#172B4D]">
            Global Workforce Insights
          </h1>
          <p className="text-[13.5px] text-[#6B7280] mt-0.5">
            Explore workforce trends, understand organizational changes and generate actionable P&amp;C reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#4B5563]">
            {datasetLabel}
          </span>
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#EEF2FF] hover:border-[#D4DEFA] px-3.5 py-2 text-[12.5px] font-semibold text-[#172B4D] cursor-pointer transition-colors">
            <Upload className="h-3.5 w-3.5 text-[#3159B7]" />
            Upload CSV
            <input type="file" accept=".csv" onChange={handleCsvUpload} className="hidden" />
          </label>
        </div>
      </div>

      {/* Active Filter Pill */}
      {(countryFilter || deptFilter) && (
        <div className="flex items-center gap-2 text-[12px]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] border border-[#D4DEFA] px-3 py-1 text-[#3159B7] font-medium">
            <Filter className="h-3 w-3" />
            Filtered: {[countryFilter, deptFilter].filter(Boolean).join(" · ")}
          </span>
          <button
            type="button"
            onClick={() => {
              setCountryFilter(null);
              setDeptFilter(null);
            }}
            className="text-[#6B7280] hover:text-[#172B4D] underline cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-[#F5C6C5] bg-[#FEF2F2] px-4 py-2.5 text-[12.5px] text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* 5-Card Horizontal KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiCard
          icon={<Users className="h-4 w-4 text-[#3159B7]" />}
          label="Global Headcount"
          value={summary.totalHeadcount.toLocaleString()}
          sub={`${summary.byCountry.length} active regions`}
        />
        <KpiCard
          icon={<Briefcase className="h-4 w-4 text-[#6475D9]" />}
          label="Open Positions"
          value={String(summary.totalOpenRoles)}
          sub="Approved hiring plan"
        />
        <KpiCard
          icon={<TrendingDown className="h-4 w-4 text-[#D9534F]" />}
          label="YTD Attrition %"
          value={`${summary.overallAttritionPct}%`}
          sub={`${summary.totalExits} voluntary exits`}
        />
        <KpiCard
          icon={<Clock className="h-4 w-4 text-[#D69A32]" />}
          label="Avg Time-to-Hire"
          value={`${summary.avgTimeToHireDays}d`}
          sub="Across open roles"
        />
        <KpiCard
          icon={<HeartHandshake className="h-4 w-4 text-[#27845B]" />}
          label="Avg Engagement"
          value={`${summary.avgEngagement}/100`}
          sub="Latest pulse survey"
        />
      </div>

      {/* Two Side-by-Side Interactive Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Chart A: Horizontal Bar Chart — Headcount & Open Roles by Country */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-[#172B4D]">
                Headcount &amp; Open Roles by Country
              </h2>
              <p className="text-[12px] text-[#6B7280]">Click any country bar to filter KPIs</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#6B7280]">
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-xs bg-[#3159B7] inline-block" /> Headcount
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2.5 w-2.5 rounded-xs bg-[#6475D9]/50 inline-block" /> Open Roles
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {countryChartSummary.byCountry.map((c) => {
              const selected = countryFilter === c.country;
              const hovered = hoveredCountry === c.country;
              return (
                <button
                  key={c.country}
                  type="button"
                  onMouseEnter={() => setHoveredCountry(c.country)}
                  onMouseLeave={() => setHoveredCountry(null)}
                  onClick={() => setCountryFilter(selected ? null : c.country)}
                  className={`w-full text-left rounded-lg p-2 transition-colors cursor-pointer ${
                    selected
                      ? "bg-[#EEF2FF] ring-1 ring-[#3159B7]"
                      : hovered
                      ? "bg-[#F9FAFB]"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between text-[12.5px] mb-1.5">
                    <span className="font-semibold text-[#172B4D]">{c.country}</span>
                    <span className="text-[11.5px] text-[#4B5563]">
                      <strong>{c.headcount}</strong> HC · <strong>{c.openRoles}</strong> open ·{" "}
                      <span
                        className={`font-semibold ${
                          c.attritionPct >= 10 ? "text-[#D9534F]" : "text-[#27845B]"
                        }`}
                      >
                        {c.attritionPct}% attr.
                      </span>
                    </span>
                  </div>
                  <div className="h-3 rounded-full bg-[#F3F4F6] overflow-hidden flex">
                    <div
                      className="h-full bg-[#3159B7] transition-all"
                      style={{ width: `${Math.round((c.headcount / maxCountryHc) * 86)}%` }}
                    />
                    <div
                      className="h-full bg-[#6475D9]/55 transition-all"
                      style={{ width: `${Math.max(2, Math.round((c.openRoles / maxCountryHc) * 86))}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Chart B: Vertical Bar Chart — Attrition Rate by Department */}
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[15px] font-semibold text-[#172B4D]">
                Attrition Rate by Department
              </h2>
              <p className="text-[12px] text-[#6B7280]">Click any department column to filter KPIs</p>
            </div>
            <span className="text-[11px] text-[#D9534F] font-medium">Red ≥ 10% alert</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 items-end h-52 pt-4 px-1">
            {deptChartSummary.byDepartment.map((d) => {
              const selected = deptFilter === d.department;
              const hovered = hoveredDept === d.department;
              const barH = Math.max(12, Math.round((d.attritionPct / maxDeptAttr) * 100));
              const barColor =
                d.attritionPct >= 10
                  ? "bg-[#D9534F]"
                  : d.attritionPct >= 7
                  ? "bg-[#D69A32]"
                  : "bg-[#27845B]";

              return (
                <button
                  key={d.department}
                  type="button"
                  onMouseEnter={() => setHoveredDept(d.department)}
                  onMouseLeave={() => setHoveredDept(null)}
                  onClick={() => setDeptFilter(selected ? null : d.department)}
                  className={`flex flex-col items-center justify-end h-full rounded-lg p-1.5 transition-colors cursor-pointer ${
                    selected ? "bg-[#EEF2FF] ring-1 ring-[#3159B7]" : hovered ? "bg-[#F9FAFB]" : ""
                  }`}
                >
                  <span className="text-[11.5px] font-bold text-[#172B4D] mb-1.5">
                    {d.attritionPct}%
                  </span>
                  <div className="w-full max-w-[44px] h-32 flex items-end justify-center bg-[#F3F4F6] rounded-md overflow-hidden">
                    <div
                      className={`w-full rounded-t-md transition-all ${barColor}`}
                      style={{ height: `${barH}%` }}
                    />
                  </div>
                  <span className="text-[10.5px] font-medium text-[#4B5563] text-center mt-2 leading-tight line-clamp-2">
                    {d.department}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Wide AI Analyst: Ask Your Workforce Data */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
        <div>
          <h2 className="text-[16px] font-semibold text-[#172B4D] flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#3159B7]" />
            Ask Your Workforce Data
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Get answers grounded strictly in deterministic calculations from the currently loaded dataset.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            "Which country has the highest headcount?",
            "Which department has the highest attrition?",
            "How many open positions are in Austria?",
            "What is the average engagement score globally?",
          ].map((q) => (
            <button
              key={q}
              type="button"
              disabled={isAsking}
              onClick={() => submitQuestion(q)}
              className="rounded-full border border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#3159B7] hover:text-[#3159B7] px-3 py-1 text-[11.5px] text-[#374151] transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(question);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask something about your workforce..."
            className="flex-1 rounded-lg border border-[#E5E7EB] px-3.5 py-2.5 text-[13px] text-[#1F2937] focus:border-[#3159B7] focus:outline-none"
          />
          <button
            type="submit"
            disabled={isAsking || !question.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#3159B7] hover:bg-[#274896] px-5 py-2.5 text-[13px] font-semibold text-white disabled:opacity-55 cursor-pointer shrink-0"
          >
            {isAsking ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing workforce dataset...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                Ask AI Analyst
              </>
            )}
          </button>
        </form>

        {qa && (
          <div className="rounded-xl border border-[#DDE4FA] bg-[#EEF2FF]/45 p-4 space-y-3 text-[13px]">
            <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
              <span className="font-semibold text-[#3159B7]">Verified Dataset Analysis</span>
              <span className="font-mono">
                {qa.modelUsed} · {qa.latencyMs}ms
              </span>
            </div>
            <p className="text-[#1F2937] leading-relaxed">{qa.answer}</p>
            <div className="flex flex-wrap gap-2">
              {qa.supportingMetrics.map((m, i) => (
                <span
                  key={i}
                  className="rounded-full bg-white border border-[#E5E7EB] px-3 py-1 text-[11.5px] font-medium text-[#172B4D]"
                >
                  {m}
                </span>
              ))}
            </div>
            <div className="rounded-lg bg-[#EAF5F0] border border-[#C6E6D7] px-3.5 py-2 text-[12.5px] text-[#1F513B]">
              <strong>Recommended P&amp;C Next Step:</strong> {qa.suggestedAction}
            </div>
          </div>
        )}
      </div>

      {/* Monthly Global P&C Executive Report */}
      <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[#172B4D] flex items-center gap-2">
              <FileText className="h-4 w-4 text-[#3159B7]" />
              Monthly Global P&amp;C Executive Report
            </h2>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              Turn workforce data into a concise leadership briefing.
            </p>
          </div>
          <button
            type="button"
            disabled={isReporting}
            onClick={handleGenerateReport}
            className="inline-flex items-center gap-2 rounded-lg bg-[#172B4D] hover:bg-[#0f1d36] px-4 py-2 text-[12.5px] font-semibold text-white disabled:opacity-55 cursor-pointer"
          >
            {isReporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Preparing your management briefing...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-[#93C5FD]" />
                Generate Monthly Report
              </>
            )}
          </button>
        </div>

        {report && (
          <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E5E7EB]">
              <div className="text-[11.5px] text-[#6B7280]">
                Generated: <strong className="text-[#172B4D]">{report.generatedDate}</strong> · Source:{" "}
                <strong className="text-[#172B4D]">{datasetLabel}</strong>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  {copiedReport ? <Check className="h-3.5 w-3.5 text-[#27845B]" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedReport ? "Copied" : "Copy Report"}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadReportMd}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Export Markdown
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCsvSummary}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11.5px] font-medium text-[#374151] hover:bg-[#F7F8FA] cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Download CSV
                </button>
              </div>
            </div>

            <div className="rounded-lg bg-[#172B4D] text-white p-4 text-[14px] font-semibold">
              {report.headline}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-[12.5px]">
              <div className="rounded-lg border border-[#E5E7EB] bg-white p-4 space-y-1.5">
                <div className="font-semibold text-[#172B4D]">Key Highlights</div>
                <ul className="list-disc pl-4 space-y-1 text-[#374151]">
                  {report.keyHighlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-[#F5DFB8] bg-[#FFF5E7]/60 p-4 space-y-1.5">
                <div className="font-semibold text-[#9A6700] flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" /> Risk Areas
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[#374151]">
                  {report.riskAreas.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-[#C6E6D7] bg-[#EAF5F0]/70 p-4 space-y-1.5">
                <div className="font-semibold text-[#27845B]">Recommended P&amp;C Actions</div>
                <ul className="list-disc pl-4 space-y-1 text-[#374151]">
                  {report.recommendedActions.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="text-[11px] text-[#6B7280]">
              Illustrative data disclaimer: Metrics are computed deterministically from synthetic demo records.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-[#6B7280]">{label}</span>
        {icon}
      </div>
      <div className="text-[28px] font-bold tracking-tight text-[#172B4D] leading-none">
        {value}
      </div>
      <div className="text-[11.5px] text-[#6B7280]">{sub}</div>
    </div>
  );
}

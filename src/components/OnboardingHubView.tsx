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
  Copy,
  Check,
  Download,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Trash2,
  ShieldCheck,
  FileText,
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
  onDeletePolicy: (id: string) => void;
}

const ROLES = [
  "Compression Project Engineer",
  "People & Culture Partner",
  "Manufacturing Operations Lead",
  "Field Service Specialist",
  "Digital & AI Solutions Specialist",
];

const COUNTRIES = [
  "Austria — Vienna",
  "Germany",
  "USA",
  "Poland",
  "China",
];

interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  text: string;
  actionItems?: string[];
  citations?: { docId: string; docTitle: string; reason: string }[];
  retrievedChunks?: RetrievedPolicyChunk[];
  piiRedactions?: number;
  modelUsed?: string;
  latencyMs?: number;
}

export function OnboardingHubView({
  policies,
  onAddPolicy,
  onDeletePolicy,
}: OnboardingHubViewProps) {
  const [hireName, setHireName] = useState("Alex Morgan");
  const [role, setRole] = useState(ROLES[0]);
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [startDate, setStartDate] = useState("2027-02-01");
  const [isPlanning, setIsPlanning] = useState(false);
  const [plan, setPlan] = useState<OnboardingPlanOutput | null>(null);
  const [emailOpen, setEmailOpen] = useState(true);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Record<number, boolean>>({});
  const [planError, setPlanError] = useState<string | null>(null);

  // Right Panel: Policy RAG Assistant
  const [kbOpen, setKbOpen] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hello! I am the P&C Policy Assistant. Ask any question about onboarding, hybrid work, performance cycles, or learning policies—I will answer strictly from the indexed P&C documents with source citations.",
    },
  ]);
  const [expandedCiteKey, setExpandedCiteKey] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);

  async function handleGeneratePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!hireName.trim() || isPlanning) return;
    setIsPlanning(true);
    setPlanError(null);
    try {
      const resp = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "plan",
          hireName: hireName.trim(),
          role,
          country,
          startDate,
          docs: policies,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Onboarding plan generation failed");
      setPlan(data);
      setCheckedItems({});
      setEmailOpen(true);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : "Onboarding plan failed");
    } finally {
      setIsPlanning(false);
    }
  }

  async function submitPolicyQuestion(rawQ: string) {
    const q = rawQ.trim();
    if (!q || isAsking) return;
    setIsAsking(true);
    setChatError(null);
    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: "user", text: q };
    setChatHistory((prev) => [...prev, userTurn]);
    setQuestion("");

    try {
      const resp = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "qa", question: q, docs: policies }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Policy assistant failed");
      const botTurn: ChatTurn = {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        text: data.answer,
        actionItems: data.actionItems || [],
        citations: data.citations || [],
        retrievedChunks: data.retrievedChunks || [],
        piiRedactions: data.piiRedactions || 0,
        modelUsed: data.modelUsed,
        latencyMs: data.latencyMs,
      };
      setChatHistory((prev) => [...prev, botTurn]);
    } catch (err) {
      setChatError(err instanceof Error ? err.message : "Policy assistant unavailable");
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
      const chunks = chunkPolicyText(content);
      const id = `PC-${String(policies.length + 1).padStart(2, "0")}`;
      onAddPolicy({
        id,
        title: file.name.replace(/\.[^.]+$/, ""),
        topic: "Onboarding",
        content,
        chunkCount: Math.max(1, chunks.length),
        isIllustrative: false,
      });
      setUploadNotice(`Indexed "${file.name}" as ${id} (${Math.max(1, chunks.length)} chunks).`);
      setKbOpen(true);
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function buildFullEmailText(): string {
    if (!plan) return "";
    const lines = [
      `Subject: ${plan.welcomeEmailSubject}`,
      ``,
      plan.welcomeEmailBody,
      ``,
      `---`,
      `Your 90-Day Onboarding Plan (${plan.role} · ${plan.country})`,
      ``,
      `Days 1–30: Foundation`,
      ...plan.day1to30.map((it, i) => `  ${i + 1}. ${it}`),
      ``,
      `Days 31–60: Contribution`,
      ...plan.day31to60.map((it, i) => `  ${i + 1}. ${it}`),
      ``,
      `Days 61–90: Ownership`,
      ...plan.day61to90.map((it, i) => `  ${i + 1}. ${it}`),
      ``,
      `Localized Checklist (${plan.country})`,
      ...plan.countrySpecificChecklist.map((it) => `  [ ] ${it}`),
    ];
    return lines.join("\n");
  }

  function handleCopyEmail() {
    if (!plan) return;
    navigator.clipboard?.writeText(buildFullEmailText());
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 1800);
  }

  function handleDownloadEmail() {
    if (!plan) return;
    const blob = new Blob([buildFullEmailText()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `onboarding_email_${hireName.toLowerCase().replace(/\s+/g, "_")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const checklistTotal = plan?.countrySpecificChecklist.length || 0;
  const checklistDone = Object.values(checkedItems).filter(Boolean).length;
  const checklistPct = checklistTotal ? Math.round((checklistDone / checklistTotal) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[26px] font-semibold tracking-tight text-[#172B4D]">
              Global Onboarding
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] border border-[#D4DEFA] px-2.5 py-0.5 text-[11px] font-semibold text-[#3159B7]">
              <Sparkles className="h-3 w-3" /> AI-Powered
            </span>
          </div>
          <p className="text-[13.5px] text-[#6B7280] mt-0.5">
            Create personalized onboarding experiences for employees across our global organization.
          </p>
        </div>
      </div>

      {/* 2-Column Workspace (58% / 42%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7/12 ≈ 58%): Onboarding Generator & Results */}
        <div className="lg:col-span-7 space-y-5">
          {/* Generator Form Card */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#172B4D] flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-[#3159B7]" />
                  30-60-90 Day Onboarding Copilot
                </h2>
                <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                  Generate a personalized onboarding journey based on the employee&apos;s role and location.
                </p>
              </div>
            </div>

            <form onSubmit={handleGeneratePlan} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-[13px]">
                <label className="space-y-1.5">
                  <span className="text-[12px] font-medium text-[#374151] block">
                    Employee name <span className="text-[#D9534F]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={hireName}
                    onChange={(e) => setHireName(e.target.value)}
                    placeholder="Enter employee name"
                    className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#1F2937] focus:border-[#3159B7] focus:outline-none"
                  />
                </label>

                <label className="space-y-1.5">
                  <span className="text-[12px] font-medium text-[#374151] block">
                    Employee role
                  </span>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#1F2937] focus:border-[#3159B7] focus:outline-none"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="text-[12px] font-medium text-[#374151] block">
                    Country / Location
                  </span>
                  <select
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#1F2937] focus:border-[#3159B7] focus:outline-none"
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="text-[12px] font-medium text-[#374151] block">
                    Start date (optional)
                  </span>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-[13px] text-[#1F2937] focus:border-[#3159B7] focus:outline-none"
                  />
                </label>
              </div>

              {planError && (
                <div className="rounded-lg border border-[#F5C6C5] bg-[#FEF2F2] px-3.5 py-2.5 text-[12.5px] text-[#B91C1C]">
                  {planError}
                </div>
              )}

              <button
                type="submit"
                disabled={isPlanning || !hireName.trim()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#3159B7] hover:bg-[#274896] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors disabled:opacity-55 cursor-pointer"
              >
                {isPlanning ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating personalized onboarding journey...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Localized Onboarding Plan
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Generated Onboarding Results */}
          {plan && (
            <div className="space-y-5">
              {/* A. Welcome Email Draft */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)] overflow-hidden">
                <div className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] bg-[#F9FAFB]">
                  <button
                    type="button"
                    onClick={() => setEmailOpen((v) => !v)}
                    className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#172B4D] cursor-pointer"
                  >
                    <Mail className="h-4 w-4 text-[#3159B7]" />
                    Welcome Email Draft
                    {emailOpen ? <ChevronUp className="h-4 w-4 text-[#6B7280]" /> : <ChevronDown className="h-4 w-4 text-[#6B7280]" />}
                  </button>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#6B7280] font-mono hidden sm:inline">
                      {plan.modelUsed} · {plan.latencyMs}ms
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F7F8FA] px-2.5 py-1 text-[11.5px] font-medium text-[#374151] cursor-pointer"
                    >
                      {copiedEmail ? <Check className="h-3.5 w-3.5 text-[#27845B]" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedEmail ? "Copied" : "Copy"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadEmail}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F7F8FA] px-2.5 py-1 text-[11.5px] font-medium text-[#374151] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </div>
                </div>
                {emailOpen && (
                  <div className="p-5 space-y-2.5 text-[13px]">
                    <div className="font-semibold text-[#172B4D]">
                      Subject: {plan.welcomeEmailSubject}
                    </div>
                    <p className="text-[#374151] leading-relaxed whitespace-pre-line">
                      {plan.welcomeEmailBody}
                    </p>
                  </div>
                )}
              </div>

              {/* B. 3-Column Connected 90-Day Roadmap */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-[#172B4D]">
                    90-Day Onboarding Roadmap
                  </h3>
                  <span className="text-[12px] text-[#6B7280]">
                    {plan.role} · {plan.country}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <RoadmapStage
                    step="01"
                    title="Days 1–30: Foundation"
                    bg="bg-[#EEF2FF]/75 border-[#D4DEFA]"
                    badge="bg-[#3159B7] text-white"
                    items={plan.day1to30}
                  />
                  <RoadmapStage
                    step="02"
                    title="Days 31–60: Contribution"
                    bg="bg-[#EAF5F0]/80 border-[#C6E6D7]"
                    badge="bg-[#27845B] text-white"
                    items={plan.day31to60}
                  />
                  <RoadmapStage
                    step="03"
                    title="Days 61–90: Ownership"
                    bg="bg-[#FFF5E7]/85 border-[#F5DFB8]"
                    badge="bg-[#D69A32] text-white"
                    items={plan.day61to90}
                  />
                </div>
              </div>

              {/* C. Interactive Localized Onboarding Checklist */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.03)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[15px] font-semibold text-[#172B4D]">
                      Localized Onboarding Checklist ({plan.country})
                    </h3>
                    <p className="text-[12px] text-[#6B7280]">
                      Illustrative country-specific tasks — click to track completion.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[12px] font-semibold text-[#27845B]">
                      {checklistPct}% complete ({checklistDone}/{checklistTotal})
                    </span>
                    <button
                      type="button"
                      onClick={() => setCheckedItems({})}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1 text-[11.5px] font-medium text-[#6B7280] hover:bg-[#F7F8FA] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" /> Reset
                    </button>
                  </div>
                </div>

                <div className="h-2 rounded-full bg-[#F3F4F6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#27845B] transition-all"
                    style={{ width: `${checklistPct}%` }}
                  />
                </div>

                <div className="divide-y divide-[#F3F4F6]">
                  {plan.countrySpecificChecklist.map((item, idx) => {
                    const checked = Boolean(checkedItems[idx]);
                    const owner = idx % 3 === 0 ? "People & Culture" : idx % 3 === 1 ? "IT & Workplace" : "Line Manager";
                    return (
                      <label
                        key={idx}
                        className="flex items-start justify-between gap-3 py-2.5 text-[13px] cursor-pointer hover:bg-[#F9FAFB] px-1 rounded"
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCheckedItems((prev) => ({ ...prev, [idx]: !prev[idx] }))
                            }
                            className="mt-1 h-4 w-4 rounded accent-[#3159B7]"
                          />
                          <span className={checked ? "line-through text-[#9CA3AF]" : "text-[#1F2937]"}>
                            {item}
                          </span>
                        </div>
                        <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10.5px] font-medium text-[#6B7280] shrink-0">
                          {owner}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN (5/12 ≈ 42%): P&C Policy RAG Assistant */}
        <div className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.03)] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="p-5 border-b border-[#E5E7EB] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[16px] font-semibold text-[#172B4D] flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#3159B7]" />
                  P&amp;C Policy Assistant
                </h2>
                <p className="text-[12px] text-[#6B7280] mt-0.5">
                  Find reliable answers from the internal P&amp;C knowledge base.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF5F0] border border-[#C6E6D7] px-2.5 py-1 text-[11px] font-semibold text-[#27845B] shrink-0">
                <span className="h-1.5 w-1.5 rounded-full bg-[#27845B]" />
                {policies.length} docs indexed
              </span>
            </div>

            {/* Expandable Knowledge Base + Upload */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => setKbOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#3159B7] hover:underline cursor-pointer"
              >
                <FileText className="h-3.5 w-3.5" />
                {kbOpen ? "Hide Knowledge Base" : `Manage Knowledge Base (${policies.length})`}
                {kbOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>

              <label className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#F7F8FA] hover:bg-[#EEF2FF] hover:border-[#D4DEFA] px-3 py-1.5 text-[11.5px] font-semibold text-[#172B4D] cursor-pointer transition-colors">
                <Upload className="h-3.5 w-3.5 text-[#3159B7]" />
                Upload Policy (.txt / .md)
                <input type="file" accept=".txt,.md" onChange={handleUploadPolicy} className="hidden" />
              </label>
            </div>

            {uploadNotice && (
              <div className="rounded-lg bg-[#EAF5F0] border border-[#C6E6D7] px-3 py-2 text-[11.5px] text-[#27845B] flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {uploadNotice}
              </div>
            )}

            {kbOpen && (
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] divide-y divide-[#E5E7EB] max-h-48 overflow-y-auto">
                {policies.map((doc) => (
                  <div key={doc.id} className="px-3 py-2 flex items-center justify-between gap-2 text-[11.5px]">
                    <div className="min-w-0">
                      <div className="font-semibold text-[#172B4D] truncate">
                        <span className="font-mono text-[#3159B7] mr-1.5">{doc.id}</span>
                        {doc.title}
                      </div>
                      <div className="text-[10.5px] text-[#6B7280]">
                        {doc.chunkCount} chunks · Indexed · {doc.isIllustrative ? "Sample" : "Uploaded"}
                      </div>
                    </div>
                    {!doc.isIllustrative && (
                      <button
                        type="button"
                        onClick={() => onDeletePolicy(doc.id)}
                        className="p-1 text-[#9CA3AF] hover:text-[#D9534F] cursor-pointer"
                        title="Remove uploaded policy"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Sample Questions */}
          <div className="px-5 py-3 bg-[#F9FAFB] border-b border-[#E5E7EB] space-y-1.5">
            <div className="text-[11px] font-medium text-[#6B7280]">Quick questions:</div>
            <div className="flex flex-wrap gap-1.5">
              {[
                "What happens during the first 30 days?",
                "What are the rules for hybrid work?",
                "How does the buddy program work?",
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={isAsking}
                  onClick={() => submitPolicyQuestion(q)}
                  className="rounded-full border border-[#E5E7EB] bg-white hover:border-[#3159B7] hover:text-[#3159B7] px-2.5 py-1 text-[11px] text-[#374151] transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Conversation History */}
          <div className="p-4 space-y-3.5 min-h-[340px] max-h-[500px] overflow-y-auto bg-[#F7F8FA]/60">
            {chatHistory.map((turn) => (
              <div
                key={turn.id}
                className={`flex ${turn.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    turn.role === "user"
                      ? "bg-[#172B4D] text-white"
                      : "bg-white border border-[#E5E7EB] text-[#1F2937] shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
                  }`}
                >
                  <p className="whitespace-pre-line">{turn.text}</p>

                  {turn.actionItems && turn.actionItems.length > 0 && (
                    <ul className="list-disc pl-4 mt-2 space-y-0.5 text-[12px] text-[#374151]">
                      {turn.actionItems.map((a, idx) => (
                        <li key={idx}>{a}</li>
                      ))}
                    </ul>
                  )}

                  {turn.citations && turn.citations.length > 0 && (
                    <div className="mt-2.5 pt-2 border-t border-[#F3F4F6] space-y-1.5">
                      {turn.citations.map((c, idx) => {
                        const key = `${turn.id}-${idx}`;
                        const chunk = turn.retrievedChunks?.find((ch) => ch.docId === c.docId);
                        const open = expandedCiteKey === key;
                        return (
                          <div key={idx} className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1.5 text-[11px]">
                            <button
                              type="button"
                              onClick={() => setExpandedCiteKey(open ? null : key)}
                              className="w-full flex items-center justify-between gap-2 text-left cursor-pointer"
                            >
                              <span>
                                <strong className="font-mono text-[#3159B7]">{c.docId}</strong> ·{" "}
                                <strong className="text-[#172B4D]">{c.docTitle}</strong>
                              </span>
                              <span className="text-[10px] text-[#6B7280] shrink-0">
                                {open ? "Hide excerpt" : "View excerpt"}
                              </span>
                            </button>
                            <div className="text-[#6B7280] mt-0.5">{c.reason}</div>
                            {open && chunk && (
                              <p className="mt-1.5 pt-1.5 border-t border-[#E5E7EB] text-[11px] text-[#4B5563] italic">
                                &quot;{chunk.snippet}&quot;
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {turn.modelUsed && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#6B7280]">
                      <span className="font-mono">
                        {turn.modelUsed} · {turn.latencyMs}ms
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#27845B]">
                        <ShieldCheck className="h-3 w-3" />
                        {turn.piiRedactions && turn.piiRedactions > 0
                          ? `${turn.piiRedactions} PII masked`
                          : "Privacy check active"}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isAsking && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-[#E5E7EB] bg-white px-3.5 py-2.5 text-[12.5px] text-[#6B7280] inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3159B7]" />
                  Searching P&amp;C knowledge base...
                </div>
              </div>
            )}
          </div>

          {chatError && (
            <div className="px-4 py-2 bg-[#FEF2F2] border-t border-[#F5C6C5] text-[12px] text-[#B91C1C]">
              {chatError}
            </div>
          )}

          {/* Chat Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitPolicyQuestion(question);
            }}
            className="p-3.5 border-t border-[#E5E7EB] bg-white flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={isAsking}
              placeholder="Ask a question about P&C policies..."
              className="flex-1 rounded-lg border border-[#E5E7EB] px-3 py-2 text-[13px] text-[#1F2937] focus:border-[#3159B7] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isAsking || !question.trim()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#3159B7] hover:bg-[#274896] px-3.5 py-2 text-[12.5px] font-semibold text-white disabled:opacity-50 cursor-pointer shrink-0"
            >
              <Send className="h-3.5 w-3.5" />
              Ask
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

function RoadmapStage({
  step,
  title,
  bg,
  badge,
  items,
}: {
  step: string;
  title: string;
  bg: string;
  badge: string;
  items: string[];
}) {
  return (
    <div className={`rounded-xl border p-3.5 space-y-2.5 ${bg}`}>
      <div className="flex items-center gap-2">
        <span className={`h-5 w-5 rounded-md text-[10px] font-bold flex items-center justify-center shrink-0 ${badge}`}>
          {step}
        </span>
        <span className="text-[12.5px] font-semibold text-[#172B4D]">{title}</span>
      </div>
      <ol className="space-y-1.5 text-[12px] text-[#374151]">
        {items.map((it, idx) => (
          <li key={idx} className="flex items-start gap-1.5 leading-snug">
            <span className="font-mono text-[10.5px] text-[#6B7280] mt-0.5">{idx + 1}.</span>
            <span>{it}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

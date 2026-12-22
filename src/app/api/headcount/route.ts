import { NextRequest, NextResponse } from "next/server";
import { callGemini } from "@/lib/geminiClient";
import { INITIAL_WORKFORCE_DATA, summarizeWorkforce } from "@/lib/workforceData";
import type { WorkforceRow } from "@/types/people";

export async function POST(request: NextRequest) {
  const startAll = Date.now();
  try {
    const body = await request.json();
    const mode = String(body?.mode || "qa"); // "qa" | "report"
    const question = String(body?.question || "").trim();
    const rows: WorkforceRow[] =
      Array.isArray(body?.rows) && body.rows.length > 0
        ? body.rows
        : INITIAL_WORKFORCE_DATA;

    const summary = summarizeWorkforce(rows);

    if (mode === "report") {
      const reportPrompt = `You are the Illustrative Global Compression People & Culture Analytics Copilot at HOERBIGER.
Generate a concise, executive-ready Monthly P&C Workforce Report grounded STRICTLY in the computed summary and rows provided. Do not invent numbers.
Return ONLY valid JSON:
{
  "headline": "1 crisp executive headline summarizing the biggest P&C priority",
  "keyHighlights": ["Data-backed insight 1 with exact numbers", "Insight 2", "Insight 3"],
  "riskAreas": ["Top attrition or hiring bottleneck with exact numbers", "Risk 2"],
  "recommendedActions": ["Concrete P&C action 1", "Action 2", "Action 3"]
}`;

      const res = await callGemini(
        reportPrompt,
        JSON.stringify({ summary, rows }, null, 2),
        { jsonMode: true, temperature: 0.2 }
      );
      const parsed = JSON.parse(res.data);
      return NextResponse.json({
        headline: String(parsed.headline || ""),
        keyHighlights: Array.isArray(parsed.keyHighlights) ? parsed.keyHighlights : [],
        riskAreas: Array.isArray(parsed.riskAreas) ? parsed.riskAreas : [],
        recommendedActions: Array.isArray(parsed.recommendedActions) ? parsed.recommendedActions : [],
        modelUsed: res.modelUsed,
        latencyMs: Date.now() - startAll,
      });
    }

    if (!question) {
      return NextResponse.json({ error: "Please enter a workforce analytics question." }, { status: 400 });
    }

    const qaPrompt = `You are a People & Culture Data Analyst. Answer the question strictly using the provided workforce summary and rows, citing exact numbers.
Return ONLY valid JSON:
{
  "answer": "Clear 2-3 sentence data-backed answer with exact numbers",
  "supportingMetrics": ["Metric 1", "Metric 2", "Metric 3"],
  "suggestedAction": "1 practical P&C next step"
}`;

    const res = await callGemini(
      qaPrompt,
      JSON.stringify({ question, summary, rows }, null, 2),
      { jsonMode: true, temperature: 0.15 }
    );
    const parsed = JSON.parse(res.data);

    return NextResponse.json({
      answer: String(parsed.answer || ""),
      supportingMetrics: Array.isArray(parsed.supportingMetrics) ? parsed.supportingMetrics : [],
      suggestedAction: String(parsed.suggestedAction || ""),
      modelUsed: res.modelUsed,
      latencyMs: Date.now() - startAll,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Headcount Analytics failed." },
      { status: 500 }
    );
  }
}

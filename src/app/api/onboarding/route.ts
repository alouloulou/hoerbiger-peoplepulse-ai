import { NextRequest, NextResponse } from "next/server";
import { callGemini } from "@/lib/geminiClient";
import { INITIAL_PC_POLICIES, retrievePolicyChunks } from "@/lib/pcKnowledge";
import { redactPii } from "@/lib/piiRedactor";
import type { OnboardingPlanOutput, PolicyDoc } from "@/types/people";

export async function POST(request: NextRequest) {
  const startAll = Date.now();
  try {
    const body = await request.json();
    const action = String(body?.action || "plan"); // "plan" | "qa"
    const docs: PolicyDoc[] =
      Array.isArray(body?.docs) && body.docs.length > 0
        ? body.docs
        : INITIAL_PC_POLICIES;

    if (action === "qa") {
      const rawQ = String(body?.question || "").trim();
      if (!rawQ) {
        return NextResponse.json({ error: "Please enter an onboarding or P&C policy question." }, { status: 400 });
      }
      const pii = redactPii(rawQ);
      const chunks = retrievePolicyChunks(pii.sanitized, docs, 3);

      const sysPrompt = `You are the Illustrative HOERBIGER Global People & Culture Onboarding & Policy Assistant.
Answer strictly based on retrieved_policy_chunks. Never invent policy IDs outside retrieved_policy_chunks.
Return ONLY valid JSON:
{
  "answer": "Clear, friendly 2-3 sentence answer grounded in the retrieved P&C guides",
  "actionItems": ["Concrete next step 1", "Concrete next step 2"],
  "citations": [{ "docId": "exact docId from retrieved_policy_chunks", "docTitle": "title", "reason": "why cited" }]
}`;

      const res = await callGemini(
        sysPrompt,
        JSON.stringify({ question: pii.sanitized, retrieved_policy_chunks: chunks }),
        { jsonMode: true, temperature: 0.2 }
      );
      const parsed = JSON.parse(res.data);
      const validIds = new Set(chunks.map((c) => c.docId));
      const safeCitations = (Array.isArray(parsed.citations) ? parsed.citations : []).filter(
        (c: { docId?: string }) => c?.docId && validIds.has(c.docId)
      );

      return NextResponse.json({
        answer: String(parsed.answer || ""),
        actionItems: Array.isArray(parsed.actionItems) ? parsed.actionItems : [],
        citations:
          safeCitations.length > 0
            ? safeCitations
            : chunks[0]
            ? [{ docId: chunks[0].docId, docTitle: chunks[0].docTitle, reason: "Top matching P&C guide." }]
            : [],
        retrievedChunks: chunks,
        piiRedactions: pii.redactionCount,
        modelUsed: res.modelUsed,
        latencyMs: Date.now() - startAll,
      });
    }

    // 30-60-90 Day Global Onboarding Plan Generator
    const role = String(body?.role || "Compression Project Engineer").trim();
    const country = String(body?.country || "Austria (Vienna)").trim();
    const hireName = String(body?.hireName || "New Colleague").trim();

    const chunks = retrievePolicyChunks(`onboarding ${role} ${country} hybrid buddy`, docs, 3);
    const planPrompt = `You are the Illustrative HOERBIGER Global Compression People & Culture Onboarding Copilot.
Create a warm, structured, practical 30-60-90 Day Onboarding Plan tailored to the role and country, grounded in retrieved_policy_chunks.
Return ONLY valid JSON:
{
  "welcomeEmailSubject": "Warm welcome subject line",
  "welcomeEmailBody": "Short 4-sentence welcome email from P&C",
  "day1to30": ["Milestone 1", "Milestone 2", "Milestone 3"],
  "day31to60": ["Milestone 1", "Milestone 2", "Milestone 3"],
  "day61to90": ["Milestone 1", "Milestone 2", "Milestone 3"],
  "countrySpecificChecklist": ["Local HR/payroll/workplace item 1", "Item 2", "Item 3"],
  "citations": [{ "docId": "exact docId from retrieved_policy_chunks", "docTitle": "title", "reason": "what policy informed this plan" }]
}`;

    const res = await callGemini(
      planPrompt,
      JSON.stringify({ hireName, role, country, retrieved_policy_chunks: chunks }),
      { jsonMode: true, temperature: 0.25 }
    );
    const parsed = JSON.parse(res.data);
    const validIds = new Set(chunks.map((c) => c.docId));
    const safeCitations = (Array.isArray(parsed.citations) ? parsed.citations : []).filter(
      (c: { docId?: string }) => c?.docId && validIds.has(c.docId)
    );

    const out: OnboardingPlanOutput = {
      role,
      country,
      welcomeEmailSubject: String(parsed.welcomeEmailSubject || `Welcome to HOERBIGER, ${hireName}!`),
      welcomeEmailBody: String(parsed.welcomeEmailBody || ""),
      day1to30: Array.isArray(parsed.day1to30) ? parsed.day1to30 : [],
      day31to60: Array.isArray(parsed.day31to60) ? parsed.day31to60 : [],
      day61to90: Array.isArray(parsed.day61to90) ? parsed.day61to90 : [],
      countrySpecificChecklist: Array.isArray(parsed.countrySpecificChecklist)
        ? parsed.countrySpecificChecklist
        : [],
      citations:
        safeCitations.length > 0
          ? safeCitations
          : chunks[0]
          ? [{ docId: chunks[0].docId, docTitle: chunks[0].docTitle, reason: "Onboarding baseline guide." }]
          : [],
      modelUsed: res.modelUsed,
      latencyMs: Date.now() - startAll,
    };

    return NextResponse.json(out);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Onboarding Copilot failed." },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { callGemini } from "@/lib/geminiClient";
import { redactPii } from "@/lib/piiRedactor";
import type { PerformanceReviewOutput } from "@/types/people";

const PERF_SYSTEM_PROMPT = `You are the Illustrative HOERBIGER People & Culture Performance Review & Fairness Copilot.
Transform a manager's rough notes into a fair, objective, behavior-based annual performance review draft aligned with HOERBIGER's four core values:
- Pioneering Spirit
- Courage
- Fairness
- Closeness

Also run a Bias & Fairness Check: flag any vague, subjective, or personality-based phrases in the manager's notes (e.g. "too quiet", "emotional", "not a culture fit", "always busy") and rewrite them into objective, behavior-based feedback.
Remember: this is a human-assisted draft requiring manager review.

Return ONLY valid JSON with this exact schema:
{
  "executiveSummary": "3 concise, balanced sentences summarizing key contributions and growth areas",
  "valueAlignment": [
    { "value": "Pioneering Spirit", "evidence": "specific behavior from notes", "rating": "Exceeding" | "Strong" | "Developing" },
    { "value": "Courage", "evidence": "...", "rating": "Exceeding" | "Strong" | "Developing" },
    { "value": "Fairness", "evidence": "...", "rating": "Exceeding" | "Strong" | "Developing" },
    { "value": "Closeness", "evidence": "...", "rating": "Exceeding" | "Strong" | "Developing" }
  ],
  "biasCheckFlags": [
    { "originalPhrase": "exact vague/subjective phrase from manager notes", "risk": "why it may introduce bias or ambiguity", "objectiveRewrite": "behavior-based alternative" }
  ],
  "smartGoals": [
    { "goal": "Specific & achievable goal", "metric": "Measurable KPI", "timeline": "e.g. Q2 2027" }
  ],
  "coachingQuestions": ["Open 1-on-1 question 1", "Open 1-on-1 question 2", "Open 1-on-1 question 3"]
}`;

export async function POST(request: NextRequest) {
  const startAll = Date.now();
  try {
    const body = await request.json();
    const rawNotes = String(body?.managerNotes || "").trim();
    const employeeRole = String(body?.employeeRole || "Team Member").trim();
    if (!rawNotes) {
      return NextResponse.json({ error: "Please enter manager notes first." }, { status: 400 });
    }

    const pii = redactPii(rawNotes);
    const res = await callGemini(
      PERF_SYSTEM_PROMPT,
      JSON.stringify({ employeeRole, managerNotes: pii.sanitized }, null, 2),
      { jsonMode: true, temperature: 0.25 }
    );
    const parsed = JSON.parse(res.data);

    const out: PerformanceReviewOutput = {
      executiveSummary: String(parsed.executiveSummary || ""),
      valueAlignment: Array.isArray(parsed.valueAlignment) ? parsed.valueAlignment : [],
      biasCheckFlags: Array.isArray(parsed.biasCheckFlags) ? parsed.biasCheckFlags : [],
      smartGoals: Array.isArray(parsed.smartGoals) ? parsed.smartGoals : [],
      coachingQuestions: Array.isArray(parsed.coachingQuestions) ? parsed.coachingQuestions : [],
      piiRedactions: pii.redactionCount,
      modelUsed: res.modelUsed,
      latencyMs: Date.now() - startAll,
    };

    return NextResponse.json(out);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Performance Copilot failed." },
      { status: 500 }
    );
  }
}

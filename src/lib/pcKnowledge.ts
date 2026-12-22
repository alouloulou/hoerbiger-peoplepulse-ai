import type { PolicyDoc, RetrievedPolicyChunk } from "@/types/people";

export function chunkPolicyText(text: string, maxChars = 420): string[] {
  const clean = text.replace(/\r\n/g, "\n").trim();
  if (!clean) return [];
  const paras = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let cur = "";
  for (const p of paras) {
    if ((cur + "\n\n" + p).length <= maxChars) {
      cur = cur ? `${cur}\n\n${p}` : p;
    } else {
      if (cur) chunks.push(cur);
      cur = p.length <= maxChars ? p : p.slice(0, maxChars);
    }
  }
  if (cur) chunks.push(cur);
  return chunks;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9äöüß\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

export function retrievePolicyChunks(
  query: string,
  docs: PolicyDoc[],
  topK = 3
): RetrievedPolicyChunk[] {
  const all: { docId: string; docTitle: string; chunkIndex: number; snippet: string; tokens: string[] }[] = [];
  for (const d of docs) {
    chunkPolicyText(d.content).forEach((snippet, idx) => {
      all.push({
        docId: d.id,
        docTitle: d.title,
        chunkIndex: idx + 1,
        snippet,
        tokens: tokenize(`${d.title} ${d.topic} ${snippet}`),
      });
    });
  }
  if (all.length === 0) return [];

  const qTokens = tokenize(query);
  const df = new Map<string, number>();
  all.forEach((ch) => new Set(ch.tokens).forEach((t) => df.set(t, (df.get(t) || 0) + 1)));
  const N = all.length;

  const qTf = new Map<string, number>();
  qTokens.forEach((t) => qTf.set(t, (qTf.get(t) || 0) + 1));
  const qVec = new Map<string, number>();
  let qNormSq = 0;
  qTf.forEach((f, t) => {
    const idf = Math.log((N + 1) / ((df.get(t) || 0) + 1)) + 1;
    const w = (1 + Math.log(f)) * idf;
    qVec.set(t, w);
    qNormSq += w * w;
  });
  const qNorm = Math.sqrt(qNormSq) || 1;

  const scored = all.map((ch) => {
    const cTf = new Map<string, number>();
    ch.tokens.forEach((t) => cTf.set(t, (cTf.get(t) || 0) + 1));
    let dot = 0;
    let cNormSq = 0;
    cTf.forEach((f, t) => {
      const idf = Math.log((N + 1) / ((df.get(t) || 0) + 1)) + 1;
      const w = (1 + Math.log(f)) * idf;
      cNormSq += w * w;
      const qw = qVec.get(t);
      if (qw) dot += w * qw;
    });
    return {
      docId: ch.docId,
      docTitle: ch.docTitle,
      chunkIndex: ch.chunkIndex,
      snippet: ch.snippet,
      similarityScore: Number((dot / (qNorm * (Math.sqrt(cNormSq) || 1))).toFixed(3)),
    };
  });

  scored.sort((a, b) => b.similarityScore - a.similarityScore);
  return scored.slice(0, topK);
}

export const INITIAL_PC_POLICIES: PolicyDoc[] = [
  {
    id: "PC-01",
    title: "Global Compression Onboarding & Buddy Program Guide (Illustrative)",
    topic: "Onboarding",
    chunkCount: 2,
    isIllustrative: true,
    content: `ILLUSTRATIVE SAMPLE P&C GUIDE — NOT AN OFFICIAL HOERBIGER INTERNAL POLICY.
Every new hire in the Global Compression division receives a structured 90-day onboarding journey led jointly by their line manager, a peer buddy, and People & Culture.

Key Milestones:
- Pre-boarding (Day -14): IT laptop provisioning, Microsoft 365 SSO setup, and local payroll/tax document checklist (e.g., Austrian Meldezettel & e-Card for Vienna; W-4/I-9 for USA; Steuer-ID for Germany).
- Days 1–30: Welcome Day, safety & compliance briefings, buddy check-ins, and shadowing core workflows.
- Day 60 & Day 90: Formal feedback check-in with manager and P&C partner to confirm role clarity and development goals.`,
  },
  {
    id: "PC-02",
    title: "Hybrid Work, Flexible Hours & International Travel Policy (Illustrative)",
    topic: "Hybrid & Mobility",
    chunkCount: 2,
    isIllustrative: true,
    content: `ILLUSTRATIVE SAMPLE P&C GUIDE — NOT AN OFFICIAL HOERBIGER INTERNAL POLICY.
Office-based roles in Vienna and European hubs operate on a hybrid model (typically up to 2–3 remote days per week coordinated with team presence days and core collaboration hours 09:30–15:00 CET).

Global Collaboration & Travel:
- Roles supporting global teams may involve ~10% international travel across European, North American, and Asian sites.
- Cross-border remote work (workation within the EU) requires advance manager and P&C approval at least 2 weeks prior to verify social security (A1 certificate) and tax compliance.`,
  },
  {
    id: "PC-03",
    title: "Annual Performance Dialogue & Core Values Framework (Illustrative)",
    topic: "Performance",
    chunkCount: 2,
    isIllustrative: true,
    content: `ILLUSTRATIVE SAMPLE P&C GUIDE — NOT AN OFFICIAL HOERBIGER INTERNAL POLICY.
Annual performance dialogues evaluate both measurable business impact (SMART goals) and alignment with four core cultural values: Pioneering Spirit, Courage, Fairness, and Closeness.

Fairness & Bias Prevention Guidelines:
- Managers must ground feedback in specific observed behaviors and measurable outcomes rather than personality labels (avoid vague words like "too quiet", "emotional", or "not a culture fit").
- Mid-year check-ins in Q3 ensure no surprises at year-end and keep individual development plans active.`,
  },
  {
    id: "PC-04",
    title: "Learning, Upskilling & AI Enablement Guidelines (Illustrative)",
    topic: "Learning",
    chunkCount: 2,
    isIllustrative: true,
    content: `ILLUSTRATIVE SAMPLE P&C GUIDE — NOT AN OFFICIAL HOERBIGER INTERNAL POLICY.
Employees are encouraged to invest in continuous learning, including language courses (German/English), project management certifications, and practical AI literacy workshops.

Training Requests:
- Standard online courses and internal academy modules can be approved directly by the line manager.
- External conferences or certifications above EUR 1,500 require P&C budget sign-off during quarterly planning.`,
  },
  {
    id: "PC-05",
    title: "GDPR Employee Data Privacy & Responsible AI in P&C (Illustrative)",
    topic: "GDPR & AI",
    chunkCount: 2,
    isIllustrative: true,
    content: `ILLUSTRATIVE SAMPLE P&C GUIDE — NOT AN OFFICIAL HOERBIGER INTERNAL POLICY.
Under GDPR and the EU AI Act, AI tools used in People & Culture must act strictly as human-assisted drafting and analytics aids—never making automated hiring, promotion, or termination decisions.

Mandatory Safeguards:
- Redact personal identifiers (emails, phone numbers, IBANs, full employee IDs) before sending text to external cloud LLMs.
- Always require human manager or P&C review before finalizing performance reviews, policy replies, or workforce reports.`,
  },
];

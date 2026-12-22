export interface PolicyDoc {
  id: string;
  title: string;
  topic: "Onboarding" | "Hybrid & Mobility" | "Performance" | "Learning" | "GDPR & AI";
  content: string;
  chunkCount: number;
  isIllustrative: boolean;
}

export interface RetrievedPolicyChunk {
  docId: string;
  docTitle: string;
  chunkIndex: number;
  snippet: string;
  similarityScore: number;
}

export interface OnboardingPlanOutput {
  role: string;
  country: string;
  welcomeEmailSubject: string;
  welcomeEmailBody: string;
  day1to30: string[];
  day31to60: string[];
  day61to90: string[];
  countrySpecificChecklist: string[];
  citations: { docId: string; docTitle: string; reason: string }[];
  modelUsed: string;
  latencyMs: number;
}

export interface PerformanceReviewOutput {
  executiveSummary: string;
  valueAlignment: {
    value: "Pioneering Spirit" | "Courage" | "Fairness" | "Closeness";
    evidence: string;
    rating: "Exceeding" | "Strong" | "Developing";
  }[];
  biasCheckFlags: { originalPhrase: string; risk: string; objectiveRewrite: string }[];
  smartGoals: { goal: string; metric: string; timeline: string }[];
  coachingQuestions: string[];
  piiRedactions: number;
  modelUsed: string;
  latencyMs: number;
}

export interface WorkforceRow {
  country: string;
  department: string;
  headcount: number;
  openRoles: number;
  voluntaryExitsYtd: number;
  avgTimeToHireDays: number;
  engagementScore: number; // 0-100
}

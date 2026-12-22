import type { WorkforceRow } from "@/types/people";

export const INITIAL_WORKFORCE_DATA: WorkforceRow[] = [
  { country: "Austria (Vienna)", department: "Compression Engineering", headcount: 245, openRoles: 14, voluntaryExitsYtd: 9, avgTimeToHireDays: 44, engagementScore: 81 },
  { country: "Austria (Vienna)", department: "Manufacturing Ops", headcount: 310, openRoles: 11, voluntaryExitsYtd: 14, avgTimeToHireDays: 38, engagementScore: 76 },
  { country: "Austria (Vienna)", department: "People & Culture", headcount: 38, openRoles: 3, voluntaryExitsYtd: 2, avgTimeToHireDays: 35, engagementScore: 86 },
  { country: "Germany", department: "Compression Engineering", headcount: 190, openRoles: 12, voluntaryExitsYtd: 11, avgTimeToHireDays: 52, engagementScore: 78 },
  { country: "Germany", department: "Field Service", headcount: 140, openRoles: 9, voluntaryExitsYtd: 13, avgTimeToHireDays: 49, engagementScore: 72 },
  { country: "USA", department: "Field Service", headcount: 220, openRoles: 18, voluntaryExitsYtd: 29, avgTimeToHireDays: 41, engagementScore: 69 },
  { country: "USA", department: "Sales & PM", headcount: 115, openRoles: 6, voluntaryExitsYtd: 11, avgTimeToHireDays: 39, engagementScore: 75 },
  { country: "Poland", department: "Manufacturing Ops", headcount: 280, openRoles: 15, voluntaryExitsYtd: 19, avgTimeToHireDays: 33, engagementScore: 79 },
  { country: "China", department: "Compression Engineering", headcount: 165, openRoles: 10, voluntaryExitsYtd: 12, avgTimeToHireDays: 36, engagementScore: 80 },
  { country: "China", department: "Manufacturing Ops", headcount: 240, openRoles: 8, voluntaryExitsYtd: 15, avgTimeToHireDays: 31, engagementScore: 77 },
];

export interface WorkforceSummary {
  totalHeadcount: number;
  totalOpenRoles: number;
  totalExits: number;
  overallAttritionPct: number;
  avgTimeToHireDays: number;
  avgEngagement: number;
  byCountry: {
    country: string;
    headcount: number;
    openRoles: number;
    exits: number;
    attritionPct: number;
    avgEngagement: number;
  }[];
  byDepartment: {
    department: string;
    headcount: number;
    openRoles: number;
    attritionPct: number;
  }[];
}

export function summarizeWorkforce(rows: WorkforceRow[]): WorkforceSummary {
  const totalHeadcount = rows.reduce((a, r) => a + r.headcount, 0);
  const totalOpenRoles = rows.reduce((a, r) => a + r.openRoles, 0);
  const totalExits = rows.reduce((a, r) => a + r.voluntaryExitsYtd, 0);
  const overallAttritionPct = totalHeadcount
    ? Number(((totalExits / totalHeadcount) * 100).toFixed(1))
    : 0;
  const avgTimeToHireDays = rows.length
    ? Math.round(rows.reduce((a, r) => a + r.avgTimeToHireDays, 0) / rows.length)
    : 0;
  const avgEngagement = rows.length
    ? Math.round(rows.reduce((a, r) => a + r.engagementScore, 0) / rows.length)
    : 0;

  const countryMap = new Map<string, { hc: number; open: number; exits: number; engSum: number; cnt: number }>();
  const deptMap = new Map<string, { hc: number; open: number; exits: number }>();

  for (const r of rows) {
    const c = countryMap.get(r.country) || { hc: 0, open: 0, exits: 0, engSum: 0, cnt: 0 };
    c.hc += r.headcount;
    c.open += r.openRoles;
    c.exits += r.voluntaryExitsYtd;
    c.engSum += r.engagementScore;
    c.cnt += 1;
    countryMap.set(r.country, c);

    const d = deptMap.get(r.department) || { hc: 0, open: 0, exits: 0 };
    d.hc += r.headcount;
    d.open += r.openRoles;
    d.exits += r.voluntaryExitsYtd;
    deptMap.set(r.department, d);
  }

  const byCountry = Array.from(countryMap.entries())
    .map(([country, v]) => ({
      country,
      headcount: v.hc,
      openRoles: v.open,
      exits: v.exits,
      attritionPct: v.hc ? Number(((v.exits / v.hc) * 100).toFixed(1)) : 0,
      avgEngagement: Math.round(v.engSum / v.cnt),
    }))
    .sort((a, b) => b.headcount - a.headcount);

  const byDepartment = Array.from(deptMap.entries())
    .map(([department, v]) => ({
      department,
      headcount: v.hc,
      openRoles: v.open,
      attritionPct: v.hc ? Number(((v.exits / v.hc) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.attritionPct - a.attritionPct);

  return {
    totalHeadcount,
    totalOpenRoles,
    totalExits,
    overallAttritionPct,
    avgTimeToHireDays,
    avgEngagement,
    byCountry,
    byDepartment,
  };
}

export function parseWorkforceCsv(csvText: string): WorkforceRow[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const rows: WorkforceRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split(",").map((p) => p.trim());
    if (parts.length < 5) continue;
    const headcount = Number(parts[2]) || 0;
    if (headcount <= 0) continue;
    rows.push({
      country: parts[0],
      department: parts[1],
      headcount,
      openRoles: Number(parts[3]) || 0,
      voluntaryExitsYtd: Number(parts[4]) || 0,
      avgTimeToHireDays: Number(parts[5]) || 40,
      engagementScore: Number(parts[6]) || 78,
    });
  }
  return rows;
}

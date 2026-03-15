/* ─── Static portfolio-level data for the My Brokers page ─── */

export interface MbBroker {
  name: string; agency: string; market: string; grade: string;
  tier: string; stage: string; risk: string; riskClass: string; perfVsNorm: string;
  submitted: number; issued: number; target: number;
  bob: number; bobYoy: number; retention: number; newSales: number; bop: number;
  volLapses: number; rapidLapses: number; lastContact: number; confidence: string;
  hasSignal: boolean;
}

export const MB_BROKERS: MbBroker[] = [
  { name:'Marcus Reid', agency:'Bay Area Insurance Group', market:'Bay Area', grade:'D', tier:'High', stage:'At Risk', risk:'Urgent', riskClass:'urgent', perfVsNorm:'Below', submitted:22, issued:14, target:23, bob:482, bobYoy:-12.3, retention:390, newSales:92, bop:520, volLapses:38, rapidLapses:12, lastContact:19, confidence:'High', hasSignal:true },
  { name:'Sandra Okafor', agency:'Pacific Coast Brokers', market:'Los Angeles', grade:'C', tier:'Mid', stage:'Stable', risk:'Watch', riskClass:'watch', perfVsNorm:'Below', submitted:18, issued:9, target:12, bob:215, bobYoy:-4.1, retention:178, newSales:37, bop:230, volLapses:15, rapidLapses:4, lastContact:14, confidence:'High', hasSignal:true },
  { name:'James Wu', agency:'Golden Gate Associates', market:'Bay Area', grade:'B', tier:'High', stage:'Growing', risk:'Watch', riskClass:'watch', perfVsNorm:'On Track', submitted:30, issued:19, target:20, bob:610, bobYoy:8.7, retention:285, newSales:325, bop:560, volLapses:22, rapidLapses:5, lastContact:11, confidence:'High', hasSignal:true },
  { name:'Priya Nair', agency:'Nair Financial Group', market:'San Diego', grade:'A', tier:'High', stage:'Growing', risk:'Low', riskClass:'low', perfVsNorm:'Above', submitted:35, issued:28, target:24, bob:834, bobYoy:15.2, retention:380, newSales:454, bop:780, volLapses:18, rapidLapses:3, lastContact:5, confidence:'High', hasSignal:false },
  { name:'Tom Whitfield', agency:'Whitfield and Associates', market:'Sacramento', grade:'C', tier:'Mid', stage:'Onboarding', risk:'Watch', riskClass:'watch', perfVsNorm:'Below', submitted:10, issued:3, target:8, bob:38, bobYoy:0, retention:0, newSales:38, bop:0, volLapses:0, rapidLapses:0, lastContact:21, confidence:'Low', hasSignal:true },
  { name:'Dana Park', agency:'Park Insurance', market:'Los Angeles', grade:'B', tier:'Mid', stage:'Growing', risk:'Low', riskClass:'low', perfVsNorm:'On Track', submitted:20, issued:14, target:14, bob:347, bobYoy:6.4, retention:152, newSales:195, bop:320, volLapses:12, rapidLapses:2, lastContact:8, confidence:'Medium', hasSignal:false },
  { name:'Carlos Mendez', agency:'Mendez Group', market:'San Diego', grade:'F', tier:'Emerging', stage:'At Risk', risk:'Urgent', riskClass:'urgent', perfVsNorm:'Below', submitted:4, issued:1, target:6, bob:24, bobYoy:-28.6, retention:21, newSales:3, bop:35, volLapses:11, rapidLapses:4, lastContact:31, confidence:'Low', hasSignal:true },
  { name:'Aisha Thompson', agency:'Thompson Brokers', market:'Bay Area', grade:'B', tier:'Mid', stage:'Stable', risk:'Low', riskClass:'low', perfVsNorm:'On Track', submitted:16, issued:11, target:12, bob:289, bobYoy:2.1, retention:245, newSales:44, bop:280, volLapses:8, rapidLapses:1, lastContact:9, confidence:'High', hasSignal:false },
];

export const MARKETS = ['All Markets', 'Bay Area', 'Los Angeles', 'San Diego', 'Sacramento'];
export const STAGES  = ['All Stages', 'Growing', 'Stable', 'At Risk', 'Onboarding'];
export const RISKS   = ['All Risk Levels', 'Urgent', 'Watch', 'Low'];

export const PERF_OVERVIEW = {
  issuedToDate: 558, target: 600, attPct: 93,
  submissionsToDate: 1214,
  issuedToGoalRate: 93, goalTarget: 100,
  yoyIssuedGrowth: -4.0, yoyActiveBrokerChange: 3.2,
};

export const HEALTH_TREND = {
  weeks: ['W1','W2','W3','W4','W5','W6','W7','W8','W9','W10','W11','W12'] as const,
  scores: [82,81,83,80,79,78,77,78,76,77,76,76],
  marketFlags: [null,null,null,'Rate increase',null,null,null,null,'Competitor promo',null,null,null] as (string | null)[],
};

export const AEP_YEARLY = {
  labels: ['AEP 24','AEP 25','AEP 26'],
  issued: [498, 581, 558],
  targets: [520, 560, 600],
  submissions: [1020, 1180, 1214],
};

export const AEP_WEEKLY = {
  weeks: ['Wk 1','Wk 2','Wk 3','Wk 4','Wk 5','Wk 6','Wk 7','Wk 8'],
  aep24: [28, 52, 78, 85, 72, 68, 62, 53],
  aep25: [35, 61, 92, 98, 88, 82, 71, 54],
  aep26: [32, 58, 88, 94, 84, 78, 72, 52],
  goals: [38, 68, 85, 90, 82, 78, 72, 55],
};

export const AEP_PRODUCT_MIX: Record<string, { total: number; MA: number; MAPD: number; DSNP: number; CSNP: number }> = {
  'AEP 24': { total: 498, MA: 280, MAPD: 108, DSNP: 82, CSNP: 28 },
  'AEP 25': { total: 581, MA: 312, MAPD: 140, DSNP: 96, CSNP: 33 },
  'AEP 26': { total: 558, MA: 295, MAPD: 138, DSNP: 92, CSNP: 33 },
};

export const MARKET_PERF = [
  { market:'Bay Area',     issued:198, target:210, att:94, vsLastAep:'+8%', yoy:'-2%' },
  { market:'Los Angeles',  issued:152, target:170, att:89, vsLastAep:'-5%', yoy:'-7%' },
  { market:'San Diego',    issued:124, target:130, att:95, vsLastAep:'+3%', yoy:'+1%' },
  { market:'Sacramento',   issued:84,  target:90,  att:93, vsLastAep:'-1%', yoy:'-8%' },
];

export const TIER_PERF = [
  { tier:'High',     count:42,   issued:348, pctTotal:'62%', yoy:'-2%' },
  { tier:'Mid',      count:156,  issued:168, pctTotal:'30%', yoy:'-5%' },
  { tier:'Emerging', count:1049, issued:42,  pctTotal:'8%',  yoy:'-12%' },
];

export const STAGE_PERF = [
  { stage:'Growing',    issued:268, yoyChange:'+6%',  note:'Growing brokers drove 48% of AEP 26 issued sales — acceleration continued from AEP 25' },
  { stage:'Stable',     issued:198, yoyChange:'-3%',  note:'Slight volume contraction — 12 Stable brokers showed declining engagement during AEP 26' },
  { stage:'At Risk',    issued:62,  yoyChange:'-28%', note:'Largest production loss — 5 At Risk brokers stopped submitting mid-AEP, costing ~40 issued sales' },
  { stage:'Onboarding', issued:30,  yoyChange:'+50%', note:'Strong cohort — new broker ramp during AEP 26 exceeded historical average by 35%' },
];

export const TARGET_DATA = {
  issuedToDate: 558, target: 600, daysRemaining: 0, daysElapsed: 54,
  dailyRate: 10.3, projectedPace: 558,
  gapToGoal: 42, realisticProjected: 558, remainingGap: 42,
};

export const BROKER_ATTAINMENT = [
  { name:'Priya Nair',        issued:42, target:40, att:105, pending:0, proj:42, status:'On Track' as const },
  { name:'James Wu',          issued:32, target:34, att:94,  pending:0, proj:32, status:'At Risk' as const },
  { name:'Dana Park',         issued:22, target:24, att:92,  pending:0, proj:22, status:'At Risk' as const },
  { name:'Aisha Thompson',    issued:18, target:20, att:90,  pending:0, proj:18, status:'At Risk' as const },
  { name:'Sandra Okafor',     issued:14, target:18, att:78,  pending:0, proj:14, status:'Behind' as const },
  { name:'Tom Whitfield',     issued:5,  target:12, att:42,  pending:0, proj:5,  status:'Behind' as const },
  { name:'Marcus Reid',       issued:21, target:38, att:55,  pending:0, proj:21, status:'Behind' as const },
  { name:'Carlos Mendez',     issued:2,  target:10, att:20,  pending:0, proj:2,  status:'Behind' as const },
];

export const AT_RISK_BROKERS = [
  { name:'Marcus Reid',   gap:17, lastContact:'19 days ago', action:'Schedule in-person visit — review AEP 26 performance and plan AEP 27 strategy' },
  { name:'Carlos Mendez', gap:8,  lastContact:'31 days ago', action:'Immediate outreach — broker disengaged during AEP 26, risk of full churn' },
  { name:'Tom Whitfield',  gap:7,  lastContact:'21 days ago', action:'Onboarding review — assess readiness for AEP 27 ramp' },
];

export const AEP_TREND_GEO = [
  { geo:'Bay Area',    aep24:180, aep25:202, aep26:198, yoy2526:'-2%',  yoy2425:'+12%' },
  { geo:'Los Angeles', aep24:140, aep25:164, aep26:152, yoy2526:'-7%',  yoy2425:'+17%' },
  { geo:'San Diego',   aep24:108, aep25:123, aep26:124, yoy2526:'+1%',  yoy2425:'+14%' },
  { geo:'Sacramento',  aep24:70,  aep25:92,  aep26:84,  yoy2526:'-9%',  yoy2425:'+31%' },
];

export const AEP_TREND_TIER = [
  { tier:'High',     aep24:310, aep25:356, aep26:348, yoy2526:'-2%',  yoy2425:'+15%' },
  { tier:'Mid',      aep24:148, aep25:177, aep26:168, yoy2526:'-5%',  yoy2425:'+20%' },
  { tier:'Emerging', aep24:40,  aep25:48,  aep26:42,  yoy2526:'-13%', yoy2425:'+20%' },
];

export const AEP_TREND_STAGE = [
  { stage:'Growing',    aep24:218, aep25:253, aep26:268, yoy2526:'+6%',   yoy2425:'+16%' },
  { stage:'Stable',     aep24:188, aep25:204, aep26:198, yoy2526:'-3%',   yoy2425:'+9%' },
  { stage:'At Risk',    aep24:72,  aep25:86,  aep26:62,  yoy2526:'-28%',  yoy2425:'+19%' },
  { stage:'Onboarding', aep24:20,  aep25:38,  aep26:30,  yoy2526:'-21%',  yoy2425:'+90%' },
];

export interface DrawerBrokerData {
  name: string; agency: string; grade: string; gradeScore: number;
  evidence: string; upgrade: string;
  spider: Record<string, number>; peerBenchmark: Record<string, number>;
  levers: { name: string; effort: string; impact: number; axes: Record<string, number> }[];
  products: { name: string; submitted: number; issued: number; pct: string; vs: string }[];
  history: { daysAgo: number; type: string; duration: string; initiator: string; sentiment: string; note: string }[];
  worked: string;
}

export const DRAWER_DATA: Record<string, DrawerBrokerData> = {
  'Marcus Reid': {
    name: 'Marcus Reid', agency: 'Bay Area Insurance Group', grade: 'D', gradeScore: 38,
    evidence: 'Marcus received a Grade D (score 38/100) driven by: Goal Attainment 61% (−12 pts), Submission Quality 35/100 (−18 pts), Quote-to-Bind 42% (−8 pts), Engagement 34/100 (−15 pts), Contact Recency 19 days/10-day target (−9 pts), Production Trend −38% MoM (−14 pts). Two critical signals — issued sales decline and portal inactivity — are compounding.',
    upgrade: 'To reach Grade C (score 50), Marcus needs +12 points. The highest-impact path: increase contact frequency (+8), introduce MAPD product line (+6). Combined these exceed the threshold by +2 points, providing a buffer.',
    spider: { goalAttainment: 40, submissionQuality: 35, quoteToBind: 42, engagement: 34, contactRecency: 25, productionTrend: 20 },
    peerBenchmark: { goalAttainment: 70, submissionQuality: 65, quoteToBind: 60, engagement: 68, contactRecency: 75, productionTrend: 55 },
    levers: [
      { name: 'Increase contact frequency to weekly', effort: 'Low', impact: 8, axes: { contactRecency: 65, engagement: 58 } },
      { name: 'Introduce MAPD product line', effort: 'Medium', impact: 6, axes: { submissionQuality: 55, productionTrend: 42 } },
      { name: 'Joint SL call on competitive threat', effort: 'Low', impact: 5, axes: { goalAttainment: 58 } },
    ],
    products: [
      { name: 'MA', submitted: 16, issued: 10, pct: '71%', vs: 'Below' },
      { name: 'MAPD', submitted: 1, issued: 0, pct: '0%', vs: 'Below' },
      { name: 'DSNP', submitted: 5, issued: 4, pct: '29%', vs: 'At' },
      { name: 'CSNP', submitted: 0, issued: 0, pct: '0%', vs: 'Below' },
    ],
    history: [
      { daysAgo: 19, type: 'Phone Call', duration: '20 min', initiator: 'BM Initiated', sentiment: 'Neutral', note: 'Discussed pipeline, no commitment made' },
      { daysAgo: 34, type: 'In-Person', duration: '60 min', initiator: 'BM Initiated', sentiment: 'Positive', note: 'Reviewed Q3 targets, broker committed to 3 DSNP submissions' },
      { daysAgo: 52, type: 'Phone Call', duration: '15 min', initiator: 'Broker Initiated', sentiment: 'Neutral', note: 'General check-in' },
      { daysAgo: 71, type: 'In-Person', duration: '45 min', initiator: 'BM Initiated', sentiment: 'Positive', note: 'Onboarding review, strong start noted' },
    ],
    worked: 'In-person visits with Marcus have driven a positive result 78% of the time vs. 31% for phone calls. Recommended: schedule an in-person visit this week focused on MAPD product introduction.',
  },
  'Sandra Okafor': {
    name: 'Sandra Okafor', agency: 'Pacific Coast Brokers', grade: 'C', gradeScore: 52,
    evidence: 'Sandra scored 52/100, showing declining submission quality and DSNP production. Mid-tier risk signals are rising.',
    upgrade: 'To reach Grade B (score 65), Sandra needs +13 points. Focus on submission quality improvement (+7) and DSNP reactivation (+8).',
    spider: { goalAttainment: 55, submissionQuality: 40, quoteToBind: 50, engagement: 58, contactRecency: 55, productionTrend: 45 },
    peerBenchmark: { goalAttainment: 70, submissionQuality: 65, quoteToBind: 60, engagement: 68, contactRecency: 75, productionTrend: 55 },
    levers: [
      { name: 'Submission quality coaching', effort: 'Medium', impact: 7, axes: { submissionQuality: 62, quoteToBind: 62 } },
      { name: 'DSNP product reactivation', effort: 'Low', impact: 8, axes: { productionTrend: 60, goalAttainment: 65 } },
    ],
    products: [
      { name: 'MA', submitted: 12, issued: 6, pct: '67%', vs: 'At' },
      { name: 'MAPD', submitted: 4, issued: 2, pct: '22%', vs: 'Below' },
      { name: 'DSNP', submitted: 2, issued: 1, pct: '11%', vs: 'Below' },
      { name: 'CSNP', submitted: 0, issued: 0, pct: '0%', vs: 'Below' },
    ],
    history: [
      { daysAgo: 14, type: 'Phone Call', duration: '15 min', initiator: 'BM Initiated', sentiment: 'Neutral', note: 'Checked on DSNP pipeline' },
      { daysAgo: 30, type: 'In-Person', duration: '45 min', initiator: 'BM Initiated', sentiment: 'Positive', note: 'Reviewed submission process' },
    ],
    worked: 'Sandra responds well to structured coaching sessions. Recommended: schedule submission quality review with specific examples.',
  },
  'James Wu': {
    name: 'James Wu', agency: 'Golden Gate Associates', grade: 'B', gradeScore: 68,
    evidence: 'James is trending toward Watch risk despite a healthy pipeline. Engagement dropped 18 points in 3 weeks. Score 68/100.',
    upgrade: 'To reach Grade A (score 80), James needs +12 points. Engagement recovery (+10) and maintaining contact cadence (+5) are the best levers.',
    spider: { goalAttainment: 72, submissionQuality: 70, quoteToBind: 65, engagement: 61, contactRecency: 60, productionTrend: 68 },
    peerBenchmark: { goalAttainment: 70, submissionQuality: 65, quoteToBind: 60, engagement: 68, contactRecency: 75, productionTrend: 55 },
    levers: [
      { name: 'Re-engage with weekly check-ins', effort: 'Low', impact: 10, axes: { engagement: 78, contactRecency: 80 } },
      { name: 'Pipeline acceleration program', effort: 'Medium', impact: 5, axes: { goalAttainment: 80, productionTrend: 75 } },
    ],
    products: [
      { name: 'MA', submitted: 18, issued: 12, pct: '63%', vs: 'Above' },
      { name: 'MAPD', submitted: 8, issued: 5, pct: '26%', vs: 'At' },
      { name: 'DSNP', submitted: 3, issued: 2, pct: '11%', vs: 'At' },
      { name: 'CSNP', submitted: 1, issued: 0, pct: '0%', vs: 'Below' },
    ],
    history: [
      { daysAgo: 11, type: 'Phone Call', duration: '25 min', initiator: 'BM Initiated', sentiment: 'Positive', note: 'Discussed pipeline, broker optimistic about Q2' },
      { daysAgo: 28, type: 'In-Person', duration: '50 min', initiator: 'BM Initiated', sentiment: 'Positive', note: 'Quarterly review — strong performance noted' },
    ],
    worked: 'James responds best to data-driven discussions. Showing peer comparison data during calls increases commitment by 40%.',
  },
};

export function gradeColor(grade: string): string {
  switch (grade) {
    case 'A': return '#27ae60';
    case 'B': return '#3498db';
    case 'C': return '#f39c12';
    case 'D': return '#e67e22';
    case 'F': return '#e74c3c';
    default:  return '#7f8c9b';
  }
}

export function attainmentColor(v: number): string {
  if (v >= 90) return '#0d8a4a';
  if (v >= 60) return '#c27800';
  return '#c9233a';
}

export function yoyClass(v: string): string {
  if (v.startsWith('+')) return 'text-status-success font-semibold';
  if (v.startsWith('-')) return 'text-status-danger font-semibold';
  return 'text-ink-tertiary font-semibold';
}

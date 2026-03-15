import type {
  Broker, BM, SL, LeadEvent, Alert, DataQualityIssue,
  JourneyStage, Segment, RiskLevel, KPIWithTrend,
} from '../types';

/* ---------- helpers ---------- */

function hist(base: number, vol: number): number[] {
  const a: number[] = [];
  let v = base * (1 - vol * 2.5);
  for (let i = 0; i < 12; i++) {
    v += (Math.random() - 0.42) * vol * base;
    a.push(Math.round(v * 100) / 100);
  }
  return a;
}

function kpi(current: number, benchmark: number, wow: number, mom: number, vol = 0.07): KPIWithTrend {
  return { current, trend: { wow, mom }, benchmark, history: hist(current, vol) };
}

function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function rand(min: number, max: number) { return Math.round((min + Math.random() * (max - min)) * 10) / 10; }

/* ---------- config maps ---------- */

export const JOURNEY_STAGE_CONFIG: Record<JourneyStage, { label: string; color: string; description: string; benchmarks: { minSales: number; maxLapse: number } }> = {
  onboarding: { label: 'Onboarding',  color: '#7d3eff', description: 'New brokers completing initial training and certification.',          benchmarks: { minSales: 5,  maxLapse: 15 } },
  ramping:    { label: 'Ramping',     color: '#9370ff', description: 'Building book of business, developing consistent sales cadence.',    benchmarks: { minSales: 20, maxLapse: 12 } },
  performing: { label: 'Performing',  color: '#1a6dcc', description: 'Meeting targets consistently with solid client retention.',           benchmarks: { minSales: 45, maxLapse: 9 } },
  mature:     { label: 'Mature',      color: '#0d8a4a', description: 'Established book, focus shifts to retention and sustainable growth.', benchmarks: { minSales: 60, maxLapse: 7 } },
  declining:  { label: 'Declining',   color: '#c9233a', description: 'Metrics trending down — needs active intervention.',                 benchmarks: { minSales: 30, maxLapse: 12 } },
};

export const SEGMENT_CONFIG: Record<Segment, { label: string; color: string; bg: string; benchmarks: { brokers: number; avgNewSales: number; bookSize: number; lapses: number; rapids: number; ctms: number; grievance: number } }> = {
  A: { label: 'Segment A', color: '#6b21d6', bg: '#f5f0ff', benchmarks: { brokers: 0.5, avgNewSales: 75, bookSize: 214, lapses: 4, rapids: 2, ctms: 0, grievance: 0.1 } },
  B: { label: 'Segment B', color: '#1a6dcc', bg: '#e6f1ff', benchmarks: { brokers: 2.0, avgNewSales: 38, bookSize: 123, lapses: 6, rapids: 4, ctms: 0.015, grievance: 0.3 } },
  C: { label: 'Segment C', color: '#0c7faa', bg: '#e6f6fc', benchmarks: { brokers: 4.0, avgNewSales: 20, bookSize: 72,  lapses: 9, rapids: 5, ctms: 0.047, grievance: 0.3 } },
  D: { label: 'Segment D', color: '#c27800', bg: '#fff6e5', benchmarks: { brokers: 11.6, avgNewSales: 9, bookSize: 34,  lapses: 11, rapids: 7, ctms: 0.079, grievance: 0.3 } },
  F: { label: 'Segment F', color: '#c9233a', bg: '#fde8eb', benchmarks: { brokers: 28.4, avgNewSales: 4, bookSize: 14,  lapses: 25, rapids: 20, ctms: 0.350, grievance: 0.9 } },
};

export const RISK_CONFIG: Record<RiskLevel, { label: string; color: string; bg: string; ring: string }> = {
  low:      { label: 'Low',      color: '#0d8a4a', bg: '#e8faf0', ring: 'ring-emerald-300' },
  medium:   { label: 'Medium',   color: '#c27800', bg: '#fff6e5', ring: 'ring-amber-300' },
  high:     { label: 'High',     color: '#c9233a', bg: '#fde8eb', ring: 'ring-red-300' },
  critical: { label: 'Critical', color: '#8a1525', bg: '#fdd6dc', ring: 'ring-red-500' },
};

/* ---------- names ---------- */

const FIRST = ['Sarah','Michael','Jennifer','David','Amanda','Robert','Lisa','James','Emily','Daniel','Maria','Christopher','Patricia','Andrew','Linda','William','Jessica','Thomas','Karen','Charles','Michelle','Joseph','Elizabeth','Brian','Susan','Kevin','Margaret','Jason','Dorothy','Mark','Nicole','Anthony','Stephanie','Ryan','Rebecca','Eric','Laura','Scott','Angela','Gregory','Nancy','Joshua','Donna','Kenneth','Kimberly','Timothy','Sandra','Frank','Brenda','Jeffrey','Cynthia','Raymond','Melissa','Martin','Deborah','Steven','Catherine','Gary','Sharon','Terry'];
const LAST = ['Anderson','Brooks','Chen','Davis','Edwards','Foster','Garcia','Harris','Ibrahim','Johnson','Kim','Lee','Martinez','Nelson','O\'Brien','Patel','Quinn','Rodriguez','Smith','Taylor','Underwood','Vasquez','Williams','Xavier','Young','Zhang','Adams','Baker','Clark','Dixon','Evans','Franklin','Grant','Henderson','Irwin','Jones','King','Lambert','Moore','Nash','Owens','Peters','Reeves','Shaw','Turner','Upton','Vincent','Webb','York','Zimmerman'];

const GEOS = ['Northeast', 'Southeast', 'Midwest', 'Southwest', 'West Coast', 'Mid-Atlantic'];
const AGENCIES = ['Allied Insurance Group', 'Premier Partners', 'National Brokers Inc.', 'Summit Agency', 'Apex Coverage LLC', undefined];

const STREETS = ['Main St', 'Oak Ave', 'Elm Dr', 'Market St', 'Broad St', 'Park Ave', 'Cedar Ln', 'Washington Blvd', 'Commerce Dr', 'Maple Rd', 'Pine St', 'Lake Ave', 'Ridge Rd', 'Valley Dr', 'Spring St', 'Center Ave', 'Highland Blvd', 'River Rd', 'Summit Dr', 'Willow Ln'];

interface CityEntry { city: string; state: string; zip: string; lat: number; lng: number }

const REGION_CITIES: Record<string, CityEntry[]> = {
  'Northeast': [
    { city: 'Hartford',     state: 'CT', zip: '06103', lat: 41.7658, lng: -72.6734 },
    { city: 'New York',     state: 'NY', zip: '10017', lat: 40.7528, lng: -73.9725 },
    { city: 'Boston',       state: 'MA', zip: '02110', lat: 42.3554, lng: -71.0548 },
    { city: 'Providence',   state: 'RI', zip: '02903', lat: 41.8240, lng: -71.4128 },
    { city: 'Albany',       state: 'NY', zip: '12207', lat: 42.6526, lng: -73.7562 },
    { city: 'Stamford',    state: 'CT', zip: '06901', lat: 41.0534, lng: -73.5387 },
    { city: 'Portland',    state: 'ME', zip: '04101', lat: 43.6591, lng: -70.2568 },
    { city: 'Burlington',  state: 'VT', zip: '05401', lat: 44.4759, lng: -73.2121 },
  ],
  'Mid-Atlantic': [
    { city: 'Philadelphia',  state: 'PA', zip: '19103', lat: 39.9526, lng: -75.1652 },
    { city: 'Washington',    state: 'DC', zip: '20001', lat: 38.9072, lng: -77.0369 },
    { city: 'Baltimore',     state: 'MD', zip: '21201', lat: 39.2904, lng: -76.6122 },
    { city: 'Richmond',      state: 'VA', zip: '23219', lat: 37.5407, lng: -77.4360 },
    { city: 'Pittsburgh',    state: 'PA', zip: '15222', lat: 40.4406, lng: -79.9959 },
    { city: 'Wilmington',    state: 'DE', zip: '19801', lat: 39.7391, lng: -75.5398 },
    { city: 'Arlington',     state: 'VA', zip: '22201', lat: 38.8816, lng: -77.0910 },
    { city: 'Trenton',       state: 'NJ', zip: '08608', lat: 40.2171, lng: -74.7429 },
  ],
  'Southeast': [
    { city: 'Atlanta',       state: 'GA', zip: '30303', lat: 33.7490, lng: -84.3880 },
    { city: 'Charlotte',     state: 'NC', zip: '28202', lat: 35.2271, lng: -80.8431 },
    { city: 'Nashville',     state: 'TN', zip: '37203', lat: 36.1627, lng: -86.7816 },
    { city: 'Jacksonville',  state: 'FL', zip: '32202', lat: 30.3322, lng: -81.6557 },
    { city: 'Tampa',         state: 'FL', zip: '33602', lat: 27.9506, lng: -82.4572 },
    { city: 'Raleigh',       state: 'NC', zip: '27601', lat: 35.7796, lng: -78.6382 },
    { city: 'Birmingham',    state: 'AL', zip: '35203', lat: 33.5207, lng: -86.8025 },
    { city: 'Columbia',      state: 'SC', zip: '29201', lat: 34.0007, lng: -81.0348 },
  ],
  'Midwest': [
    { city: 'Chicago',       state: 'IL', zip: '60606', lat: 41.8781, lng: -87.6298 },
    { city: 'Columbus',      state: 'OH', zip: '43215', lat: 39.9612, lng: -83.0007 },
    { city: 'Indianapolis',  state: 'IN', zip: '46204', lat: 39.7684, lng: -86.1581 },
    { city: 'Minneapolis',   state: 'MN', zip: '55401', lat: 44.9778, lng: -93.2650 },
    { city: 'Milwaukee',     state: 'WI', zip: '53202', lat: 43.0389, lng: -87.9065 },
    { city: 'Detroit',       state: 'MI', zip: '48201', lat: 42.3314, lng: -83.0458 },
    { city: 'St. Louis',     state: 'MO', zip: '63101', lat: 38.6270, lng: -90.1994 },
    { city: 'Kansas City',   state: 'MO', zip: '64106', lat: 39.0997, lng: -94.5786 },
  ],
  'Southwest': [
    { city: 'Dallas',        state: 'TX', zip: '75201', lat: 32.7767, lng: -96.7970 },
    { city: 'Houston',       state: 'TX', zip: '77002', lat: 29.7604, lng: -95.3698 },
    { city: 'Phoenix',       state: 'AZ', zip: '85004', lat: 33.4484, lng: -112.0740 },
    { city: 'San Antonio',   state: 'TX', zip: '78205', lat: 29.4241, lng: -98.4936 },
    { city: 'Austin',        state: 'TX', zip: '78701', lat: 30.2672, lng: -97.7431 },
    { city: 'Oklahoma City', state: 'OK', zip: '73102', lat: 35.4676, lng: -97.5164 },
    { city: 'Albuquerque',   state: 'NM', zip: '87102', lat: 35.0844, lng: -106.6504 },
    { city: 'Tucson',        state: 'AZ', zip: '85701', lat: 32.2226, lng: -110.9747 },
  ],
  'West Coast': [
    { city: 'Los Angeles',   state: 'CA', zip: '90017', lat: 34.0522, lng: -118.2437 },
    { city: 'San Francisco', state: 'CA', zip: '94105', lat: 37.7897, lng: -122.3972 },
    { city: 'Seattle',       state: 'WA', zip: '98101', lat: 47.6062, lng: -122.3321 },
    { city: 'Portland',      state: 'OR', zip: '97201', lat: 45.5051, lng: -122.6750 },
    { city: 'San Diego',     state: 'CA', zip: '92101', lat: 32.7157, lng: -117.1611 },
    { city: 'Denver',        state: 'CO', zip: '80202', lat: 39.7392, lng: -104.9903 },
    { city: 'Sacramento',    state: 'CA', zip: '95814', lat: 38.5816, lng: -121.4944 },
    { city: 'Las Vegas',     state: 'NV', zip: '89101', lat: 36.1699, lng: -115.1398 },
  ],
};

/* ---------- broker generation ---------- */

function riskFor(stage: JourneyStage, seg: Segment): RiskLevel {
  if (stage === 'declining' && seg === 'F' && Math.random() > 0.85) return 'critical';
  if (stage === 'declining' && Math.random() > 0.88) return 'high';
  if (seg === 'F' && Math.random() > 0.92) return 'high';
  if (seg === 'D' && Math.random() > 0.93) return 'medium';
  if (Math.random() > 0.88) return 'medium';
  return 'low';
}

const SEG_DISTRIBUTION: Segment[] = [
  ...Array(2).fill('A' as Segment),
  ...Array(5).fill('B' as Segment),
  ...Array(10).fill('C' as Segment),
  ...Array(18).fill('D' as Segment),
  ...Array(13).fill('F' as Segment),
];

export const brokers: Broker[] = Array.from({ length: 215 }, (_, i) => {
  const seg: Segment = SEG_DISTRIBUTION[i % SEG_DISTRIBUTION.length];
  const stage: JourneyStage = pick(['onboarding', 'ramping', 'performing', 'performing', 'mature', 'mature', 'declining']);
  const geo = pick(GEOS);
  const retRisk = riskFor(stage, seg);
  const salesRisk = riskFor(stage, seg);

  const bm = SEGMENT_CONFIG[seg].benchmarks;
  const baseSales = bm.avgNewSales;
  const baseBook  = bm.bookSize;
  const baseLapse = { declining: bm.lapses + 8, mature: Math.max(bm.lapses - 2, 2), performing: bm.lapses, ramping: bm.lapses + 3, onboarding: bm.lapses + 5 }[stage];

  const salesSpread = Math.max(baseSales * 0.25, 5);
  const bookSpread  = Math.max(baseBook * 0.25, 10);
  const sales = rand(baseSales - salesSpread, baseSales + salesSpread);
  const book  = rand(baseBook - bookSpread, baseBook + bookSpread);
  const lapse = rand(Math.max(baseLapse - 4, 1), baseLapse + 5);

  const cityEntry = REGION_CITIES[geo]?.[i % (REGION_CITIES[geo]?.length ?? 1)] ?? REGION_CITIES['Northeast'][0];
  const streetNum = 100 + ((i * 137 + 43) % 9900);
  const street = STREETS[i % STREETS.length];
  const jitterLat = ((i * 17 + 7) % 100 - 50) * 0.004;
  const jitterLng = ((i * 23 + 11) % 100 - 50) * 0.005;

  return {
    id: `BRK-${String(i + 1).padStart(3, '0')}`,
    name: `${FIRST[i % FIRST.length]} ${LAST[i % LAST.length]}`,
    segment: seg,
    journeyStage: stage,
    geos: [geo, ...(Math.random() > 0.75 ? [GEOS[(GEOS.indexOf(geo) + 1) % GEOS.length]] : [])],
    address: `${streetNum} ${street}`,
    city: cityEntry.city,
    state: cityEntry.state,
    zip: cityEntry.zip,
    lat: cityEntry.lat + jitterLat,
    lng: cityEntry.lng + jitterLng,
    email: `${FIRST[i % FIRST.length].toLowerCase()}.${LAST[i % LAST.length].toLowerCase().replace(/'/g, '')}@brokermail.com`,
    agencyAffiliation: pick(AGENCIES),
    hybridFlag: Math.random() > 0.72,
    productionVsRetentionFlag: pick(['production', 'balanced', 'balanced', 'retention']),
    kpis: {
      avgNewSales:   kpi(sales, baseSales, Math.round((Math.random() - 0.4) * 18), Math.round((Math.random() - 0.35) * 28)),
      bookSize:      kpi(book, baseBook,   Math.round((Math.random() - 0.3) * 8),  Math.round((Math.random() - 0.3) * 14)),
      lapseRate:     kpi(lapse, 8,         Math.round((Math.random() - 0.5) * 10), Math.round((Math.random() - 0.4) * 14), 0.11),
      rapidsRate:    kpi(rand(3, 14), 7,   Math.round((Math.random() - 0.5) * 8),  Math.round((Math.random() - 0.5) * 12)),
      ctmRate:       kpi(rand(10, 38), 20, Math.round((Math.random() - 0.5) * 10), Math.round((Math.random() - 0.4) * 14)),
      grievanceRate: kpi(rand(0.3, 3.5), 1.5, Math.round((Math.random() - 0.5) * 14), Math.round((Math.random() - 0.5) * 18), 0.14),
    },
    riskSignals: {
      retentionRisk: retRisk,
      salesLagRisk: salesRisk,
      dataQualityFlags: Math.random() > 0.72 ? ['missing_production_data', 'stale_network_info'] : Math.random() > 0.82 ? ['incomplete_profile'] : [],
      overallScore: retRisk === 'critical' ? rand(12, 28) : retRisk === 'high' ? rand(30, 48) : retRisk === 'medium' ? rand(52, 72) : rand(75, 96),
    },
    recentActivities: [
      { date: '2026-03-05', type: 'coaching',       summary: 'Quarterly review — discussed pipeline growth targets' },
      { date: '2026-02-20', type: 'email',           summary: 'Sent February lead allocation summary' },
      ...(Math.random() > 0.45 ? [{ date: '2026-02-10' as string, type: 'visit' as const, summary: 'In-person visit — reviewed book composition and retention strategy' }] : []),
      ...(Math.random() > 0.65 ? [{ date: '2026-01-28' as string, type: 'call' as const, summary: 'Check-in call after January enrollment period' }] : []),
    ],
    recommendedActions: [
      ...(salesRisk !== 'low' ? [{ id: `A-${i}-1`, title: 'Schedule Coaching Call', description: 'Sales metrics trending down — review lead follow-up cadence and conversion approach.', reasonCodes: ['SALES_LAG', 'LOW_CONVERSION'], priority: 'high' as const, type: 'coaching' as const }] : []),
      ...(retRisk === 'high' || retRisk === 'critical' ? [{ id: `A-${i}-2`, title: 'Proactive Retention Outreach', description: 'Lapse rate trending up — engage on book quality and client retention strategies.', reasonCodes: ['LAPSE_UP', 'RETENTION_RISK'], priority: 'high' as const, type: 'outreach' as const }] : []),
      { id: `A-${i}-3`, title: 'Review Lead Allocation', description: 'Ensure lead volume aligns with capacity and performance tier.', reasonCodes: ['PERIODIC_REVIEW'], priority: 'medium' as const, type: 'lead_review' as const },
    ],
    coachingPrompts: [
      ...(salesRisk !== 'low' ? [{ topic: 'Sales Pipeline', prompt: 'Ask about their current lead follow-up process — conversion has dropped recently.', supportingData: `New sales down ${Math.round(Math.random() * 22 + 6)}% MoM`, sentiment: 'concern' as const }] : [{ topic: 'Sales Momentum', prompt: 'Acknowledge strong sales performance and discuss how to sustain the pace.', supportingData: 'Consistently above benchmark for 6+ weeks', sentiment: 'positive' as const }]),
      { topic: 'Client Retention', prompt: lapse > 10 ? 'Explore what\'s driving higher lapses — client satisfaction? product fit? servicing gaps?' : 'Retention looks solid — what practices are working that we could share across the team?', supportingData: `Lapse rate: ${lapse.toFixed(1)}% (benchmark: 8%)`, sentiment: lapse > 10 ? 'concern' : 'positive' },
      { topic: 'Growth Plan', prompt: 'What does their 90-day pipeline look like? Any planned events or campaigns?', supportingData: 'Review upcoming lead / event allocations', sentiment: 'action' as const },
    ],
    priorityScore: Math.round(
      (retRisk === 'critical' ? 38 : retRisk === 'high' ? 28 : retRisk === 'medium' ? 14 : 4) +
      (salesRisk === 'critical' ? 33 : salesRisk === 'high' ? 23 : salesRisk === 'medium' ? 11 : 3) +
      (stage === 'declining' ? 16 : stage === 'ramping' ? 10 : 5) +
      Math.random() * 12
    ),
    lastContactDate: `2026-0${Math.floor(Math.random() * 2) + 1}-${String(Math.floor(Math.random() * 28) + 1).padStart(2, '0')}`,
    bmId: `BM-${String(Math.floor(i / 12) + 1).padStart(3, '0')}`,
  };
});

/* ---------- BMs ---------- */

const BM_DEFS: { name: string; territory: string; region: string; benchmarks: BM['benchmarks']; performanceScore: number }[] = [
  { name: 'Rachel Thompson', territory: 'Northeast-A',    region: 'Northeast',    benchmarks: { avgNewSales: 55, bookSize: 600, lapseRate: 8,   rapidsRate: 7,   ctmRate: 20, grievanceRate: 1.5 }, performanceScore: 82 },
  { name: 'Marcus Williams', territory: 'Southeast-B',    region: 'Southeast',    benchmarks: { avgNewSales: 50, bookSize: 550, lapseRate: 9,   rapidsRate: 6.5, ctmRate: 18, grievanceRate: 1.8 }, performanceScore: 71 },
  { name: 'Priya Gupta',     territory: 'Midwest-C',      region: 'Midwest',      benchmarks: { avgNewSales: 48, bookSize: 500, lapseRate: 8.5, rapidsRate: 7,   ctmRate: 19, grievanceRate: 1.6 }, performanceScore: 88 },
  { name: 'Tyler Johnson',   territory: 'West Coast-D',   region: 'West Coast',   benchmarks: { avgNewSales: 52, bookSize: 580, lapseRate: 7.5, rapidsRate: 7.5, ctmRate: 22, grievanceRate: 1.3 }, performanceScore: 64 },
  { name: 'Nina Kowalski',   territory: 'Mid-Atlantic-E', region: 'Mid-Atlantic', benchmarks: { avgNewSales: 53, bookSize: 570, lapseRate: 8,   rapidsRate: 6.8, ctmRate: 21, grievanceRate: 1.4 }, performanceScore: 77 },
  { name: 'Derek Okafor',    territory: 'Southwest-F',    region: 'Southwest',    benchmarks: { avgNewSales: 47, bookSize: 480, lapseRate: 9.5, rapidsRate: 6,   ctmRate: 17, grievanceRate: 2.0 }, performanceScore: 58 },
  { name: 'Angela Pierce',   territory: 'Northeast-B',    region: 'Northeast',    benchmarks: { avgNewSales: 54, bookSize: 590, lapseRate: 7.8, rapidsRate: 6.5, ctmRate: 19, grievanceRate: 1.4 }, performanceScore: 79 },
  { name: 'Jordan Blake',    territory: 'Southeast-C',    region: 'Southeast',    benchmarks: { avgNewSales: 49, bookSize: 530, lapseRate: 8.8, rapidsRate: 7.2, ctmRate: 20, grievanceRate: 1.7 }, performanceScore: 73 },
  { name: 'Samira Hassan',   territory: 'Midwest-D',      region: 'Midwest',      benchmarks: { avgNewSales: 50, bookSize: 520, lapseRate: 8.2, rapidsRate: 6.8, ctmRate: 18, grievanceRate: 1.5 }, performanceScore: 85 },
  { name: 'Victor Cruz',     territory: 'West Coast-E',   region: 'West Coast',   benchmarks: { avgNewSales: 51, bookSize: 560, lapseRate: 8,   rapidsRate: 7,   ctmRate: 21, grievanceRate: 1.6 }, performanceScore: 68 },
  { name: 'Lisa Nakamura',   territory: 'Mid-Atlantic-F', region: 'Mid-Atlantic', benchmarks: { avgNewSales: 52, bookSize: 575, lapseRate: 7.6, rapidsRate: 7.3, ctmRate: 20, grievanceRate: 1.3 }, performanceScore: 81 },
  { name: 'Brian Holloway',  territory: 'Southwest-A',    region: 'Southwest',    benchmarks: { avgNewSales: 48, bookSize: 490, lapseRate: 9.2, rapidsRate: 6.2, ctmRate: 17, grievanceRate: 1.9 }, performanceScore: 62 },
  { name: 'Carmen Reyes',    territory: 'Northeast-C',    region: 'Northeast',    benchmarks: { avgNewSales: 53, bookSize: 585, lapseRate: 8.1, rapidsRate: 6.9, ctmRate: 19, grievanceRate: 1.5 }, performanceScore: 76 },
  { name: 'Keith Dumont',    territory: 'Southeast-D',    region: 'Southeast',    benchmarks: { avgNewSales: 49, bookSize: 540, lapseRate: 9,   rapidsRate: 7.1, ctmRate: 18, grievanceRate: 1.7 }, performanceScore: 70 },
  { name: 'Tanya Ivanovic',  territory: 'Midwest-E',      region: 'Midwest',      benchmarks: { avgNewSales: 51, bookSize: 555, lapseRate: 8.3, rapidsRate: 6.7, ctmRate: 20, grievanceRate: 1.6 }, performanceScore: 83 },
  { name: 'Omar Farhan',     territory: 'West Coast-F',   region: 'West Coast',   benchmarks: { avgNewSales: 50, bookSize: 545, lapseRate: 8.5, rapidsRate: 7.4, ctmRate: 22, grievanceRate: 1.4 }, performanceScore: 66 },
  { name: 'Diane Prescott',  territory: 'Mid-Atlantic-A', region: 'Mid-Atlantic', benchmarks: { avgNewSales: 54, bookSize: 595, lapseRate: 7.7, rapidsRate: 6.6, ctmRate: 21, grievanceRate: 1.3 }, performanceScore: 80 },
  { name: 'Hugo Salazar',    territory: 'Southwest-B',    region: 'Southwest',    benchmarks: { avgNewSales: 46, bookSize: 470, lapseRate: 9.8, rapidsRate: 6.3, ctmRate: 16, grievanceRate: 2.1 }, performanceScore: 55 },
];

export const bms: BM[] = BM_DEFS.map((def, idx) => {
  const id = `BM-${String(idx + 1).padStart(3, '0')}`;
  const portfolioIds = brokers.filter(b => b.bmId === id).map(b => b.id);
  return { id, ...def, brokerPortfolioIds: portfolioIds, brokerCount: portfolioIds.length };
});

/* ---------- SLs ---------- */

export const sls: SL[] = [
  { id: 'SL-001', name: 'Catherine Park',  markets: ['Northeast', 'Mid-Atlantic'], bmIds: ['BM-001', 'BM-005', 'BM-007', 'BM-011', 'BM-013', 'BM-017'] },
  { id: 'SL-002', name: 'Robert Fleming',  markets: ['Southeast', 'Southwest'],    bmIds: ['BM-002', 'BM-006', 'BM-008', 'BM-012', 'BM-014', 'BM-018'] },
  { id: 'SL-003', name: 'Diana Torres',    markets: ['Midwest', 'West Coast'],     bmIds: ['BM-003', 'BM-004', 'BM-009', 'BM-010', 'BM-015', 'BM-016'] },
];

/* ---------- leads / events ---------- */

export const leads: LeadEvent[] = [
  { id: 'LE-001', type: 'lead',  name: 'Q1 Medicare Campaign Lead',      eligibilityRules: ['SEGMENT_A_OR_B', 'GEO_MATCH', 'CAPACITY_OK'],              allocatedBrokerId: 'BRK-003', allocationStatus: 'allocated',  reasonCodes: ['SEGMENT_MATCH', 'GEO_PROXIMITY', 'PERFORMANCE_TIER_1'], outcome: 'converted',   createdDate: '2026-02-15', decisionDate: '2026-02-16', geo: 'Northeast' },
  { id: 'LE-002', type: 'lead',  name: 'AEP Referral Lead',              eligibilityRules: ['ACTIVE_LICENSE', 'MIN_BOOK_SIZE_200'],                       allocatedBrokerId: 'BRK-007', allocationStatus: 'allocated',  reasonCodes: ['LICENSE_ACTIVE', 'BOOK_ABOVE_MIN', 'TRAINING_COMPLETE'], outcome: 'pending',     createdDate: '2026-03-01', decisionDate: '2026-03-02', geo: 'Southeast' },
  { id: 'LE-003', type: 'event', name: 'Spring Health Fair — Atlanta',    eligibilityRules: ['GEO_WITHIN_50MI', 'NO_COMPLIANCE_FLAGS'],                   allocatedBrokerId: 'BRK-012', allocationStatus: 'allocated',  reasonCodes: ['GEO_MATCH', 'CLEAN_COMPLIANCE', 'HIGH_EVENT_CONV'],      outcome: 'converted',   createdDate: '2026-02-20', decisionDate: '2026-02-22', geo: 'Southeast' },
  { id: 'LE-004', type: 'lead',  name: 'Digital Inbound — Medicare Supp', eligibilityRules: ['SEGMENT_A_THRU_C', 'AVAILABLE_CAPACITY'],                   allocatedBrokerId: undefined,  allocationStatus: 'pending',    reasonCodes: [],                                                        outcome: undefined,     createdDate: '2026-03-06', geo: 'Midwest' },
  { id: 'LE-005', type: 'lead',  name: 'Carrier Partner Referral',       eligibilityRules: ['CARRIER_CERTIFIED', 'GEO_MATCH'],                           allocatedBrokerId: 'BRK-015', allocationStatus: 'disputed',   reasonCodes: ['CARRIER_CERT_MATCH', 'GEO_PROXIMITY'],                   outcome: undefined,     createdDate: '2026-03-03', decisionDate: '2026-03-04', geo: 'West Coast' },
  { id: 'LE-006', type: 'event', name: 'Community Seminar — Phoenix',    eligibilityRules: ['GEO_WITHIN_30MI', 'MIN_SALES_20'],                          allocatedBrokerId: 'BRK-022', allocationStatus: 'allocated',  reasonCodes: ['GEO_MATCH', 'ABOVE_SALES_MIN', 'EVENT_HISTORY_POS'],     outcome: 'no_response', createdDate: '2026-02-25', decisionDate: '2026-02-26', geo: 'Southwest' },
  { id: 'LE-007', type: 'lead',  name: 'T65 Aging-In Lead Batch',        eligibilityRules: ['LICENSED_MAPD', 'ACTIVE_STATUS'],                           allocatedBrokerId: 'BRK-005', allocationStatus: 'overridden', reasonCodes: ['SL_OVERRIDE', 'STRATEGIC_PRIORITY', 'CAPACITY_REBAL'],    outcome: 'converted',   createdDate: '2026-02-28', decisionDate: '2026-03-01', geo: 'Northeast' },
  { id: 'LE-008', type: 'event', name: 'Wellness Expo — Chicago',        eligibilityRules: ['GEO_WITHIN_40MI', 'NO_ACTIVE_DISPUTES'],                    allocatedBrokerId: 'BRK-018', allocationStatus: 'allocated',  reasonCodes: ['GEO_MATCH', 'CLEAN_RECORD', 'SEGMENT_MATCH'],            outcome: 'pending',     createdDate: '2026-03-05', decisionDate: '2026-03-06', geo: 'Midwest' },
];

/* ---------- alerts ---------- */

export const alerts: Alert[] = [
  { id: 'ALT-001', severity: 'critical', title: 'Sales Lag Alert',          description: 'Sarah Anderson\'s new sales are down 35% MoM. Lead conversion and CTM activity have both declined.', brokerId: 'BRK-001', brokerName: 'Sarah Anderson', reasonCodes: ['SALES_DROP_35PCT', 'LEAD_CONV_DOWN', 'CTM_DECLINE'],   timestamp: '2026-03-08T08:00:00Z', dismissed: false, actionType: 'coaching' },
  { id: 'ALT-002', severity: 'critical', title: 'Retention Risk — Critical', description: 'David Davis showing critical retention risk: lapse rate up 12%, grievance filed last week.', brokerId: 'BRK-004', brokerName: 'David Davis',    reasonCodes: ['LAPSE_UP_12PCT', 'GRIEVANCE_FILED', 'BOOK_DECLINING'], timestamp: '2026-03-07T14:30:00Z', dismissed: false, actionType: 'visit' },
  { id: 'ALT-003', severity: 'warning',  title: 'Data Quality Issue',       description: '5 brokers have incomplete production data for February. Metrics may be understated.',             reasonCodes: ['MISSING_PROD_DATA', 'STALE_RECORDS'],                  timestamp: '2026-03-07T10:00:00Z', dismissed: false, actionType: 'review' },
  { id: 'ALT-004', severity: 'warning',  title: 'Coaching Overdue',         description: 'Robert Foster hasn\'t had a coaching session in 6 weeks. Priority score has increased.',          brokerId: 'BRK-006', brokerName: 'Robert Foster',  reasonCodes: ['NO_CONTACT_6WK', 'PRIORITY_INCREASED'],               timestamp: '2026-03-06T16:00:00Z', dismissed: false, actionType: 'coaching' },
  { id: 'ALT-005', severity: 'info',     title: 'Allocation Dispute',       description: 'Carrier Partner Referral allocation to BRK-015 has been disputed. SL review required.',          brokerId: 'BRK-015', brokerName: 'Linda O\'Brien', reasonCodes: ['ALLOCATION_DISPUTED', 'SL_REVIEW_NEEDED'],             timestamp: '2026-03-06T12:00:00Z', dismissed: false, actionType: 'allocation' },
  { id: 'ALT-006', severity: 'warning',  title: 'Ramping Broker Stall',     description: 'Emily Edwards has been in Ramping stage 16 weeks without meeting progression criteria.',         brokerId: 'BRK-009', brokerName: 'Emily Edwards',  reasonCodes: ['STAGE_STALL', 'BELOW_RAMP_BENCHMARK'],                timestamp: '2026-03-05T09:00:00Z', dismissed: false, actionType: 'coaching' },
  { id: 'ALT-007', severity: 'info',     title: 'Positive Trend',           description: 'Jennifer Chen exceeded Segment A benchmark for 4 consecutive weeks. Consider for mentorship.',    brokerId: 'BRK-003', brokerName: 'Jennifer Chen',  reasonCodes: ['ABOVE_BENCHMARK_4WK', 'MENTORSHIP_CANDIDATE'],        timestamp: '2026-03-05T08:00:00Z', dismissed: false },
];

/* ---------- data quality ---------- */

export const dataQualityIssues: DataQualityIssue[] = [
  { id: 'DQ-001', severity: 'high',   category: 'production_data', description: 'February production data missing for 5 brokers in Northeast territory',               affectedBrokerCount: 5,  affectedBrokerIds: ['BRK-001', 'BRK-003', 'BRK-005', 'BRK-007', 'BRK-009'], status: 'open',         impactDescription: 'New sales and book size metrics may be understated for these brokers.' },
  { id: 'DQ-002', severity: 'medium', category: 'network_data',    description: 'Provider network affiliation data is 3 weeks stale for Southeast region',              affectedBrokerCount: 8,  affectedBrokerIds: brokers.slice(8, 16).map(b => b.id),                       status: 'resolving',    impactDescription: 'Network-dependent metrics (CTM, grievance) may not reflect current state.' },
  { id: 'DQ-003', severity: 'low',    category: 'broker_data',     description: '3 brokers have incomplete profile information (missing agency affiliation)',            affectedBrokerCount: 3,  affectedBrokerIds: ['BRK-020', 'BRK-030', 'BRK-040'],                        status: 'acknowledged', impactDescription: 'Segmentation accuracy may be slightly affected.' },
  { id: 'DQ-004', severity: 'high',   category: 'provider_data',   description: 'CMS data feed delayed — grievance and CTM data not updated since March 1',             affectedBrokerCount: brokers.length, affectedBrokerIds: brokers.map(b => b.id),                          status: 'open',         impactDescription: 'Grievance rate and CTM metrics are 7 days stale across all brokers.' },
];

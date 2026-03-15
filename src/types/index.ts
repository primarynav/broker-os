export type JourneyStage = 'onboarding' | 'ramping' | 'performing' | 'mature' | 'declining';
export type Segment = 'A' | 'B' | 'C' | 'D' | 'F';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type UserRole = 'bm' | 'sl';
export type AlertSeverity = 'info' | 'warning' | 'critical';
export type AllocationStatus = 'pending' | 'allocated' | 'disputed' | 'overridden';

export interface Trend {
  wow: number;
  mom: number;
}

export interface KPIWithTrend {
  current: number;
  trend: Trend;
  benchmark: number;
  history: number[];
}

export interface RiskSignals {
  retentionRisk: RiskLevel;
  salesLagRisk: RiskLevel;
  dataQualityFlags: string[];
  overallScore: number;
}

export interface RecentActivity {
  date: string;
  type: 'coaching' | 'visit' | 'call' | 'email' | 'lead_follow_up' | 'event';
  summary: string;
}

export interface RecommendedAction {
  id: string;
  title: string;
  description: string;
  reasonCodes: string[];
  priority: 'high' | 'medium' | 'low';
  type: 'coaching' | 'visit' | 'lead_review' | 'allocation' | 'outreach';
}

export interface CoachingPrompt {
  topic: string;
  prompt: string;
  supportingData: string;
  sentiment: 'positive' | 'concern' | 'action';
}

export interface Broker {
  id: string;
  name: string;
  segment: Segment;
  journeyStage: JourneyStage;
  geos: string[];
  address: string;
  city: string;
  state: string;
  zip: string;
  lat: number;
  lng: number;
  email: string;
  agencyAffiliation?: string;
  hybridFlag: boolean;
  productionVsRetentionFlag: 'production' | 'retention' | 'balanced';
  kpis: {
    avgNewSales: KPIWithTrend;
    bookSize: KPIWithTrend;
    lapseRate: KPIWithTrend;
    rapidsRate: KPIWithTrend;
    ctmRate: KPIWithTrend;
    grievanceRate: KPIWithTrend;
  };
  riskSignals: RiskSignals;
  recentActivities: RecentActivity[];
  recommendedActions: RecommendedAction[];
  coachingPrompts: CoachingPrompt[];
  priorityScore: number;
  lastContactDate: string;
  bmId: string;
}

export interface BM {
  id: string;
  name: string;
  territory: string;
  region: string;
  brokerPortfolioIds: string[];
  benchmarks: {
    avgNewSales: number;
    bookSize: number;
    lapseRate: number;
    rapidsRate: number;
    ctmRate: number;
    grievanceRate: number;
  };
  performanceScore: number;
  brokerCount: number;
}

export interface SL {
  id: string;
  name: string;
  markets: string[];
  bmIds: string[];
}

export interface LeadEvent {
  id: string;
  type: 'lead' | 'event';
  name: string;
  eligibilityRules: string[];
  allocatedBrokerId?: string;
  allocationStatus: AllocationStatus;
  reasonCodes: string[];
  outcome?: 'converted' | 'no_response' | 'returned' | 'pending';
  createdDate: string;
  decisionDate?: string;
  geo: string;
}

export interface Alert {
  id: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  brokerId?: string;
  brokerName?: string;
  reasonCodes: string[];
  timestamp: string;
  dismissed: boolean;
  actionType?: 'coaching' | 'visit' | 'review' | 'allocation';
}

export interface DataQualityIssue {
  id: string;
  severity: 'low' | 'medium' | 'high';
  category: 'broker_data' | 'production_data' | 'network_data' | 'provider_data';
  description: string;
  affectedBrokerCount: number;
  affectedBrokerIds: string[];
  status: 'open' | 'acknowledged' | 'resolving' | 'resolved';
  impactDescription: string;
}

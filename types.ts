export type ViewState = 'dashboard' | 'audit' | 'reviews' | 'competitors';

export interface Review {
    id: number;
    author: string;
    avatarInitials: string;
    avatarColor: string;
    source: string;
    date: string;
    rating: number;
    text: string;
    response?: string;
}

export interface HeatmapNode {
    id: number;
    rank: number;
    colorClass: string;
}

export interface ChartDataPoint {
    name: string;
    value: number;
}

export interface AuditStep {
    action: string;
    detail: string;
}

export interface AuditIssue {
    title: string;
    description: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    financialImpact: string;
    timeToFix: string;
    expectedResult: string;
    actionPlan: AuditStep[];
}

// Novos Tipos para o Sistema Avançado
export interface ChecklistItem {
    label: string;
    status: 'success' | 'warning' | 'error';
    scoreImpact: number; // Pontos ganhos ou perdidos
    value: string; // Ex: "15 fotos", "30 dias"
    tip?: string;
}

export interface GeoLocation {
    lat: number;
    lng: number;
}

export interface CompetitorInsight {
    name: string;
    rating: number;
    reviews: number;
    postsFrequency: string;
    primaryCategory: string;
    rank: number;
    location?: GeoLocation; // Added location
    address?: string; // Added address
}

export interface CompetitorGap {
    reviewGap: number; // Quantos reviews faltam para o Top 1
    ratingGap: number;
    missingCategories: string[];
}

export interface CategoryInsight {
    currentPrimary: string;
    currentSecondary: string[];
    recommendedAdditions: string[];
    competitorStrategies: string[]; // O que os concorrentes usam
}

export interface RoiMetric {
    label: string;
    current: string;
    projected: string;
    growth: string;
}

export interface AuditResult {
    id: string; // Added ID for persistence
    date: string; // Added Date for history
    businessName: string;
    businessLocation?: GeoLocation; // Added business coordinates
    businessAddress?: string; // Added business address
    score: number; // 0-100
    summary: string;
    trafficLoss: number;

    // Novas Seções
    checklist: ChecklistItem[];
    competitors: {
        topList: CompetitorInsight[];
        gap: CompetitorGap;
    };
    categories: CategoryInsight;
    roi: {
        monthlyLoss: string;
        potentialRevenue: string;
        metrics: RoiMetric[];
    };
    issues: AuditIssue[]; // Plano de Ação (existente)

    // Alertas
    alerts: string[];
}

export interface RealCompetitor {
    name: string;
    rating: number;
    reviews: number;
    address: string;
    distance?: string;
    link?: string;
    placeId?: string;
}

export interface MarketAnalysis {
    solv: number;
    avgRating: number;
    totalReviews: number;
    opportunity: string;
    competitors: RealCompetitor[];
    heatmapGrid: number[];
}

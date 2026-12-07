export type RiskCategory = 'low' | 'borderline' | 'anomaly';

export type ScreeningStatus = 'unscreened' | 'in_progress' | 'complete';

export type UserType = 'Beekeeper' | 'Producer' | 'Vendor' | 'Consumer';

export interface Sample {
  id: string;
  batchId: string;
  sampleName: string;
  producerName: string;
  producerContact: string;
  floralOrigin: string;
  region: string;
  district: string;
  state: string;
  harvestDate: string;
  storageConditions: string;
  storageDuration: string;
  ambientTemperature: string;
  description: string;
  notes: string;
  registeredAt: string;
  imagePreview?: string;
}

export interface VisualFeature {
  label: string;
  value: string;
  note?: string;
}

export interface ScreeningResult {
  id: string;
  sampleId: string;
  analyzedAt: string;
  status: 'complete';
  riskCategory: RiskCategory;
  confidence: number;
  features: VisualFeature[];
  summary: string;
  unusualPatterns: string[];
  recommendedNextSteps: string[];
  demoMode: boolean;
}

export interface HistoryEntry {
  id: string;
  sampleId: string;
  sampleName: string;
  floralOrigin: string;
  registeredAt: string;
  screeningStatus: ScreeningStatus;
  riskCategory: RiskCategory | null;
}

export interface PassportBatch {
  batchId: string;
  producerName: string;
  producerContact: string;
  floralOrigin: string;
  region: string;
  district: string;
  state: string;
  harvestDate: string;
  storageConditions: string;
  storageDuration: string;
  screeningHistory: { date: string; riskCategory: RiskCategory; confidence: number }[];
  labVerificationStatus: 'not_verified' | 'verified';
  labReports: { title: string; date: string }[];
}

import { getSamples, getResult, saveResult, saveSamples, nextSampleId, addPassport } from '@/services/store';
import type { PassportBatch, Sample, ScreeningResult, VisualFeature } from '@/types/sample';

export interface NewSampleInput extends Omit<Sample, 'id' | 'batchId' | 'registeredAt'> {}

export function registerSample(input: NewSampleInput): { sample: Sample; demoMode: boolean } {
  const samples = getSamples();
  const id = nextSampleId(samples);
  const sample: Sample = {
    ...input,
    id,
    batchId: `BATCH-${id}`,
    registeredAt: new Date().toISOString().slice(0, 10),
  };
  saveSamples([sample, ...samples]);

  return { sample, demoMode: true };
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Demo analysis mode: produces a clearly-labelled preliminary screening result
// from simulated visual-feature extraction. Does not call any real AI service.
export function runDemoScreening(sample: Sample): ScreeningResult {
  const risk = pick<ScreeningResult['riskCategory']>(['low', 'borderline', 'anomaly']);

  const baseFeatures: VisualFeature[] = [
    { label: 'Colour Analysis', value: pick(['Light gold', 'Amber', 'Deep amber', 'Pale yellow']) },
    { label: 'Clarity Assessment', value: pick(['Clear', 'Light haze', 'Slightly cloudy']) },
    { label: 'Texture Analysis', value: pick(['Smooth and uniform', 'Dense body', 'Light body']) },
    { label: 'Visible Crystallisation', value: pick(['None detected', 'Fine crystals', 'Coarse crystals']) },
    { label: 'Bubble Detection', value: pick(['None detected', 'Few micro-bubbles', 'Bubble band detected']) },
  ];

  const summaryByRisk: Record<ScreeningResult['riskCategory'], string> = {
    low: 'Visual features fall within the typical range for raw honey of this type. This is a preliminary visual assessment only.',
    borderline: 'Some visual features are outside the expected range, and the model confidence is low. This result is uncertain and requires follow-up.',
    anomaly: 'Several visual indicators differ from the typical raw honey profile. This sample is flagged for laboratory verification. This is NOT a confirmation of adulteration.',
  };

  const stepsByRisk: Record<ScreeningResult['riskCategory'], string[]> = {
    low: ['No immediate action required', 'Continue routine storage monitoring'],
    borderline: ['Re-upload image under consistent lighting', 'Consider laboratory verification for certainty'],
    anomaly: ['Prioritise laboratory verification before sale', 'Quarantine batch pending lab results', 'Review harvest and storage records'],
  };

  const patternsByRisk: Record<ScreeningResult['riskCategory'], string[]> = {
    low: [],
    borderline: [pick(['Clarity higher than expected', 'Viscosity unusual for age']), pick(['Crystallisation pattern atypical'])],
    anomaly: ['Horizontal bubble band', 'Viscosity far below typical for age', 'Absent crystallisation at this storage duration'],
  };

  const result: ScreeningResult = {
    id: `SCR-${sample.id}`,
    sampleId: sample.id,
    analyzedAt: new Date().toISOString().slice(0, 10),
    status: 'complete',
    riskCategory: risk,
    confidence: risk === 'low' ? 0.85 + Math.random() * 0.12 : 0.5 + Math.random() * 0.25,
    features: baseFeatures,
    summary: summaryByRisk[risk],
    unusualPatterns: patternsByRisk[risk],
    recommendedNextSteps: stepsByRisk[risk],
    demoMode: true,
  };

  saveResult(result);

  const passport: PassportBatch = {
    batchId: sample.batchId,
    producerName: sample.producerName,
    producerContact: sample.producerContact,
    floralOrigin: sample.floralOrigin,
    region: sample.region,
    district: sample.district,
    state: sample.state,
    harvestDate: sample.harvestDate,
    storageConditions: sample.storageConditions,
    storageDuration: sample.storageDuration,
    screeningHistory: [{ date: result.analyzedAt, riskCategory: risk, confidence: result.confidence }],
    labVerificationStatus: 'not_verified',
    labReports: [],
  };
  addPassport(passport);

  return result;
}

export function getScreeningResult(sampleId: string): ScreeningResult | undefined {
  return getResult(sampleId);
}

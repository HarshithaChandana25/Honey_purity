import type { HistoryEntry, PassportBatch, RiskCategory, Sample, ScreeningResult } from '@/types/sample';

const SAMPLES_KEY = 'honeylens_samples_v1';
const RESULTS_KEY = 'honeylens_results_v1';
const USER_KEY = 'honeylens_user_v1';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---- Demo seed data (clearly labelled demo) ----

function isoDate(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function seedSamples(): Sample[] {
  return [
    {
      id: 'HL-2026-0148',
      batchId: 'BATCH-HL-2026-0148',
      sampleName: 'Wild Forest Multi-flora',
      producerName: 'Sunrise Apiaries',
      producerContact: 'sunrise@apiaries.in',
      floralOrigin: 'Wild Multi-flora',
      region: 'Western Ghats',
      district: 'Wayanad',
      state: 'Kerala',
      harvestDate: '2026-11-02',
      storageConditions: 'Cool dry shelf, away from sunlight',
      storageDuration: '5 weeks',
      ambientTemperature: '24',
      description: 'Amber honey with dense texture and slow crystallisation.',
      notes: '',
      registeredAt: isoDate(34),
      imagePreview: undefined,
    },
    {
      id: 'HL-2026-0151',
      batchId: 'BATCH-HL-2026-0151',
      sampleName: 'Litchi Blossom Reserve',
      producerName: 'Green Valley Farms',
      producerContact: 'contact@greenvalley.in',
      floralOrigin: 'Litchi',
      region: 'Muzaffarpur Belt',
      district: 'Muzaffarpur',
      state: 'Bihar',
      harvestDate: '2026-10-18',
      storageConditions: 'Refrigerated after opening',
      storageDuration: '8 weeks',
      ambientTemperature: '6',
      description: 'Light gold honey, very clear, floral aroma.',
      notes: '',
      registeredAt: isoDate(28),
      imagePreview: undefined,
    },
    {
      id: 'HL-2026-0155',
      batchId: 'BATCH-HL-2026-0155',
      sampleName: 'Kashmir Acacia Gold',
      producerName: 'Himalayan Hive Co.',
      producerContact: 'hello@himalayanhive.in',
      floralOrigin: 'Acacia',
      region: 'Kashmir Valley',
      district: 'Baramulla',
      state: 'Jammu & Kashmir',
      harvestDate: '2026-09-25',
      storageConditions: 'Dark pantry, sealed jar',
      storageDuration: '12 weeks',
      ambientTemperature: '20',
      description: 'Water-white to pale gold, slow pour, delicate profile.',
      notes: 'Sent for festival showcase batch.',
      registeredAt: isoDate(21),
      imagePreview: undefined,
    },
    {
      id: 'HL-2026-0159',
      batchId: 'BATCH-HL-2026-0159',
      sampleName: 'Mustard Plains Harvest',
      producerName: 'Riverside Hives',
      producerContact: 'riverside@hives.co.in',
      floralOrigin: 'Mustard',
      region: 'Indo-Gangetic Plain',
      district: 'Karnal',
      state: 'Haryana',
      harvestDate: '2026-11-20',
      storageConditions: 'Ambient warehouse',
      storageDuration: '3 weeks',
      ambientTemperature: '28',
      description: 'Pale yellow, granulating quickly, mild aroma.',
      notes: '',
      registeredAt: isoDate(14),
      imagePreview: undefined,
    },
    {
      id: 'HL-2026-0162',
      batchId: 'BATCH-HL-2026-0162',
      sampleName: 'Eucalyptus Ridge Honey',
      producerName: 'Bluegum Estates',
      producerContact: 'estate@bluegum.in',
      floralOrigin: 'Eucalyptus',
      region: 'Nilgiri Foothills',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      harvestDate: '2026-10-05',
      storageConditions: 'Cool dry shelf',
      storageDuration: '6 weeks',
      ambientTemperature: '23',
      description: 'Darker amber, medium viscosity, menthol hint.',
      notes: '',
      registeredAt: isoDate(9),
      imagePreview: undefined,
    },
    {
      id: 'HL-2026-0166',
      batchId: 'BATCH-HL-2026-0166',
      sampleName: 'Jamun Bloom Small Batch',
      producerName: 'Orchard Lane Beekeepers',
      producerContact: 'team@orchardlane.in',
      floralOrigin: 'Jamun',
      region: 'Central Plateau',
      district: 'Bhopal',
      state: 'Madhya Pradesh',
      harvestDate: '2026-11-11',
      storageConditions: 'Ambient kitchen shelf',
      storageDuration: '4 weeks',
      ambientTemperature: '25',
      description: 'Deep amber, thick, rich dark flavour.',
      notes: '',
      registeredAt: isoDate(4),
      imagePreview: undefined,
    },
  ];
}

function seedResults(): Record<string, ScreeningResult> {
  const demo = true;
  return {
    'HL-2026-0148': {
      id: 'SCR-HL-2026-0148',
      sampleId: 'HL-2026-0148',
      analyzedAt: isoDate(33),
      status: 'complete',
      riskCategory: 'low',
      confidence: 0.91,
      features: [
        { label: 'Colour Analysis', value: 'Amber, consistent hue', note: 'Within expected range for multi-flora honey' },
        { label: 'Clarity Assessment', value: 'Clear with light haze' },
        { label: 'Texture Analysis', value: 'Dense, smooth, uniform' },
        { label: 'Visible Crystallisation', value: 'Fine, evenly distributed' },
        { label: 'Bubble Detection', value: 'None detected' },
      ],
      summary: 'Visual features are consistent with typical raw multi-flora honey. No unusual visual patterns flagged in this preliminary pass.',
      unusualPatterns: [],
      recommendedNextSteps: ['No immediate action required', 'Periodic re-screening of stored batches recommended'],
      demoMode: demo,
    },
    'HL-2026-0151': {
      id: 'SCR-HL-2026-0151',
      sampleId: 'HL-2026-0151',
      analyzedAt: isoDate(27),
      status: 'complete',
      riskCategory: 'borderline',
      confidence: 0.58,
      features: [
        { label: 'Colour Analysis', value: 'Light gold, uniform' },
        { label: 'Clarity Assessment', value: 'Unusually high clarity for raw honey', note: 'Could indicate filtration or dilution' },
        { label: 'Texture Analysis', value: 'Low viscosity for age' },
        { label: 'Visible Crystallisation', value: 'Absent', note: 'Unexpected for litchi honey at this age' },
        { label: 'Bubble Detection', value: 'Few micro-bubbles' },
        { label: 'Flow Behaviour', value: 'Fast flow pattern', note: 'From short video clip (demo)' },
      ],
      summary: 'Some visual features fall outside the typical range for raw litchi honey of this age. The model confidence is low, so this result is uncertain.',
      unusualPatterns: ['Clarity higher than expected', 'Crystallisation absent at 8 weeks', 'Fast flow behaviour'],
      recommendedNextSteps: ['Send a portion of the batch for laboratory verification (moisture, sugar profile)', 'Re-upload image under consistent lighting to reduce uncertainty'],
      demoMode: demo,
    },
    'HL-2026-0155': {
      id: 'SCR-HL-2026-0155',
      sampleId: 'HL-2026-0155',
      analyzedAt: isoDate(20),
      status: 'complete',
      riskCategory: 'anomaly',
      confidence: 0.67,
      features: [
        { label: 'Colour Analysis', value: 'Very pale, slightly artificial tint', note: 'Edge of typical acacia range' },
        { label: 'Clarity Assessment', value: 'Fully transparent' },
        { label: 'Texture Analysis', value: 'Watery, low body' },
        { label: 'Visible Crystallisation', value: 'Absent', note: 'Unusual for this storage duration' },
        { label: 'Bubble Detection', value: 'Horizontal bubble band detected', note: 'Common in stirred/syrup-added liquids' },
        { label: 'Flow Behaviour', value: 'Very fast, no lacing', note: 'From short video clip (demo)' },
      ],
      summary: 'Multiple visual indicators sit outside the expected profile for raw acacia honey. This sample is flagged for priority laboratory verification. This is NOT a confirmation of adulteration.',
      unusualPatterns: ['Horizontal bubble band', 'Viscosity far below typical for age', 'Absent crystallisation after 12 weeks'],
      recommendedNextSteps: ['Prioritise laboratory verification before sale or distribution', 'Quarantine the batch pending results', 'Re-check harvest and storage records'],
      demoMode: demo,
    },
  };
}

function seedPassports(): Record<string, PassportBatch> {
  return {
    'BATCH-HL-2026-0148': {
      batchId: 'BATCH-HL-2026-0148',
      producerName: 'Sunrise Apiaries',
      producerContact: 'sunrise@apiaries.in',
      floralOrigin: 'Wild Multi-flora',
      region: 'Western Ghats',
      district: 'Wayanad',
      state: 'Kerala',
      harvestDate: '2026-11-02',
      storageConditions: 'Cool dry shelf, away from sunlight',
      storageDuration: '5 weeks',
      screeningHistory: [
        { date: isoDate(33), riskCategory: 'low', confidence: 0.91 },
      ],
      labVerificationStatus: 'not_verified',
      labReports: [],
    },
  };
}

// ---- Public store API ----

export function getSamples(): Sample[] {
  const existing = localStorage.getItem(SAMPLES_KEY);
  if (!existing) {
    write(SAMPLES_KEY, seedSamples());
    write(RESULTS_KEY, seedResults());
    write('honeylens_passports_v1', seedPassports());
  }
  return read<Sample[]>(SAMPLES_KEY, []);
}

export function saveSamples(samples: Sample[]) {
  write(SAMPLES_KEY, samples);
}

export function getResults(): Record<string, ScreeningResult> {
  getSamples();
  return read<Record<string, ScreeningResult>>(RESULTS_KEY, {});
}

export function saveResult(result: ScreeningResult) {
  const all = getResults();
  all[result.sampleId] = result;
  write(RESULTS_KEY, all);
}

export function getResult(sampleId: string): ScreeningResult | undefined {
  return getResults()[sampleId];
}

export function getPassports(): Record<string, PassportBatch> {
  getSamples();
  return read<Record<string, PassportBatch>>('honeylens_passports_v1', {});
}

export function getPassport(batchId: string): PassportBatch | undefined {
  return getPassports()[batchId];
}

export function addPassport(batch: PassportBatch) {
  const all = getPassports();
  all[batch.batchId] = batch;
  write('honeylens_passports_v1', all);
}

export function getHistory(): HistoryEntry[] {
  const samples = getSamples();
  const results = getResults();
  return samples.map((s): HistoryEntry => {
    const r = results[s.id];
    return {
      id: s.id,
      sampleId: s.id,
      sampleName: s.sampleName,
      floralOrigin: s.floralOrigin,
      registeredAt: s.registeredAt,
      screeningStatus: r ? 'complete' : 'unscreened',
      riskCategory: r ? r.riskCategory : null,
    };
  }).sort((a, b) => b.registeredAt.localeCompare(a.registeredAt));
}

// ---- Demo auth ----

export interface DemoUser {
  name: string;
  email: string;
  userType: string;
  demo: true;
}

export function saveUser(user: DemoUser) {
  write(USER_KEY, user);
}

export function getUser(): DemoUser | null {
  const u = read<DemoUser | null>(USER_KEY, null);
  return u && u.demo ? u : null;
}

export function clearUser() {
  localStorage.removeItem(USER_KEY);
}

export function nextSampleId(samples: Sample[]): string {
  const year = new Date().getFullYear();
  let max = 100;
  for (const s of samples) {
    const m = s.id.match(/HL-(\d{4})-(\d+)/);
    if (m) max = Math.max(max, parseInt(m[2], 10));
  }
  return `HL-${year}-${String(max + 1).padStart(4, '0')}`;
}

export function riskLabel(r: RiskCategory): string {
  switch (r) {
    case 'low': return 'Low Physical Risk';
    case 'borderline': return 'Borderline / High Uncertainty';
    case 'anomaly': return 'Anomaly Flagged';
  }
}

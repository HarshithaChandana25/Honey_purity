import {
  request, isBackendConfigured, errResult,
  type ApiResult, type SampleDto, type ScreeningDto, type PassportDto, type DashboardStatsDto,
} from '@/services/api';
import { getSamples, getResult, saveResult, saveSamples, nextSampleId, addPassport, getPassport } from '@/services/store';
import type { Sample, ScreeningResult, RiskCategory } from '@/types/sample';

// ---------------------------------------------------------------------------
// Demo fallbacks — used ONLY when no backend is configured. All demo output is
// labelled demo:true so the UI can badge it clearly.
// ---------------------------------------------------------------------------

function demoSamples(): ApiResult<SampleDto[]> {
  const samples = getSamples();
  return {
    ok: true,
    demo: true,
    data: samples.map((s) => ({
      id: s.id,
      batch_id: s.batchId,
      sample_name: s.sampleName,
      producer_name: s.producerName,
      producer_contact: s.producerContact,
      floral_origin: s.floralOrigin,
      region: s.region,
      district: s.district,
      state: s.state,
      harvest_date: s.harvestDate,
      storage_conditions: s.storageConditions,
      storage_duration: s.storageDuration,
      ambient_temperature: s.ambientTemperature,
      description: s.description,
      notes: s.notes,
      registered_at: s.registeredAt,
      image_url: s.imagePreview ?? null,
      screening_status: getResult(s.id) ? 'complete' : 'unscreened',
      risk_category: getResult(s.id)?.riskCategory ?? null,
    })),
  };
}

function demoSample(id: string): ApiResult<SampleDto> {
  const all = demoSamples();
  const found = all.data?.find((s) => String(s.id) === id);
  if (!found) return errResult('Sample not found (demo mode)', 404);
  return { ok: true, demo: true, data: found };
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function runDemoScreening(sampleId: string): ScreeningResult {
  const risk = pick<RiskCategory>(['low', 'borderline', 'anomaly']);
  const result: ScreeningResult = {
    id: `SCR-${sampleId}`,
    sampleId,
    analyzedAt: new Date().toISOString().slice(0, 10),
    status: 'complete',
    riskCategory: risk,
    confidence: risk === 'low' ? 0.85 + Math.random() * 0.12 : 0.5 + Math.random() * 0.25,
    features: [
      { label: 'Colour Analysis', value: pick(['Light gold', 'Amber', 'Deep amber', 'Pale yellow']) },
      { label: 'Clarity Assessment', value: pick(['Clear', 'Light haze', 'Slightly cloudy']) },
      { label: 'Texture Analysis', value: pick(['Smooth and uniform', 'Dense body', 'Light body']) },
      { label: 'Visible Crystallisation', value: pick(['None detected', 'Fine crystals', 'Coarse crystals']) },
      { label: 'Bubble Detection', value: pick(['None detected', 'Few micro-bubbles', 'Bubble band detected']) },
    ],
    summary:
      risk === 'low'
        ? 'Visual features fall within the typical range for raw honey of this type. This is a preliminary visual assessment only.'
        : risk === 'borderline'
          ? 'Some visual features are outside the expected range and confidence is low. This result is uncertain and requires follow-up.'
          : 'Several visual indicators differ from the typical raw honey profile. Flagged for laboratory verification — this is NOT a confirmation of adulteration.',
    unusualPatterns: risk === 'low' ? [] : pick([['Clarity higher than expected'], ['Viscosity unusual for age', 'Crystallisation atypical']]),
    recommendedNextSteps:
      risk === 'low'
        ? ['No immediate action required', 'Continue routine storage monitoring']
        : risk === 'borderline'
          ? ['Re-upload image under consistent lighting', 'Consider laboratory verification for certainty']
          : ['Prioritise laboratory verification before sale', 'Quarantine batch pending lab results'],
    demoMode: true,
  };
  saveResult(result);
  return result;
}

// ---------------------------------------------------------------------------
// Resource API — real backend calls with demo fallback
// ---------------------------------------------------------------------------

export interface RegisterSamplePayload {
  sample_name: string;
  producer_name: string;
  producer_contact?: string;
  floral_origin: string;
  region: string;
  district: string;
  state: string;
  harvest_date: string;
  storage_conditions: string;
  storage_duration: string;
  ambient_temperature?: string;
  description?: string;
  notes?: string;
}

export const sampleApi = {
  /** POST /api/samples */
  create: (payload: RegisterSamplePayload): Promise<ApiResult<SampleDto>> => {
    if (!isBackendConfigured()) {
      const samples = getSamples();
      const id = nextSampleId(samples);
      const local: Sample = {
        id,
        batchId: `BATCH-${id}`,
        registeredAt: new Date().toISOString().slice(0, 10),
        sampleName: payload.sample_name,
        producerName: payload.producer_name,
        producerContact: payload.producer_contact ?? '',
        floralOrigin: payload.floral_origin,
        region: payload.region,
        district: payload.district,
        state: payload.state,
        harvestDate: payload.harvest_date,
        storageConditions: payload.storage_conditions,
        storageDuration: payload.storage_duration,
        ambientTemperature: payload.ambient_temperature ?? '',
        description: payload.description ?? '',
        notes: payload.notes ?? '',
      };
      saveSamples([local, ...samples]);
      return Promise.resolve({ ok: true, demo: true, data: demoSample(id).data });
    }
    return request<SampleDto>('/api/samples', { method: 'POST', body: payload });
  },

  /** GET /api/samples */
  list: (): Promise<ApiResult<SampleDto[]>> => {
    if (!isBackendConfigured()) return Promise.resolve(demoSamples());
    return request<{ samples?: SampleDto[] } | SampleDto[]>('/api/samples').then((res) => {
      if (!res.ok) return res as ApiResult<SampleDto[]>;
      const data = Array.isArray(res.data) ? res.data : res.data?.samples;
      return { ...res, data } as ApiResult<SampleDto[]>;
    });
  },

  /** GET /api/samples/{sample_id} */
  get: (sampleId: string): Promise<ApiResult<SampleDto>> => {
    if (!isBackendConfigured()) return Promise.resolve(demoSample(sampleId));
    return request<SampleDto | { sample: SampleDto }>(`/api/samples/${sampleId}`).then((res) => {
      if (!res.ok) return res as ApiResult<SampleDto>;
      const data = res.data && 'sample' in res.data ? res.data.sample : res.data;
      return { ...res, data } as ApiResult<SampleDto>;
    });
  },

  /** POST /api/samples/{sample_id}/image (multipart/form-data) */
  uploadImage: (sampleId: string, file: File): Promise<ApiResult<{ image_url?: string }>> => {
    if (!isBackendConfigured()) {
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => {
          const samples = getSamples();
          saveSamples(samples.map((s) => (s.id === sampleId ? { ...s, imagePreview: reader.result as string } : s)));
          resolve({ ok: true, demo: true, data: {} });
        };
        reader.onerror = () => resolve(errResult('Could not read the file locally.', 0));
        reader.readAsDataURL(file);
      });
    }
    const form = new FormData();
    form.append('image', file);
    return request<{ image_url?: string }>(`/api/samples/${sampleId}/image`, { method: 'POST', body: form });
  },
};

export const screeningApi = {
  /** POST /api/screening/{sample_id} — triggers the backend AI/ML pipeline */
  start: (sampleId: string): Promise<ApiResult<ScreeningDto>> => {
    if (!isBackendConfigured()) {
      const result = runDemoScreening(sampleId);
      return Promise.resolve({ ok: true, demo: true, data: demoScreeningDto(result) });
    }
    return request<ScreeningDto>(`/api/screening/${sampleId}`, { method: 'POST' });
  },

  /** GET /api/screening/{sample_id} */
  get: (sampleId: string): Promise<ApiResult<ScreeningDto>> => {
    if (!isBackendConfigured()) {
      const r = getResult(sampleId);
      return r
        ? Promise.resolve({ ok: true, demo: true, data: demoScreeningDto(r) })
        : Promise.resolve(errResult('No screening result found (demo mode)', 404));
    }
    return request<ScreeningDto>(`/api/screening/${sampleId}`);
  },
};

function demoScreeningDto(r: ScreeningResult): ScreeningDto {
  return {
    id: r.id,
    sample_id: r.sampleId,
    analyzed_at: r.analyzedAt,
    risk_category: r.riskCategory,
    confidence: r.confidence,
    features: r.features,
    summary: r.summary,
    unusual_patterns: r.unusualPatterns,
    recommended_next_steps: r.recommendedNextSteps,
  };
}

export const passportApi = {
  /** GET /api/passport/{batch_id} */
  get: (batchId: string): Promise<ApiResult<PassportDto>> => {
    if (!isBackendConfigured()) {
      const b = getPassport(batchId);
      if (!b) return Promise.resolve(errResult('No passport record found (demo mode)', 404));
      return Promise.resolve({
        ok: true,
        demo: true,
        data: {
          batch_id: b.batchId,
          producer_name: b.producerName,
          producer_contact: b.producerContact,
          floral_origin: b.floralOrigin,
          region: b.region,
          district: b.district,
          state: b.state,
          harvest_date: b.harvestDate,
          storage_conditions: b.storageConditions,
          storage_duration: b.storageDuration,
          screening_history: b.screeningHistory.map((s) => ({ date: s.date, risk_category: s.riskCategory, confidence: s.confidence })),
          lab_verification_status: b.labVerificationStatus,
          lab_reports: b.labReports,
        },
      });
    }
    return request<PassportDto>(`/api/passport/${batchId}`);
  },
};

export const statsApi = {
  /** Dashboard statistics — computed from the sample list until a dedicated
   *  backend endpoint exists; replaced transparently if /api/stats lands. */
  get: async (): Promise<ApiResult<DashboardStatsDto>> => {
    if (!isBackendConfigured()) {
      return {
        ok: true,
        demo: true,
        data: {
          total_samples: getSamples().length,
          screened: Object.keys(getResult('') ?? {}).length || undefined,
        },
      };
    }
    const direct = await request<DashboardStatsDto>('/api/stats');
    if (direct.ok) return direct;
    const list = await sampleApi.list();
    if (!list.ok || !list.data) return list as ApiResult<DashboardStatsDto>;
    const samples = list.data;
    const screened = samples.filter((s) => s.screening_status === 'complete');
    return {
      ok: true,
      demo: false,
      data: {
        total_samples: samples.length,
        screened: screened.length,
        low_risk: screened.filter((s) => s.risk_category === 'low').length,
        requiring_verification: screened.filter((s) => s.risk_category === 'borderline' || s.risk_category === 'anomaly').length,
      },
    };
  },
};

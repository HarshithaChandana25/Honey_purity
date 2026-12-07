import { useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, FlaskConical, Mountain, Package, FileText, ArrowRight, Save, AlertCircle, CloudOff } from 'lucide-react';
import { nextSampleId, getSamples } from '@/services/store';
import { sampleApi } from '@/services/sampleService';
import { useAuth } from '@/context/AuthContext';
import type { SampleDto } from '@/services/api';

const floralOrigins = ['Wild Multi-flora', 'Litchi', 'Acacia', 'Mustard', 'Eucalyptus', 'Jamun', 'Clover', 'Buckwheat', 'Other'];
const storageOptions = ['Cool dry shelf, away from sunlight', 'Refrigerated after opening', 'Ambient warehouse', 'Dark pantry, sealed jar', 'Other'];

interface FormState {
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
}

const initialForm = (): FormState => ({
  sampleName: '',
  producerName: '',
  producerContact: '',
  floralOrigin: '',
  region: '',
  district: '',
  state: '',
  harvestDate: '',
  storageConditions: '',
  storageDuration: '',
  ambientTemperature: '',
  description: '',
  notes: '',
});

type Errors = Partial<Record<keyof FormState, string>>;

export function SampleRegistration() {
  const navigate = useNavigate();
  const { demoMode } = useAuth();
  const previewId = useMemo(() => nextSampleId(getSamples()), []);
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<Errors>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState<SampleDto | null>(null);

  const set = (k: keyof FormState, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
    setFieldErrors((f) => ({ ...f, [k]: undefined }));
  };

  const validate = (): Errors => {
    const e: Errors = {};
    if (!form.sampleName.trim()) e.sampleName = 'Sample name is required.';
    if (!form.producerName.trim()) e.producerName = 'Producer name is required.';
    if (form.producerContact && !/^[\w.+-]+@[\w-]+\.[\w.]+$/.test(form.producerContact) && !/^\+?[\d\s-]{7,}$/.test(form.producerContact))
      e.producerContact = 'Enter a valid email or phone number.';
    if (!form.floralOrigin) e.floralOrigin = 'Select a floral origin.';
    if (!form.region.trim()) e.region = 'Region is required.';
    if (!form.district.trim()) e.district = 'District is required.';
    if (!form.state.trim()) e.state = 'State is required.';
    if (!form.harvestDate) e.harvestDate = 'Harvest date is required.';
    else if (new Date(form.harvestDate) > new Date()) e.harvestDate = 'Harvest date cannot be in the future.';
    if (!form.storageConditions.trim()) e.storageConditions = 'Storage conditions are required.';
    if (!form.storageDuration.trim()) e.storageDuration = 'Storage duration is required.';
    if (form.ambientTemperature && (isNaN(Number(form.ambientTemperature)) || Number(form.ambientTemperature) < -20 || Number(form.ambientTemperature) > 60))
      e.ambientTemperature = 'Enter a temperature between -20 and 60 °C.';
    return e;
  };

  const submit = async (ev: FormEvent, goToUpload: boolean) => {
    ev.preventDefault();
    setServerError('');
    const e = validate();
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setSubmitting(true);
    const res = await sampleApi.create({
      sample_name: form.sampleName.trim(),
      producer_name: form.producerName.trim(),
      producer_contact: form.producerContact.trim() || undefined,
      floral_origin: form.floralOrigin,
      region: form.region.trim(),
      district: form.district.trim(),
      state: form.state.trim(),
      harvest_date: form.harvestDate,
      storage_conditions: form.storageConditions.trim(),
      storage_duration: form.storageDuration.trim(),
      ambient_temperature: form.ambientTemperature || undefined,
      description: form.description.trim() || undefined,
      notes: form.notes.trim() || undefined,
    });
    setSubmitting(false);
    if (res.ok && res.data) {
      setSaved(res.data);
      setTimeout(() => {
        if (goToUpload) navigate('/dashboard/analyse', { state: { sampleId: String(res.data!.id) } });
        else navigate('/dashboard/history');
      }, 1200);
      return;
    }
    if (res.fieldErrors) setFieldErrors(res.fieldErrors);
    setServerError(res.error ?? 'Could not save the sample. Please try again.');
  };

  if (saved) {
    return (
      <div className="max-w-md mx-auto card p-10 text-center mt-10">
        <CheckCircle2 size={52} className="mx-auto text-lowrisk-text" />
        <h2 className="font-display text-2xl font-bold mt-5">Sample saved</h2>
        <p className="text-sm text-muted mt-2">
          Your sample <span className="font-semibold text-ink">{saved.batch_id ?? saved.sample_name}</span> was registered{demoMode ? ' locally (demo mode)' : ''}.
        </p>
      </div>
    );
  }

  const section = 'card p-6 lg:p-8';
  const heading = 'flex items-center gap-3 font-display font-semibold text-lg mb-5';

  return (
    <form className="space-y-7 max-w-3xl" onSubmit={(e) => submit(e, false)} noValidate>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight">Register Honey Sample</h1>
          <p className="text-sm text-muted mt-1">Record your sample details for traceability and screening.</p>
        </div>
        {demoMode && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender border border-[#E3DAF0] text-[#7A5EA8] px-3 py-1 text-xs font-semibold">
            <CloudOff size={12} /> Demo mode — saved in this browser only
          </span>
        )}
      </div>

      {serverError && (
        <div className="rounded-xl bg-highrisk-bg border border-highrisk-border px-4 py-3 text-sm text-highrisk-text flex items-start gap-2">
          <AlertCircle size={16} className="shrink-0 mt-0.5" /> {serverError}
        </div>
      )}

      {/* Basic information */}
      <section className={section}>
        <h2 className={heading}><span className="w-9 h-9 rounded-lg bg-babyPink text-[#B05A87] flex items-center justify-center"><FlaskConical size={17} /></span> Basic Information</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="input-label">Batch ID (auto-generated)</label>
            <input value={`BATCH-${previewId}`} disabled className="input-field bg-line/40 text-muted cursor-not-allowed" />
          </div>
          <div>
            <label className="input-label">Sample Name *</label>
            <input value={form.sampleName} onChange={(e) => set('sampleName', e.target.value)} placeholder="e.g. Wild Forest Multi-flora" className="input-field" />
            {(errors.sampleName || fieldErrors.sample_name) && <p className="field-error">{errors.sampleName ?? fieldErrors.sample_name}</p>}
          </div>
          <div>
            <label className="input-label">Producer Name *</label>
            <input value={form.producerName} onChange={(e) => set('producerName', e.target.value)} placeholder="e.g. Sunrise Apiaries" className="input-field" />
            {(errors.producerName || fieldErrors.producer_name) && <p className="field-error">{errors.producerName ?? fieldErrors.producer_name}</p>}
          </div>
          <div>
            <label className="input-label">Producer Contact</label>
            <input value={form.producerContact} onChange={(e) => set('producerContact', e.target.value)} placeholder="Email or phone" className="input-field" />
            {(errors.producerContact || fieldErrors.producer_contact) && <p className="field-error">{errors.producerContact ?? fieldErrors.producer_contact}</p>}
          </div>
        </div>
      </section>

      {/* Honey origin */}
      <section className={section}>
        <h2 className={heading}><span className="w-9 h-9 rounded-lg bg-skyBlue text-[#3A7CA5] flex items-center justify-center"><Mountain size={17} /></span> Honey Origin</h2>
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="input-label">Floral Origin *</label>
            <select value={form.floralOrigin} onChange={(e) => set('floralOrigin', e.target.value)} className="input-field">
              <option value="">Select floral origin…</option>
              {floralOrigins.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            {(errors.floralOrigin || fieldErrors.floral_origin) && <p className="field-error">{errors.floralOrigin ?? fieldErrors.floral_origin}</p>}
          </div>
          <div>
            <label className="input-label">Geographical Region *</label>
            <input value={form.region} onChange={(e) => set('region', e.target.value)} placeholder="e.g. Western Ghats" className="input-field" />
            {(errors.region || fieldErrors.region) && <p className="field-error">{errors.region ?? fieldErrors.region}</p>}
          </div>
          <div>
            <label className="input-label">District *</label>
            <input value={form.district} onChange={(e) => set('district', e.target.value)} placeholder="e.g. Wayanad" className="input-field" />
            {(errors.district || fieldErrors.district) && <p className="field-error">{errors.district ?? fieldErrors.district}</p>}
          </div>
          <div>
            <label className="input-label">State *</label>
            <input value={form.state} onChange={(e) => set('state', e.target.value)} placeholder="e.g. Kerala" className="input-field" />
            {(errors.state || fieldErrors.state) && <p className="field-error">{errors.state ?? fieldErrors.state}</p>}
          </div>
          <div>
            <label className="input-label">Harvest Date *</label>
            <input type="date" max={new Date().toISOString().slice(0, 10)} value={form.harvestDate} onChange={(e) => set('harvestDate', e.target.value)} className="input-field" />
            {(errors.harvestDate || fieldErrors.harvest_date) && <p className="field-error">{errors.harvestDate ?? fieldErrors.harvest_date}</p>}
          </div>
        </div>
      </section>

      {/* Storage */}
      <section className={section}>
        <h2 className={heading}><span className="w-9 h-9 rounded-lg bg-lightViolet text-[#7A5EA8] flex items-center justify-center"><Package size={17} /></span> Storage Information</h2>
        <div className="grid sm:grid-cols-3 gap-5">
          <div className="sm:col-span-3">
            <label className="input-label">Storage Conditions *</label>
            <input list="storage-options" value={form.storageConditions} onChange={(e) => set('storageConditions', e.target.value)} placeholder="e.g. Cool dry shelf, away from sunlight" className="input-field" />
            <datalist id="storage-options">{storageOptions.map((o) => <option key={o} value={o} />)}</datalist>
            {(errors.storageConditions || fieldErrors.storage_conditions) && <p className="field-error">{errors.storageConditions ?? fieldErrors.storage_conditions}</p>}
          </div>
          <div>
            <label className="input-label">Storage Duration *</label>
            <input value={form.storageDuration} onChange={(e) => set('storageDuration', e.target.value)} placeholder="e.g. 5 weeks" className="input-field" />
            {(errors.storageDuration || fieldErrors.storage_duration) && <p className="field-error">{errors.storageDuration ?? fieldErrors.storage_duration}</p>}
          </div>
          <div>
            <label className="input-label">Ambient Temperature (°C, optional)</label>
            <input value={form.ambientTemperature} onChange={(e) => set('ambientTemperature', e.target.value)} placeholder="e.g. 24" className="input-field" />
            {(errors.ambientTemperature || fieldErrors.ambient_temperature) && <p className="field-error">{errors.ambientTemperature ?? fieldErrors.ambient_temperature}</p>}
          </div>
        </div>
      </section>

      {/* Sample details */}
      <section className={section}>
        <h2 className={heading}><span className="w-9 h-9 rounded-lg bg-softPink text-[#B05A87] flex items-center justify-center"><FileText size={17} /></span> Sample Details</h2>
        <div className="space-y-5">
          <div>
            <label className="input-label">Sample Description</label>
            <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} placeholder="Appearance, aroma, texture…" className="input-field resize-none" />
          </div>
          <div>
            <label className="input-label">Additional Notes</label>
            <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} rows={2} placeholder="Anything else worth recording" className="input-field resize-none" />
          </div>
        </div>
      </section>

      <div className="flex flex-wrap gap-4 justify-end pb-4">
        <button type="submit" className="btn-ghost" disabled={submitting}><Save size={16} /> Save Sample</button>
        <button type="button" onClick={(e) => submit(e, true)} className="btn-primary" disabled={submitting}>
          {submitting ? <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" /> : <ArrowRight size={16} />}
          {submitting ? 'Saving…' : 'Continue to Image Upload'}
        </button>
      </div>
    </form>
  );
}

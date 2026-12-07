import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CloudUpload, ImageIcon, Trash2, RefreshCw, ScanSearch, Info, CheckCircle2, Loader2, AlertCircle, CloudOff } from 'lucide-react';
import { sampleApi, screeningApi } from '@/services/sampleService';
import { useAuth } from '@/context/AuthContext';
import type { SampleDto } from '@/services/api';

type Phase = 'idle' | 'error' | 'ready' | 'uploading' | 'analysing' | 'done';

export function ImageUpload() {
  const location = useLocation() as { state?: { sampleId?: string } };
  const navigate = useNavigate();
  const { demoMode } = useAuth();
  const inputRef = useRef<HTMLInputElement>(null);

  const [samples, setSamples] = useState<SampleDto[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [sampleId, setSampleId] = useState(location.state?.sampleId ?? '');

  const [phase, setPhase] = useState<Phase>('idle');
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await sampleApi.list();
      if (cancelled) return;
      if (res.ok && res.data) {
        setSamples(res.data);
        if (!location.state?.sampleId && res.data.length > 0) setSampleId(String(res.data[0].id));
      }
      setLoadingList(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [location.state?.sampleId]);

  const sample = useMemo(() => samples.find((s) => String(s.id) === sampleId), [samples, sampleId]);

  const validateFile = (f: File): string => {
    const okTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!okTypes.includes(f.type)) return 'Unsupported format. Please upload a JPG, JPEG or PNG image.';
    if (f.size > 10 * 1024 * 1024) return 'File is too large. Maximum size is 10 MB.';
    return '';
  };

  const handleFile = (f: File) => {
    const err = validateFile(f);
    if (err) {
      setError(err);
      setPhase('error');
      return;
    }
    setFile(f);
    setFileName(f.name);
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result as string);
      setPhase('ready');
    };
    reader.onerror = () => {
      setError('Could not read the file. Please try again.');
      setPhase('error');
    };
    reader.readAsDataURL(f);
  };

  const removeImage = () => {
    setPreview(null);
    setFile(null);
    setFileName('');
    setPhase('idle');
  };

  const startScreening = async () => {
    if (!file || !sample) return;
    setError('');
    setPhase('uploading');
    const up = await sampleApi.uploadImage(String(sample.id), file);
    if (!up.ok) {
      setError(up.error ?? 'Image upload failed. Please try again.');
      setPhase('error');
      return;
    }
    setPhase('analysing');
    const res = await screeningApi.start(String(sample.id));
    if (!res.ok) {
      setError(res.error ?? 'AI screening failed. The backend may be unavailable — please try again.');
      setPhase('ready');
      return;
    }
    setPhase('done');
    setTimeout(() => navigate('/dashboard/results', { state: { sampleId: String(sample.id) } }), 700);
  };

  if (loadingList) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 rounded-full border-4 border-lightViolet border-t-[#A98FD6] animate-spin" />
      </div>
    );
  }

  if (samples.length === 0) {
    return (
      <div className="max-w-md mx-auto card p-10 text-center mt-10">
        <ImageIcon size={44} className="mx-auto text-muted" />
        <h2 className="font-display text-xl font-bold mt-4">No samples yet</h2>
        <p className="text-sm text-muted mt-2">Register a honey sample first, then upload its image for screening.</p>
        <Link to="/dashboard/register" className="btn-primary mt-6">Register a Sample</Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl lg:text-3xl font-bold tracking-tight">Upload Your Honey Sample</h1>
          <p className="text-sm text-muted mt-1 max-w-xl">
            Upload a clear image of your honey sample under suitable lighting conditions for preliminary visual analysis.
          </p>
        </div>
        {demoMode && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender border border-[#E3DAF0] text-[#7A5EA8] px-3 py-1 text-xs font-semibold">
            <CloudOff size={12} /> Demo analysis — simulated results
          </span>
        )}
      </div>

      {/* Sample selector / summary */}
      <div className="card p-5 bg-paleBlue/60">
        <label className="input-label">Sample</label>
        <select value={sampleId} onChange={(e) => { setSampleId(e.target.value); removeImage(); }} className="input-field">
          {samples.map((s) => <option key={String(s.id)} value={String(s.id)}>{s.sample_name} — {s.id}</option>)}
        </select>
        {sample && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-xs">
            {[
              ['Sample ID', String(sample.id)],
              ['Batch ID', sample.batch_id ?? '—'],
              ['Floral Origin', sample.floral_origin ?? '—'],
              ['Harvest Date', sample.harvest_date ?? '—'],
            ].map(([k, v]) => (
              <div key={k} className="bg-white rounded-lg border border-line px-3 py-2">
                <p className="text-muted">{k}</p>
                <p className="font-semibold text-ink mt-0.5 truncate">{v}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upload zone */}
      {!preview ? (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f); }}
          onClick={() => inputRef.current?.click()}
          className={`relative cursor-pointer rounded-2xl border-2 border-dashed bg-gradient-to-b from-skyBlue/80 to-paleBlue p-12 text-center transition-all duration-200 ${
            dragOver ? 'border-[#6FAED8] bg-skyBlue scale-[1.01]' : 'border-[#B5DDF0] hover:border-[#8FC6E4] hover:bg-skyBlue/70'
          }`}
        >
          <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
          <div className="w-20 h-20 mx-auto rounded-2xl bg-white shadow-soft flex items-center justify-center text-[#3A7CA5]">
            <CloudUpload size={36} />
          </div>
          <p className="font-display font-semibold text-lg mt-5">Drag &amp; drop your image here</p>
          <p className="text-sm text-muted mt-1">or</p>
          <span className="btn-ghost !bg-white mt-3 pointer-events-none">Browse Files</span>
          <p className="text-xs text-muted mt-4">JPG, JPEG or PNG · max 10 MB</p>
        </div>
      ) : (
        <div className="card p-6">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            <img src={preview} alt={sample ? `Preview of ${sample.sample_name}` : 'Selected honey sample'} className="w-full sm:w-52 h-40 object-cover rounded-xl border border-line" />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 text-lowrisk-text text-sm font-medium">
                <CheckCircle2 size={16} /> Image ready
              </div>
              <p className="text-sm text-muted mt-2 truncate">{fileName}</p>
              <div className="flex gap-3 mt-4">
                <button onClick={() => inputRef.current?.click()} className="btn-ghost !py-2 !px-4 text-xs"><RefreshCw size={14} /> Replace image</button>
                <button onClick={removeImage} className="btn-ghost !py-2 !px-4 text-xs !text-highrisk-text hover:!bg-highrisk-bg"><Trash2 size={14} /> Remove</button>
              </div>
            </div>
          </div>
          <input ref={inputRef} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ''; }} />
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-highrisk-bg border border-highrisk-border px-4 py-3 text-sm text-highrisk-text flex items-start gap-2">
          <AlertCircle size={16} className="shrink-0 mt-0.5" /> {error}
        </div>
      )}

      {phase === 'uploading' || phase === 'analysing' ? (
        <div className="card p-10 text-center">
          <div className="relative w-24 h-24 mx-auto">
            <div className="absolute inset-0 rounded-full border-4 border-lightViolet" />
            <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-[#A98FD6] animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-[#7A5EA8]"><Loader2 size={30} className="animate-spin" /></div>
          </div>
          <h3 className="font-display font-semibold text-lg mt-6">
            {phase === 'uploading' ? 'Uploading image…' : 'AI analysing visual features…'}
          </h3>
          <p className="text-sm text-muted mt-2">
            {phase === 'uploading'
              ? 'Sending your sample image to the screening service.'
              : 'The backend AI/ML pipeline is examining colour, clarity, texture, crystallisation and bubble patterns.'}
          </p>
          <div className="mt-6 h-2 rounded-full bg-lavender overflow-hidden max-w-xs mx-auto">
            <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-babyPink via-lightViolet to-skyBlue animate-[slide_1.4s_ease-in-out_infinite]" />
          </div>
        </div>
      ) : (
        preview && phase !== 'done' && (
          <div className="flex flex-col items-center gap-3">
            <button onClick={startScreening} className="btn-primary !px-8 !py-3.5">
              <ScanSearch size={18} /> Start AI Screening
            </button>
            <p className="text-xs text-muted flex items-start gap-1.5 max-w-md text-center">
              <Info size={13} className="shrink-0 mt-0.5" />
              {demoMode
                ? 'Demo analysis mode — results are simulated and clearly labelled, not laboratory findings.'
                : 'Results come from the backend AI/ML screening pipeline and are preliminary assessments, not laboratory findings.'}
            </p>
          </div>
        )
      )}
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { StatCard } from '@/components/StatCard';
import { RiskBadge } from '@/components/RiskBadge';
import {
  ArrowRight, Sparkles, Smartphone, Flower2, FlaskConical, QrCode, MapPinned,
  Droplets, BrainCircuit, ShieldCheck, ScanSearch, ClipboardList, Info,
} from 'lucide-react';

const features = [
  { icon: BrainCircuit, title: 'AI-Powered Screening', desc: 'Machine-learning models review visual features of your honey image and produce a preliminary risk category with confidence levels.', bg: 'bg-lightViolet', icon_color: 'text-[#7A5EA8]' },
  { icon: Smartphone, title: 'Smartphone Image Analysis', desc: 'No lab equipment needed. A clear phone photo under good lighting is enough to start a preliminary visual screen.', bg: 'bg-skyBlue', icon_color: 'text-[#3A7CA5]' },
  { icon: Flower2, title: 'Floral-Aware Intelligence', desc: 'Interpretations adapt to the declared floral origin — because colour, clarity and crystallisation differ across honey types.', bg: 'bg-babyPink', icon_color: 'text-[#B05A87]' },
  { icon: FlaskConical, title: 'Honey Sample Registration', desc: 'Record batch details, floral origin, geography, harvest date and storage conditions in one structured sample record.', bg: 'bg-paleBlue', icon_color: 'text-[#3A7CA5]' },
  { icon: QrCode, title: 'Digital Honey Passport', desc: 'Each batch carries a scannable passport showing origin, screening history and laboratory verification status.', bg: 'bg-lavender', icon_color: 'text-[#7A5EA8]' },
  { icon: MapPinned, title: 'Batch Traceability', desc: 'Follow every jar from apiary to shelf with a transparent, digital chain of custody across the supply chain.', bg: 'bg-softPink', icon_color: 'text-[#B05A87]' },
];

const steps = [
  { icon: ClipboardList, step: '01', title: 'Register Your Honey Sample', desc: 'Add batch ID, floral origin, region and storage details through a guided form.' },
  { icon: ScanSearch, step: '02', title: 'Upload a Sample Image', desc: 'Capture or select a clear photo of your honey under suitable lighting.' },
  { icon: BrainCircuit, step: '03', title: 'AI Analyses Visual Features', desc: 'Computer-vision models examine colour, clarity, texture, crystallisation and bubbles.' },
  { icon: ShieldCheck, step: '04', title: 'View Screening Results', desc: 'Receive a preliminary risk category, confidence level and recommended next steps.' },
];

function HeroIllustration() {
  return (
    <div className="relative w-full max-w-md mx-auto">
      <div className="absolute -inset-6 bg-gradient-to-br from-babyPink via-lightViolet to-skyBlue rounded-[3rem] opacity-70 blur-2xl" />
      <div className="relative card !rounded-[2rem] p-8">
        <svg viewBox="0 0 320 300" className="w-full" role="img" aria-label="Honey jars, droplet, smartphone and AI visual elements">
          <defs>
            <linearGradient id="jar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#F8DDEB" />
              <stop offset="100%" stopColor="#FCEAF2" />
            </linearGradient>
            <linearGradient id="phone" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#DDF2FC" />
              <stop offset="100%" stopColor="#EAE2FA" />
            </linearGradient>
            <radialGradient id="ai" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0%" stopColor="#EAE2FA" />
              <stop offset="100%" stopColor="#F4F0FC" />
            </radialGradient>
          </defs>
          {/* honeycomb backdrop */}
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => (
              <polygon
                key={`${r}-${c}`}
                points="0,-14 12,-7 12,7 0,14 -12,7 -12,-7"
                transform={`translate(${40 + c * 24 + (r % 2) * 12}, ${36 + r * 20})`}
                fill={(r + c) % 3 === 0 ? '#F4F0FC' : 'none'}
                stroke="#EEEAF2"
                strokeWidth="1.2"
              />
            )),
          )}
          {/* honey jar */}
          <g>
            <rect x="34" y="150" width="72" height="96" rx="16" fill="url(#jar)" stroke="#F0CBDD" strokeWidth="2" />
            <rect x="44" y="140" width="52" height="16" rx="7" fill="#F0CBDD" />
            <path d="M40 190 q30 22 60 0 v40 a16 16 0 0 1 -16 16 h-28 a16 16 0 0 1 -16 -16 Z" fill="#F8DDEB" />
            <text x="70" y="206" textAnchor="middle" fontSize="11" fill="#B05A87" fontFamily="Sora, sans-serif" fontWeight="600">RAW</text>
          </g>
          {/* second jar */}
          <g>
            <rect x="120" y="170" width="60" height="80" rx="14" fill="#EDF8FD" stroke="#C9E8F6" strokeWidth="2" />
            <rect x="129" y="161" width="42" height="14" rx="6" fill="#C9E8F6" />
            <text x="150" y="216" textAnchor="middle" fontSize="10" fill="#3A7CA5" fontFamily="Sora, sans-serif" fontWeight="600">ACACIA</text>
          </g>
          {/* droplet */}
          <path d="M232 60 C232 60 210 92 210 108 a22 22 0 0 0 44 0 C254 92 232 60 232 60 Z" fill="url(#ai)" stroke="#D9C8EE" strokeWidth="2" />
          <circle cx="225" cy="104" r="5" fill="#FFFFFF" opacity="0.8" />
          {/* smartphone */}
          <g>
            <rect x="196" y="140" width="84" height="140" rx="16" fill="url(#phone)" stroke="#A8CDE3" strokeWidth="2.4" />
            <rect x="222" y="148" width="32" height="5" rx="2.5" fill="#A8CDE3" />
            <circle cx="238" cy="196" r="24" fill="#FFFFFF" stroke="#7A5EA8" strokeWidth="2.6" />
            <line x1="256" y1="214" x2="270" y2="228" stroke="#7A5EA8" strokeWidth="4" strokeLinecap="round" />
            <path d="M230 196 c3 -6 13 -6 16 0" fill="none" stroke="#D68FB6" strokeWidth="2.4" strokeLinecap="round" />
            <rect x="216" y="244" width="44" height="8" rx="4" fill="#FFFFFF" opacity="0.9" />
            <rect x="216" y="258" width="30" height="8" rx="4" fill="#FFFFFF" opacity="0.7" />
          </g>
          {/* AI nodes */}
          <g stroke="#C9BCE8" strokeWidth="1.6">
            <line x1="120" y1="70" x2="150" y2="90" />
            <line x1="150" y1="90" x2="190" y2="70" />
            <line x1="150" y1="90" x2="150" y2="122" />
            <line x1="150" y1="90" x2="110" y2="110" />
          </g>
          {[[120, 70], [150, 90], [190, 70], [150, 122], [110, 110]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="6" fill="#EAE2FA" stroke="#A98FD6" strokeWidth="1.8" />
          ))}
        </svg>
      </div>
      <div className="absolute -bottom-4 -left-4 card px-4 py-3 flex items-center gap-2.5 animate-[float_4s_ease-in-out_infinite]">
        <Droplets size={18} className="text-[#B05A87]" />
        <span className="text-xs font-semibold text-ink">Preliminary visual screen</span>
      </div>
      <div className="absolute -top-4 -right-2 card px-4 py-3 flex items-center gap-2.5 animate-[float_5s_ease-in-out_infinite_reverse]">
        <Sparkles size={18} className="text-[#7A5EA8]" />
        <span className="text-xs font-semibold text-ink">AI-assisted insights</span>
      </div>
    </div>
  );
}

export function Home() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-softPink/50 via-white to-paleBlue/60 pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-5 lg:px-8 pt-14 pb-20 lg:pt-20 lg:pb-28 grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-lightViolet border border-[#E3DAF0] text-[#7A5EA8] px-4 py-1.5 text-xs font-semibold mb-6">
              <Sparkles size={14} /> AI-assisted honey quality screening
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.15] tracking-tight">
              Discover the Quality Behind <span className="bg-gradient-to-r from-[#D68FB6] via-[#A98FD6] to-[#6FAED8] bg-clip-text text-transparent">Every Drop</span>.
            </h1>
            <p className="mt-5 text-muted text-lg leading-relaxed max-w-xl">
              An intelligent platform for preliminary honey screening, AI-powered insights and transparent batch traceability.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/register" className="btn-primary">Get Started <ArrowRight size={16} /></Link>
              <Link to="/#features" className="btn-ghost">Explore Features</Link>
            </div>
            <p className="mt-6 text-xs text-muted/80 flex items-start gap-2 max-w-md">
              <Info size={14} className="shrink-0 mt-0.5" />
              HoneyLens offers preliminary screening only — image analysis cannot chemically confirm honey purity or adulteration.
            </p>
          </div>
          <HeroIllustration />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 lg:py-24 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#B05A87]">Features</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3 tracking-tight">Everything you need for smarter honey screening</h2>
            <p className="text-muted mt-4">From registration to traceability, HoneyLens brings the whole preliminary screening journey into one calm, pastel workspace.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map(({ icon: Icon, title, desc, bg, icon_color }) => (
              <div key={title} className="card p-7 transition-all duration-300 hover:shadow-lifted hover:-translate-y-1 group">
                <div className={`w-12 h-12 rounded-xl ${bg} flex items-center justify-center ${icon_color} transition-transform duration-300 group-hover:scale-110`}>
                  <Icon size={22} />
                </div>
                <h3 className="font-display font-semibold text-lg mt-5">{title}</h3>
                <p className="text-sm text-muted leading-relaxed mt-2">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-20 lg:py-24 bg-gradient-to-b from-white via-lavender/50 to-white scroll-mt-16">
        <div className="max-w-7xl mx-auto px-5 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#3A7CA5]">How It Works</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3 tracking-tight">Four steps to a preliminary screen</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
            <div className="hidden lg:block absolute top-[3.4rem] left-[12%] right-[12%] h-0.5 bg-gradient-to-r from-babyPink via-lightViolet to-skyBlue rounded-full" />
            {steps.map(({ icon: Icon, step, title, desc }) => (
              <div key={step} className="relative card p-7 text-center transition-all duration-300 hover:shadow-lifted hover:-translate-y-1">
                <div className="relative mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-babyPink to-lightViolet flex items-center justify-center text-ink">
                  <Icon size={26} />
                  <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-ink text-white text-xs font-bold flex items-center justify-center">{step}</span>
                </div>
                <h3 className="font-display font-semibold mt-5">{title}</h3>
                <p className="text-sm text-muted leading-relaxed mt-2">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="py-20 lg:py-24 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-5 lg:px-8 grid lg:grid-cols-2 gap-14 items-center">
          <div>
            <span className="text-xs font-semibold uppercase tracking-widest text-[#7A5EA8]">About HoneyLens</span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold mt-3 tracking-tight">Built for the people behind real honey</h2>
            <div className="mt-6 space-y-4 text-muted leading-relaxed">
              <p>
                Small-scale beekeepers and honest honey vendors struggle to demonstrate quality, while consumers have no easy way to understand what sits inside a jar. Laboratory testing is accurate but expensive and slow — impractical as a first check.
              </p>
              <p>
                HoneyLens fills that first step. With nothing more than a smartphone photo, our AI reviews visual characteristics — colour, clarity, texture, crystallisation and bubble patterns — and produces a preliminary risk assessment that helps decide whether a batch can proceed confidently or deserves laboratory verification.
              </p>
              <p>
                Combined with a Digital Honey Passport and batch traceability, HoneyLens creates a transparent chain from apiary to shelf — supporting small-scale honey producers, vendors and consumers alike.
              </p>
            </div>
            <div className="mt-8 card p-5 flex items-start gap-3 bg-lavender/60 border-[#E3DAF0]">
              <Info size={18} className="text-[#7A5EA8] shrink-0 mt-0.5" />
              <p className="text-sm text-ink leading-relaxed">
                <strong>Important:</strong> HoneyLens provides preliminary screening assessments. It does not and cannot chemically confirm purity or adulteration — suspicious or uncertain samples should always undergo appropriate laboratory verification.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-5">
            <StatCard icon={Droplets} label="Visual features analysed" value="5+" accent="pink" hint="Colour, clarity, texture & more" />
            <StatCard icon={Smartphone} label="Equipment needed" value="A phone" accent="blue" hint="Just a clear photo" />
            <StatCard icon={QrCode} label="Digital passport" value="Per batch" accent="violet" hint="Origin + screening history" />
            <StatCard icon={ShieldCheck} label="Screening category" value="3 tiers" accent="green" hint="Low, borderline or anomaly" />
            <div className="col-span-2 card p-6 flex flex-col items-center gap-4 bg-gradient-to-br from-babyPink/60 via-white to-skyBlue/60">
              <p className="text-sm text-ink text-center">See a sample screening report with clearly-labelled demo data</p>
              <RiskBadge risk="low" />
              <Link to="/register" className="btn-pink !py-2.5">Try the demo <ArrowRight size={15} /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="pb-20">
        <div className="max-w-5xl mx-auto px-5 lg:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-babyPink via-lightViolet to-skyBlue p-10 lg:p-14 text-center">
            <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-white/40 blur-2xl" />
            <div className="absolute -bottom-12 -left-8 w-56 h-56 rounded-full bg-white/40 blur-2xl" />
            <h2 className="relative font-display text-3xl sm:text-4xl font-bold tracking-tight">Ready to screen your first sample?</h2>
            <p className="relative text-ink/70 mt-3 max-w-xl mx-auto">Create a free demo account and explore the full HoneyLens journey in minutes.</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-4">
              <Link to="/register" className="btn-primary">Get Started</Link>
              <Link to="/login" className="btn-ghost !bg-white/80">Login</Link>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}

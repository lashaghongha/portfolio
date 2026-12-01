import { useState } from 'react';
import { Wand2, Loader2, CheckCircle2 } from 'lucide-react';
import type { Project, SpecRow } from '../lib/api';
import { adminGetProjects, updateProject } from '../lib/admin-api';

// One-off content filler. Click "Apply" (while logged in) to write polished
// descriptions, clean tags and a tech-stack table for CityMed and MoneyKa.
// MobiX is left untouched, and existing cover/gallery images are preserved.
// This whole file + its Dashboard tab can be removed once applied.
type Patch = { match: string; description: string; tags: string[]; specs: SpecRow[] };

const CONTENT: Patch[] = [
  {
    match: 'citymed',
    description:
      'CityMed (NurseGo) is a nurse-on-demand marketplace that connects patients with verified nurses for at-home medical procedures. Patients book a service, get matched with a nearby nurse in real time, track the nurse’s arrival on a live map, pay for the visit and rate the care afterward.\n\n' +
      'Nurses receive job requests, accept orders, navigate to the patient and complete a procedure report, building a public rating profile. A full admin panel handles nurse verification, order oversight, district-based pricing and revenue analytics.',
    tags: ['React', 'React Router', 'SignalR', 'PostgreSQL', '.NET', 'Leaflet'],
    specs: [
      { label: 'Frontend', value: 'React (CRA) + React Router' },
      { label: 'Realtime', value: 'SignalR (WebSockets)' },
      { label: 'Maps', value: 'React-Leaflet / OpenStreetMap' },
      { label: 'Backend', value: 'ASP.NET Core Web API (C#)' },
      { label: 'Database', value: 'PostgreSQL + EF Core 8' },
      { label: 'Auth', value: 'JWT, role-based (Customer / Nurse / Admin)' },
      { label: 'Analytics', value: 'Recharts' },
      { label: 'Hosting', value: 'Vercel (frontend) · Railway (backend + DB)' },
    ],
  },
  {
    match: 'moneyka',
    description:
      'MoneyKa is a personal finance tracker that helps users stay on top of their money — track income and expenses, categorize transactions, set financial goals and see where the money goes through clear summaries and charts.\n\n' +
      'It includes an AI assistant (Groq / LLaMA 3.3) for smart insights, and ships as a fast, installable PWA that works smoothly on mobile and desktop.',
    tags: ['React 18', 'Vite', 'PWA', '.NET 9', 'PostgreSQL', 'Groq AI'],
    specs: [
      { label: 'Frontend', value: 'React 18 + Vite (PWA)' },
      { label: 'Backend', value: '.NET 9 Web API' },
      { label: 'Database', value: 'PostgreSQL + EF Core' },
      { label: 'AI', value: 'Groq — LLaMA 3.3 70B' },
      { label: 'Hosting', value: 'Vercel (frontend) · Railway (backend + DB)' },
    ],
  },
];

export default function SeedContent() {
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<string[]>([]);

  async function apply() {
    setBusy(true);
    setLog([]);
    try {
      const projects = await adminGetProjects();
      const out: string[] = [];
      for (const patch of CONTENT) {
        const proj = projects.find((p) => p.title.trim().toLowerCase() === patch.match);
        if (!proj) {
          out.push(`⚠ "${patch.match}" not found — skipped`);
          continue;
        }
        const updated: Project = { ...proj, description: patch.description, tags: patch.tags, specs: patch.specs };
        // eslint-disable-next-line no-await-in-loop -- sequential, only two items
        await updateProject(proj.id, updated);
        out.push(`✓ ${proj.title} updated — kept cover + ${proj.gallery.length} gallery photo(s)`);
      }
      setLog(out);
    } catch (err) {
      setLog([err instanceof Error ? err.message : 'Failed to apply.']);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="card-surface space-y-3 p-5">
        <h3 className="flex items-center gap-2 font-semibold text-white">
          <Wand2 size={18} className="text-accent-soft" /> Fill project content
        </h3>
        <p className="text-sm leading-relaxed text-slate-400">
          Writes polished descriptions, clean tags and a tech-stack table for <b className="text-slate-200">CityMed</b> and{' '}
          <b className="text-slate-200">MoneyKa</b>. MobiX is left untouched. Your cover and gallery photos are kept.
          Photos still need to be uploaded per project in the Projects tab.
        </p>
        <button onClick={apply} disabled={busy} className="btn-primary !py-2.5 text-sm disabled:opacity-60">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
          {busy ? 'Applying…' : 'Apply project content'}
        </button>
      </div>

      {log.length > 0 && (
        <div className="card-surface space-y-1.5 p-4 font-mono text-sm text-slate-300">
          {log.map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-600">
        One-off helper — tell me to remove it once you&apos;re happy with the content.
      </p>
    </div>
  );
}

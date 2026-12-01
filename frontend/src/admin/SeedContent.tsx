import { useState } from 'react';
import { Wand2, Loader2, CheckCircle2 } from 'lucide-react';
import type { Project, SpecRow, ExperienceItem } from '../lib/api';
import {
  adminGetProjects, updateProject, createProject,
  adminGetExperience, createExperience, updateExperience,
} from '../lib/admin-api';

// One-off content filler. Click "Apply" (while logged in) to write polished
// descriptions, clean tags and a tech-stack table for CityMed and MoneyKa, and to
// create the TUTA Store project if it doesn't exist. MobiX is left untouched, and
// existing cover/gallery images are preserved. Remove this file + its Dashboard
// tab once applied.
interface Patch {
  match: string;
  description: string;
  tags: string[];
  specs: SpecRow[];
  // present only for projects that should be created when missing
  create?: { title: string; icon: string; accent: string; liveUrl: string; sortOrder: number };
}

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
  {
    match: 'tuta store',
    create: { title: 'TUTA Store', icon: 'shopping-bag', accent: 'violet', liveUrl: 'https://tutastore.up.railway.app/', sortOrder: 6 },
    description:
      'TUTA Store is an online fashion boutique — shoes, bags, clothing and accessories — with a clean, modern storefront. Customers browse by category (shoes, bags, winter collection, sale and more), explore featured and discounted products and shop a curated catalog.\n\n' +
      'Built on Next.js, it comes with its own admin panel for managing products, categories, prices and promotions.',
    tags: ['Next.js', 'React', 'E-commerce', 'Admin Panel'],
    specs: [
      { label: 'Frontend', value: 'Next.js (React, App Router)' },
      { label: 'Storefront', value: 'Category browsing, featured & sale products' },
      { label: 'Admin', value: 'Product / category / price management' },
      { label: 'Hosting', value: 'Railway' },
    ],
  },
];

const EXPERIENCE: Omit<ExperienceItem, 'id'>[] = [
  {
    kind: 'work',
    title: 'Full Stack Developer',
    organization: 'Freelance',
    period: '2023 — Present',
    description:
      'Design and build full-stack web applications end to end — React & Next.js frontends, .NET APIs and PostgreSQL databases — with AI-assisted development for speed and quality. Work so far is mostly my own products (MobiX, CityMed/NurseGo, MoneyKa), plus TUTA Store, a fashion e-commerce site built for a client.',
    sortOrder: 1,
  },
  {
    kind: 'work',
    title: 'QA Tester',
    organization: 'Freelance / Personal Projects',
    period: '2023 — Present',
    description:
      'Manual and functional QA testing, backed by formal QA training. I write test cases, find and report bugs and verify fixes — testing my own web applications end to end across browsers and devices, covering UI, user flows, forms and edge cases before release.',
    sortOrder: 2,
  },
  {
    kind: 'education',
    title: 'QA / Software Testing',
    organization: 'Certificate',
    period: '2024',
    description:
      'Completed formal QA & software testing training — test design, writing test cases, bug reporting and the software testing lifecycle.',
    sortOrder: 2,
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
        if (proj) {
          const updated: Project = { ...proj, description: patch.description, tags: patch.tags, specs: patch.specs };
          // eslint-disable-next-line no-await-in-loop
          await updateProject(proj.id, updated);
          out.push(`✓ ${proj.title} updated — kept cover + ${proj.gallery.length} gallery photo(s)`);
        } else if (patch.create) {
          // eslint-disable-next-line no-await-in-loop
          const created = await createProject({
            title: patch.create.title,
            description: patch.description,
            icon: patch.create.icon,
            accent: patch.create.accent,
            tags: patch.tags,
            imageUrl: null,
            gallery: [],
            specs: patch.specs,
            repoUrl: '',
            liveUrl: patch.create.liveUrl,
            featured: true,
            sortOrder: patch.create.sortOrder,
          });
          out.push(`✓ ${created.title} created`);
        } else {
          out.push(`⚠ "${patch.match}" not found — skipped`);
        }
      }

      // Experience: update a matching title or create it (idempotent).
      const experience = await adminGetExperience();
      for (const entry of EXPERIENCE) {
        const found = experience.find((x) => x.title.trim().toLowerCase() === entry.title.toLowerCase());
        if (found) {
          // eslint-disable-next-line no-await-in-loop
          await updateExperience(found.id, { ...found, ...entry });
          out.push(`✓ Experience “${entry.title}” updated`);
        } else {
          // eslint-disable-next-line no-await-in-loop
          await createExperience(entry);
          out.push(`✓ Experience “${entry.title}” created`);
        }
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
          Fills <b className="text-slate-200">CityMed</b> and <b className="text-slate-200">MoneyKa</b> with polished
          descriptions, clean tags and a tech-stack table, and creates <b className="text-slate-200">TUTA Store</b> if
          it&apos;s missing. MobiX is left untouched and existing photos are kept. Upload screenshots per project in the
          Projects tab.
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

      <p className="text-xs text-slate-600">One-off helper — tell me to remove it once you&apos;re happy with the content.</p>
    </div>
  );
}

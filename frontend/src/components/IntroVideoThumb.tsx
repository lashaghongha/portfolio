import { useState } from 'react';
import { Play } from 'lucide-react';
import VideoModal from './VideoModal';

// Small intro-video thumbnail that opens the video in a modal on click.
export default function IntroVideoThumb() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-accent-glow to-accent text-white shadow-glow">
          <Play size={16} className="translate-x-0.5" />
        </span>
        <h3 className="text-lg font-bold text-white">Intro video</h3>
      </div>

      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Play intro video"
        className="group relative block w-full max-w-xs overflow-hidden rounded-xl border border-line bg-black shadow-card transition-transform hover:-translate-y-0.5"
      >
        <video src="/intro.mp4" muted playsInline preload="metadata" className="aspect-video w-full object-cover opacity-90" />
        <span className="absolute inset-0 grid place-items-center bg-black/30 transition-colors group-hover:bg-black/40">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-accent/90 text-white shadow-glow transition-transform group-hover:scale-110">
            <Play size={22} className="translate-x-0.5" fill="currentColor" />
          </span>
        </span>
      </button>

      {open && <VideoModal src="/intro.mp4" onClose={() => setOpen(false)} />}
    </div>
  );
}

import { PlayCircle } from 'lucide-react';
import { useReveal } from '../hooks/useReveal';

export default function IntroVideo() {
  const { ref, visible } = useReveal(0.1);

  return (
    <section id="intro" className="container-px py-16 sm:py-20">
      <div ref={ref} className={visible ? 'animate-fade-up' : 'opacity-0'}>
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-1.5 text-sm font-medium text-accent-soft">
            <PlayCircle size={15} /> Get to know me
          </span>
          <h2 className="mt-4 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            A quick <span className="gradient-text">intro</span>
          </h2>
        </div>

        <div className="relative mx-auto mt-9 max-w-3xl">
          <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-accent/20 blur-3xl" aria-hidden />
          <div className="relative overflow-hidden rounded-2xl border border-line bg-black shadow-card">
            <video
              controls
              playsInline
              preload="metadata"
              className="aspect-video w-full"
            >
              <source src="/intro.mp4" type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          </div>
        </div>
      </div>
    </section>
  );
}

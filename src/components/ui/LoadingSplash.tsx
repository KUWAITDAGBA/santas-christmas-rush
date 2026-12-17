import { useEffect, useState } from 'react';
import { Text } from '../../game/locale';
import { SleighIllustration } from './GameArt';

const SPLASH_DURATION_MS = 1700;
const FADE_DURATION_MS = 420;

const SNOWFLAKES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${(i * 19 + 4) % 97}%`,
  size: 3.5 + (i % 4) * 2.2,
  delay: `${-((i * 0.37) % 3.4)}s`,
  duration: `${3.2 + (i % 5) * 0.65}s`,
}));

export function LoadingSplash() {
  const [progress, setProgress] = useState(0);
  const [fading, setFading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / SPLASH_DURATION_MS);
      const eased = 1 - Math.pow(1 - raw, 2.2);
      setProgress(Math.round(eased * 100));

      if (raw < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setFading(true);
        window.setTimeout(() => setDone(true), FADE_DURATION_MS);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (done) return null;

  const statusText =
    progress < 32
      ? Text.loading.step1
      : progress < 68
        ? Text.loading.step2
        : progress < 96
          ? Text.loading.step3
          : Text.loading.step4;

  return (
    <div
      aria-label="Loading screen"
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_top,#1d3b6e_0%,#0e1e3d_52%,#060d1f_100%)] p-6 transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Northern Lights Soft Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 h-72 w-[120%] rounded-full bg-gradient-to-r from-emerald-400/15 via-sky-400/20 to-amber-300/15 blur-3xl"
      />

      {/* Falling Snow Particles */}
      {SNOWFLAKES.map((f) => (
        <span
          key={f.id}
          aria-hidden="true"
          className="animate-splash-snow pointer-events-none absolute top-0 rounded-full bg-white/85"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDelay: f.delay,
            animationDuration: f.duration,
          }}
        />
      ))}

      {/* Center Frosted North Pole Showcase Card */}
      <div className="np-panel animate-np-in relative z-10 flex w-full max-w-md flex-col items-center rounded-[32px] p-7 text-center">
        <div className="flex h-28 w-40 items-center justify-center rounded-3xl border border-sky-200/30 bg-slate-950/45 shadow-inner">
          <div className="animate-sleigh-glide">
            <SleighIllustration id="classic" className="h-24 w-36" />
          </div>
        </div>

        <span className="mt-4 rounded-full border border-amber-300/50 bg-amber-400/15 px-3.5 py-0.5 font-festive text-[11px] font-bold uppercase tracking-widest text-amber-200">
          ✨ {Text.loading.badge} ✨
        </span>

        <h1 className="text-arcade-stroke mt-2.5 bg-gradient-to-b from-amber-100 via-amber-200 to-amber-400 bg-clip-text font-festive text-3xl font-bold tracking-wide text-transparent sm:text-4xl">
          {Text.menu.title}
        </h1>

        <div className="mt-6 w-full">
          <div className="relative h-6 w-full overflow-hidden rounded-full border border-sky-200/40 bg-slate-950/80 p-1 shadow-inner">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-emerald-400 transition-[width] duration-75"
              style={{ width: `${Math.max(6, progress)}%` }}
            />
          </div>

          <div className="mt-2.5 flex items-center justify-between px-1 font-festive text-xs font-bold text-sky-100 sm:text-sm">
            <span>{statusText}</span>
            <span className="text-amber-300">{progress}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

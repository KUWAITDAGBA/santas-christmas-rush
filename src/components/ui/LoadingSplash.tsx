import { useEffect, useState } from 'react';
import { Text } from '../../game/locale';

const SPLASH_DURATION_MS = 1750;
const FADE_DURATION_MS = 420;

const SNOWFLAKES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 17 + 5) % 96}%`,
  size: 4 + (i % 4) * 2.5,
  delay: `${-((i * 0.35) % 3.2)}s`,
  duration: `${3.0 + (i % 5) * 0.65}s`,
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
      // Smooth ease-out curve for crisp arcade load feel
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
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#1a1844] via-[#1c2f59] to-[#0f172a] p-6 transition-opacity duration-400 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      {/* Subtle Falling Snow */}
      {SNOWFLAKES.map((f) => (
        <span
          key={f.id}
          aria-hidden="true"
          className="animate-splash-snow pointer-events-none absolute top-0 rounded-full bg-white/80"
          style={{
            left: f.left,
            width: `${f.size}px`,
            height: `${f.size}px`,
            animationDelay: f.delay,
            animationDuration: f.duration,
          }}
        />
      ))}

      {/* Center Emblem */}
      <div className="relative z-10 flex w-full max-w-sm flex-col items-center text-center">
        <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-rose-500 to-red-700 shadow-[0_10px_0_#7f1d1d,0_20px_35px_rgba(0,0,0,0.45)]">
          <span className="animate-sleigh-glide text-5xl" aria-hidden="true">
            🛷
          </span>
        </div>

        <span className="rounded-full border-2 border-indigo-950 bg-amber-300 px-3.5 py-0.5 font-festive text-xs font-bold uppercase tracking-wider text-indigo-950 shadow">
          {Text.loading.badge}
        </span>

        <h1 className="text-arcade-stroke mt-3 font-festive text-3xl font-bold tracking-wide text-white sm:text-4xl">
          {Text.menu.title}
        </h1>

        {/* Arcade Progress Bar */}
        <div className="mt-7 w-full">
          <div className="relative h-7 w-full overflow-hidden rounded-full border-[3px] border-indigo-950 bg-slate-900/90 p-1 shadow-[0_4px_0_#0f172a]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-lime-400 transition-[width] duration-75"
              style={{ width: `${Math.max(6, progress)}%` }}
            />
            <span
              aria-hidden="true"
              className="absolute top-1/2 -translate-y-1/2 text-sm transition-[left] duration-75"
              style={{ left: `calc(${Math.max(6, Math.min(92, progress))}% - 12px)` }}
            >
              🎅
            </span>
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

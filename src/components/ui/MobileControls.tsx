import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { input } from '../../game/input';
import { Text } from '../../game/locale';
import { game, subscribeUI } from '../../game/state';

export function useIsTouch() {
  const [touch, setTouch] = useState(
    () =>
      new URLSearchParams(window.location.search).get('touch') === '1' ||
      navigator.maxTouchPoints > 0 ||
      window.matchMedia('(pointer: coarse)').matches,
  );
  useEffect(() => {
    const on = () => setTouch(true);
    window.addEventListener('touchstart', on, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', on);
  }, []);
  return touch;
}

function VirtualJoystick() {
  const base = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const update = (e: ReactPointerEvent) => {
    const el = base.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const radius = r.width / 2;
    let dx = e.clientX - (r.left + radius);
    let dy = e.clientY - (r.top + radius);
    const len = Math.hypot(dx, dy);
    if (len > radius) {
      dx = (dx / len) * radius;
      dy = (dy / len) * radius;
    }
    setKnob({ x: dx, y: dy });
    input.joyX = dx / radius;
    input.joyY = -dy / radius;
  };

  const release = (e: ReactPointerEvent) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    setKnob({ x: 0, y: 0 });
    input.joyX = 0;
    input.joyY = 0;
  };

  useEffect(
    () => () => {
      input.joyX = 0;
      input.joyY = 0;
    },
    [],
  );

  return (
    <div
      ref={base}
      className="pointer-events-auto relative rounded-full border-2 border-amber-200/70 bg-slate-900/50 backdrop-blur-sm"
      style={{ width: 'clamp(112px, 28vmin, 148px)', height: 'clamp(112px, 28vmin, 148px)', touchAction: 'none' }}
      onPointerDown={(e) => {
        if (pointer.current !== null) return;
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
        update(e);
      }}
      onPointerMove={(e) => e.pointerId === pointer.current && update(e)}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <div
        className="absolute left-1/2 top-1/2 h-[42%] w-[42%] rounded-full border border-white/60 bg-red-500/85 shadow-lg"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );
}

function HoldButton({
  label,
  className,
  style,
  onChange,
}: {
  label: string;
  className: string;
  style: CSSProperties;
  onChange: (down: boolean) => void;
}) {
  const [down, setDown] = useState(false);
  const set = (v: boolean) => {
    setDown(v);
    onChange(v);
  };
  useEffect(() => () => onChange(false), [onChange]);
  return (
    <button
      type="button"
      className={`pointer-events-auto border-2 border-amber-200/75 font-festive font-bold text-white shadow-xl ${className} ${
        down ? 'scale-95 brightness-110' : ''
      }`}
      style={{ touchAction: 'none', ...style }}
      onPointerDown={(e) => {
        set(true);
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {label}
    </button>
  );
}

const climbUp = (down: boolean) => (input.touchClimb = down ? 1 : input.touchClimb === 1 ? 0 : input.touchClimb);
const climbDown = (down: boolean) => (input.touchClimb = down ? -1 : input.touchClimb === -1 ? 0 : input.touchClimb);
const boostHold = (down: boolean) => (input.touchBoost = down);
const throwRockTap = (down: boolean) => {
  if (down) input.rockRequested = true;
};
const toggleAimTap = (down: boolean) => {
  if (down) input.toggleTargetRequested = true;
};

export function MobileControls({ touch }: { touch: boolean }) {
  const [, setTick] = useState(0);
  useEffect(() => subscribeUI(() => setTick((n) => n + 1)), []);

  if (!touch || game.phase !== 'playing') return null;
  const rocker = { width: 'clamp(46px, 12vmin, 58px)', height: 'clamp(40px, 11vmin, 50px)' };
  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex items-end justify-between"
      style={{
        padding: '0 max(14px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left))',
      }}
    >
      <VirtualJoystick />
      <div className="flex items-end gap-2">
        <div className="flex flex-col overflow-hidden rounded-2xl">
          <HoldButton label="▲" className="rounded-t-2xl bg-sky-600/80 text-sm" style={rocker} onChange={climbUp} />
          <HoldButton label="▼" className="rounded-b-2xl bg-slate-700/80 text-sm" style={rocker} onChange={climbDown} />
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <HoldButton
            label={Text.hud.aimReady}
            className="rounded-full bg-gradient-to-b from-amber-500 to-amber-700 text-[10px] tracking-wider"
            style={{ width: 'clamp(44px, 11vmin, 54px)', height: 'clamp(34px, 8.5vmin, 42px)' }}
            onChange={toggleAimTap}
          />
          <HoldButton
            label={Text.hud.rockReady}
            className="rounded-full bg-gradient-to-b from-slate-500 to-slate-800 text-[11px] tracking-wider"
            style={{ width: 'clamp(64px, 17vmin, 82px)', height: 'clamp(64px, 17vmin, 82px)' }}
            onChange={throwRockTap}
          />
        </div>
        <HoldButton
          label={Text.hud.boostReady}
          className="rounded-full bg-gradient-to-b from-amber-400 to-red-600 text-[11px] tracking-wider"
          style={{ width: 'clamp(70px, 18.5vmin, 90px)', height: 'clamp(70px, 18.5vmin, 90px)' }}
          onChange={boostHold}
        />
      </div>
    </div>
  );
}

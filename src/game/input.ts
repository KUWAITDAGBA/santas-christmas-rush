import { settings } from './settings';
import type { SleighInput } from './sleigh';

export const input = {
  keys: new Set<string>(),
  /** Touch virtual joystick (-1..1). */
  joyX: 0,
  joyY: 0,
  /** Touch altitude rocker (-1..1). */
  touchClimb: 0,
  /** Touch boost button (held). */
  touchBoost: false,
  /** Queued rock throw trigger (from Space or mobile ROCK button). */
  rockRequested: false,
  /** Queued target cycle/toggle trigger (Tab or C key or HUD/mobile button). */
  toggleTargetRequested: false,
  /** Snap target lock immediately back to closest active villain (F key). */
  closestTargetRequested: false,
  /** Toggle Pause Menu (Escape / P / Pause button). */
  pauseRequested: false,
  /** Optional listener used by Settings key-rebind UI so presses aren't treated as gameplay while capturing. */
  capturingKey: false,
};

const isDown = (codes: string[]) => codes.some((c) => input.keys.has(c));
const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));

export function readSleighInput(out: SleighInput): SleighInput {
  const kb = settings.keyBindings;
  const fwd = isDown([kb.forward, 'ArrowUp']);
  const bwd = isDown([kb.backward, 'ArrowDown']);
  const lft = isDown([kb.left, 'ArrowLeft']);
  const rgt = isDown([kb.right, 'ArrowRight']);
  const up = isDown([kb.climbUp]);
  const dwn = isDown([kb.climbDown, 'ControlLeft', 'ControlRight']);
  const bst = isDown([kb.boost, 'ShiftRight', 'ShiftLeft']);

  out.moveX = clamp1((rgt ? 1 : 0) - (lft ? 1 : 0) + input.joyX);
  out.moveZ = clamp1((fwd ? 1 : 0) - (bwd ? 1 : 0) + input.joyY);
  out.climb = clamp1((up ? 1 : 0) - (dwn ? 1 : 0) + input.touchClimb);
  out.boost = bst || input.touchBoost;
  return out;
}

export function bindKeyboard() {
  const down = (e: KeyboardEvent) => {
    if (input.capturingKey) return;
    const kb = settings.keyBindings;
    const preventCodes = new Set([
      kb.forward,
      kb.backward,
      kb.left,
      kb.right,
      kb.rock,
      kb.toggleTarget,
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
      'Tab',
    ]);
    if (preventCodes.has(e.code)) e.preventDefault();
    if ((e.code === kb.rock) && !e.repeat) input.rockRequested = true;
    if ((e.code === kb.toggleTarget || e.code === 'KeyC') && !e.repeat) input.toggleTargetRequested = true;
    if (e.code === kb.closestTarget && !e.repeat) input.closestTargetRequested = true;
    if ((e.code === kb.pause || e.code === 'KeyP') && !e.repeat) input.pauseRequested = true;
    input.keys.add(e.code);
  };
  const up = (e: KeyboardEvent) => input.keys.delete(e.code);
  const blur = () => {
    input.keys.clear();
    input.joyX = 0;
    input.joyY = 0;
    input.touchClimb = 0;
    input.touchBoost = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
    window.removeEventListener('blur', blur);
  };
}

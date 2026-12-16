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
  /** Quick menu/reset request on R key. */
  menuRequested: false,
};

const FORWARD = ['KeyW', 'ArrowUp'];
const BACKWARD = ['KeyS', 'ArrowDown'];
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const ROCK = ['Space'];
const BOOST = ['ShiftLeft', 'ShiftRight'];
const CLIMB_UP = ['KeyE'];
const CLIMB_DOWN = ['KeyQ', 'ControlLeft', 'ControlRight'];
const TARGET_TOGGLE = ['Tab', 'KeyC'];
const TARGET_CLOSEST = ['KeyF'];
const MENU_KEY = ['KeyR'];

const any = (codes: string[]) => codes.some((c) => input.keys.has(c));
const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));

export function readSleighInput(out: SleighInput): SleighInput {
  out.moveX = clamp1((any(RIGHT) ? 1 : 0) - (any(LEFT) ? 1 : 0) + input.joyX);
  out.moveZ = clamp1((any(FORWARD) ? 1 : 0) - (any(BACKWARD) ? 1 : 0) + input.joyY);
  out.climb = clamp1((any(CLIMB_UP) ? 1 : 0) - (any(CLIMB_DOWN) ? 1 : 0) + input.touchClimb);
  out.boost = any(BOOST) || input.touchBoost;
  return out;
}

export function bindKeyboard() {
  const preventCodes = new Set([...FORWARD, ...BACKWARD, ...LEFT, ...RIGHT, ...ROCK, ...TARGET_TOGGLE]);
  const down = (e: KeyboardEvent) => {
    if (preventCodes.has(e.code)) e.preventDefault();
    if (ROCK.includes(e.code) && !e.repeat) input.rockRequested = true;
    if (TARGET_TOGGLE.includes(e.code) && !e.repeat) input.toggleTargetRequested = true;
    if (TARGET_CLOSEST.includes(e.code) && !e.repeat) input.closestTargetRequested = true;
    if (MENU_KEY.includes(e.code) && !e.repeat) input.menuRequested = true;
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

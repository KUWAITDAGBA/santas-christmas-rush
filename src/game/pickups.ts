export type PickupKind = 'coin' | 'repair' | 'boost';

export type SkyPickup = {
  id: number;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
  spin: number;
  bobPhase: number;
  collected: boolean;
  respawnTimer: number;
};

const PICKUP_SLOTS: Array<{ x: number; y: number; z: number; kind: PickupKind }> = [
  { x: 0, y: 15, z: -26, kind: 'coin' },
  { x: -32, y: 14, z: 0, kind: 'repair' },
  { x: 32, y: 14, z: 0, kind: 'boost' },
  { x: 0, y: 16, z: 26, kind: 'coin' },
  { x: -42, y: 15, z: -42, kind: 'coin' },
  { x: 42, y: 15, z: -42, kind: 'boost' },
  { x: -42, y: 15, z: 42, kind: 'coin' },
  { x: 42, y: 15, z: 42, kind: 'repair' },
];

export function createPickups(): SkyPickup[] {
  return PICKUP_SLOTS.map((p, idx) => ({
    id: idx + 1,
    kind: p.kind,
    x: p.x,
    y: p.y,
    z: p.z,
    spin: idx * 0.8,
    bobPhase: idx * 1.1,
    collected: false,
    respawnTimer: 0,
  }));
}

export function resetPickups(pickups: SkyPickup[]) {
  for (const p of pickups) {
    p.collected = false;
    p.respawnTimer = 0;
  }
}

export function stepPickups(
  pickups: SkyPickup[],
  sleighPos: { x: number; y: number; z: number },
  dt: number,
): PickupKind | null {
  let collectedKind: PickupKind | null = null;
  for (const p of pickups) {
    p.spin += dt * 2.4;
    p.bobPhase += dt * 3.1;
    if (p.collected) {
      p.respawnTimer -= dt;
      if (p.respawnTimer <= 0) p.collected = false;
      continue;
    }
    const bobY = p.y + Math.sin(p.bobPhase) * 0.65;
    if (Math.hypot(sleighPos.x - p.x, sleighPos.y - bobY, sleighPos.z - p.z) <= 4.3) {
      p.collected = true;
      p.respawnTimer = 18;
      collectedKind = p.kind;
    }
  }
  return collectedKind;
}

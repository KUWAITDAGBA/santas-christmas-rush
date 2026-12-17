import { useId } from 'react';
import type { SceneTheme } from '../../game/levels';
import { getOutfitUpgrade, getRockUpgrade, getSleighUpgrade, type OutfitId, type RockId, type SleighId } from '../../game/upgrades';

export function SleighIllustration({ id, className = 'h-20 w-28' }: { id: SleighId; className?: string }) {
  const uid = useId();
  const hullId = `hull-${id}-${uid}`;
  const glowId = `glow-${id}-${uid}`;
  const spec = getSleighUpgrade(id);
  return (
    <svg viewBox="0 0 140 96" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={hullId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={spec.hullColor} />
          <stop offset="100%" stopColor={spec.backColor} />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={spec.lanternColor} stopOpacity="0.6" />
          <stop offset="100%" stopColor={spec.lanternColor} stopOpacity="0" />
        </radialGradient>
      </defs>
      {/* Ambient Snow Pedestal Glow */}
      <ellipse cx="70" cy="83" rx="52" ry="9" fill="rgba(186,230,253,0.18)" />
      <circle cx="112" cy="52" r="20" fill={`url(#${glowId})`} />
      {/* Twin Rocket Thrusters for Jet-Sleigh */}
      {spec.hasTwinThrusters && (
        <g>
          <polygon points="8,44 26,38 26,52" fill="#38bdf8" opacity="0.85" />
          <polygon points="12,56 28,51 28,63" fill="#7dd3fc" opacity="0.75" />
          <rect x="22" y="37" width="16" height="14" rx="4" fill="#cbd5e1" stroke="#1e293b" strokeWidth="2" />
          <rect x="24" y="49" width="16" height="13" rx="4" fill="#94a3b8" stroke="#1e293b" strokeWidth="2" />
        </g>
      )}
      {/* Gift Sack & Presents */}
      <ellipse cx="48" cy="40" rx="18" ry="15" fill="#7c4421" stroke="#3b1d0c" strokeWidth="2" />
      <rect x="42" y="23" width="14" height="14" rx="2.5" fill="#16a34a" stroke="#064e3b" strokeWidth="1.5" />
      <rect x="54" y="26" width="12" height="12" rx="2.5" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" />
      {/* Curved Runners */}
      <path
        d="M 24 76 L 106 76 Q 124 76 124 62 Q 124 55 117 55"
        fill="none"
        stroke={spec.runnerColor}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <line x1="42" y1="64" x2="39" y2="75" stroke={spec.runnerColor} strokeWidth="4" />
      <line x1="88" y1="64" x2="88" y2="75" stroke={spec.runnerColor} strokeWidth="4" />
      {/* Sculpted Sleigh Hull */}
      <path
        d="M 28 32 Q 30 64 46 66 L 98 66 Q 112 66 114 48 L 88 46 Q 80 54 64 48 L 46 32 Z"
        fill={`url(#${hullId})`}
        stroke={spec.trimColor}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Rim Highlight & Front Lantern */}
      <path d="M 30 33 L 46 33 L 64 49 L 112 49" fill="none" stroke={spec.trimColor} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="114" cy="52" r="5.5" fill={spec.lanternColor} stroke="#ffffff" strokeWidth="1.5" />
    </svg>
  );
}

export function SantaOutfitIllustration({ id, className = 'h-20 w-24' }: { id: OutfitId; className?: string }) {
  const spec = getOutfitUpgrade(id);
  return (
    <svg viewBox="0 0 110 105" className={className} aria-hidden="true">
      <ellipse cx="55" cy="95" rx="34" ry="7" fill="rgba(186,230,253,0.2)" />
      {/* Coat Shoulders & Torso */}
      <path
        d="M 24 88 C 24 62 34 54 55 54 C 76 54 86 62 86 88 Z"
        fill={spec.coatColor}
        stroke={spec.trimColor}
        strokeWidth="3"
      />
      {/* Center Fur Strip & Belt */}
      <rect x="49" y="56" width="12" height="32" rx="4" fill={spec.trimColor} opacity="0.92" />
      <rect x="26" y="72" width="58" height="8" rx="3" fill={spec.beltColor} />
      <rect x="47" y="70" width="16" height="12" rx="2.5" fill="none" stroke={spec.buckleColor} strokeWidth="3" />
      {/* Santa Face & Fluffy Beard */}
      <circle cx="55" cy="40" r="17" fill="#ffd5b8" stroke="#e2a885" strokeWidth="1.5" />
      <path d="M 36 41 Q 55 66 74 41 Q 72 59 55 62 Q 38 59 36 41 Z" fill="#ffffff" />
      <circle cx="48" cy="36" r="2.2" fill="#0f172a" />
      <circle cx="62" cy="36" r="2.2" fill="#0f172a" />
      <circle cx="55" cy="41" r="3.4" fill="#ef6f6c" />
      {/* Iconic Hat */}
      <path d="M 37 31 Q 44 10 68 12 Q 77 14 78 24 Q 68 25 66 30 Z" fill={spec.hatColor} />
      <rect x="35" y="27" width="40" height="8" rx="4" fill={spec.trimColor} />
      <circle cx="80" cy="24" r="5.5" fill={spec.trimColor} />
    </svg>
  );
}

export function RockAmmoIllustration({ id, className = 'h-20 w-24' }: { id: RockId; className?: string }) {
  const uid = useId();
  const auraId = `rock-aura-${id}-${uid}`;
  const spec = getRockUpgrade(id);
  const auraColor = spec.emissive === '#000000' ? '#94a3b8' : spec.emissive;
  return (
    <svg viewBox="0 0 110 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={auraId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={auraColor} stopOpacity="0.65" />
          <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="55" cy="48" r="42" fill={`url(#${auraId})`} />
      {id === 'frost' ? (
        <g>
          <polygon points="55,14 78,34 72,72 55,84 34,70 30,36" fill="#67e8f9" stroke="#ecfeff" strokeWidth="2.5" />
          <polygon points="55,14 78,34 55,48" fill="#a5f3fc" />
          <polygon points="55,48 78,34 72,72" fill="#0891b2" opacity="0.55" />
        </g>
      ) : id === 'peppermint' ? (
        <g>
          <circle cx="55" cy="50" r="27" fill="#fb7185" stroke="#fff1f2" strokeWidth="3" />
          <path d="M 35 34 Q 55 50 75 66" stroke="#ffffff" strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M 35 66 Q 55 50 75 34" stroke="#e11d48" strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx="67" cy="24" r="5" fill="#fde047" />
        </g>
      ) : id === 'meteor' ? (
        <g>
          <polygon
            points="55,10 65,33 90,36 71,53 77,78 55,66 33,78 39,53 20,36 45,33"
            fill="#fde047"
            stroke="#fffbeb"
            strokeWidth="2.5"
          />
          <circle cx="55" cy="48" r="14" fill="#f59e0b" opacity="0.65" />
          <circle cx="30" cy="22" r="3" fill="#fef08a" />
          <circle cx="84" cy="25" r="2.5" fill="#fef08a" />
        </g>
      ) : (
        <g>
          <polygon points="48,20 75,26 84,52 68,78 36,76 26,48 34,27" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="2.5" />
          <polygon points="48,20 75,26 56,46 34,27" fill="#cbd5e1" opacity="0.5" />
          <polygon points="56,46 84,52 68,78" fill="#475569" opacity="0.5" />
        </g>
      )}
    </svg>
  );
}

export function RealmIllustration({ theme, isBoss, className = 'h-20 w-28' }: { theme: SceneTheme; isBoss: boolean; className?: string }) {
  if (isBoss || theme === 'boss') {
    return (
      <svg viewBox="0 0 140 88" className={className} aria-hidden="true">
        <rect width="140" height="88" rx="14" fill="#1f1219" />
        <ellipse cx="70" cy="72" rx="58" ry="12" fill="#9a3412" opacity="0.55" />
        <polygon points="36,74 70,18 104,74" fill="#27272a" stroke="#52525b" strokeWidth="2" />
        <polygon points="58,38 70,18 82,38 70,33" fill="#f97316" opacity="0.85" />
        {/* Cookie King Crown */}
        <polygon points="50,62 56,46 70,54 84,46 90,62" fill="#fbbf24" stroke="#78350f" strokeWidth="2" />
        <circle cx="24" cy="24" r="7" fill="#fde68a" opacity="0.8" />
      </svg>
    );
  }
  if (theme === 'alpine') {
    return (
      <svg viewBox="0 0 140 88" className={className} aria-hidden="true">
        <rect width="140" height="88" rx="14" fill="#0d2630" />
        <path d="M 8 24 Q 48 6 90 22 T 134 16" fill="none" stroke="#5eead4" strokeWidth="5" opacity="0.45" strokeLinecap="round" />
        <polygon points="10,74 44,24 78,74" fill="#1e3a5f" />
        <polygon points="32,42 44,24 56,42" fill="#e0f2fe" />
        <polygon points="62,74 98,18 134,74" fill="#164e63" />
        <polygon points="84,38 98,18 112,38" fill="#f0f9ff" />
        <polygon points="58,86 70,64 82,86" fill="#38bdf8" />
      </svg>
    );
  }
  if (theme === 'candy') {
    return (
      <svg viewBox="0 0 140 88" className={className} aria-hidden="true">
        <rect width="140" height="88" rx="14" fill="#241530" />
        <ellipse cx="70" cy="74" rx="56" ry="10" fill="#864d6d" />
        {/* Cupcake House & Lollipops */}
        <circle cx="30" cy="36" r="11" fill="#e11d48" stroke="#fff1f2" strokeWidth="2.5" />
        <line x1="30" y1="47" x2="30" y2="70" stroke="#ffffff" strokeWidth="3.5" />
        <rect x="50" y="48" width="40" height="24" rx="4" fill="#b86b77" />
        <path d="M 46 50 Q 70 16 94 50 Z" fill="#f472b6" stroke="#ffffff" strokeWidth="2.5" />
        <circle cx="70" cy="28" r="5" fill="#fef08a" />
        <circle cx="110" cy="38" r="10" fill="#38bdf8" stroke="#ffffff" strokeWidth="2.5" />
        <line x1="110" y1="48" x2="110" y2="70" stroke="#ffffff" strokeWidth="3.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 140 88" className={className} aria-hidden="true">
      <rect width="140" height="88" rx="14" fill="#101f3d" />
      <circle cx="26" cy="22" r="9" fill="#fef3c7" opacity="0.88" />
      <ellipse cx="70" cy="76" rx="60" ry="10" fill="#cbd5e1" />
      {/* Cozy Cottage & Christmas Tree */}
      <rect x="24" y="48" width="34" height="24" rx="3" fill="#c94a42" />
      <polygon points="19,50 41,28 63,50" fill="#f8fafc" />
      <rect x="36" y="54" width="10" height="10" rx="2" fill="#fde047" />
      <polygon points="82,68 100,24 118,68" fill="#166534" />
      <polygon points="86,52 100,20 114,52" fill="#15803d" />
      <circle cx="100" cy="18" r="4" fill="#fde047" />
    </svg>
  );
}

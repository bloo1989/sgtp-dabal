const GOLD = "#eab308";
const GOLD_DARK = "#ca8a04";
const INK = "#0a0a0a";

function starPoints(cx: number, cy: number, outer: number, inner: number, spikes: number): string {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / spikes) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(" ");
}

/** Le rond noir avec soleil et excavatrice */
function Mark() {
  return (
    <g>
      <circle cx="50" cy="50" r="49" fill={INK} />
      <polygon points={starPoints(50, 50, 44, 19, 12)} fill={GOLD} />
      {/* Excavatrice (silhouette noire) */}
      <path d="M42 52 L15 20 L24 13 L50 44 Z" fill={INK} />
      <path d="M15 20 L9 36 L17 38 L21 23 Z" fill={INK} />
      <path d="M9 36 L3 49 L17 46 L14 39 Z" fill={INK} />
      <rect x="48" y="32" width="20" height="18" rx="2" fill={INK} />
      <rect x="52" y="36" width="10" height="8" rx="1" fill={GOLD} />
      <rect x="34" y="49" width="38" height="13" rx="2" fill={INK} />
      <rect x="64" y="42" width="4" height="7" fill={INK} />
      <rect x="24" y="61" width="54" height="15" rx="7.5" fill={INK} />
      <circle cx="35" cy="68.5" r="3.8" fill={GOLD} />
      <circle cx="51" cy="68.5" r="3.8" fill={GOLD} />
      <circle cx="67" cy="68.5" r="3.8" fill={GOLD} />
    </g>
  );
}

/** Logo complet : rond + mot-symbole SGTP-DABAL */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 100" className={className} role="img" aria-label="SGTP-DABAL — Société Générale des Travaux Publics">
      <Mark />
      <rect x="112" y="6" width="242" height="88" fill="#ffffff" stroke={GOLD} strokeWidth="3" />
      <text x="233" y="44" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, Arial, sans-serif" fontWeight="900" fontSize="34" letterSpacing="-1" fill={INK}>
        SGTP-DABAL
      </text>
      <text x="233" y="63" textAnchor="middle" fontFamily="ui-sans-serif, system-ui, Arial, sans-serif" fontWeight="700" fontSize="8.5" letterSpacing="0.5" fill={INK}>
        SOCIÉTÉ GÉNÉRALE DES TRAVAUX PUBLICS
      </text>
      <text x="233" y="84" textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif" fontStyle="italic" fontWeight="700" fontSize="18" fill={GOLD_DARK}>
        Pour nous, Vous servir
      </text>
    </svg>
  );
}

/** Juste le rond (favicon, header mobile…) */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="SGTP-DABAL">
      <Mark />
    </svg>
  );
}

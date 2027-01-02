export function PixelMjolnirIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Subtle electric glow behind hammer */}
      <rect x="2" y="2" width="1" height="1" fill="#38BDF8" />
      <rect x="13" y="3" width="1" height="1" fill="#FACC15" />
      {/* Mjölnir Head */}
      <rect x="3" y="3" width="10" height="5" fill="#94A3B8" />
      <rect x="4" y="2" width="8" height="1" fill="#CBD5E1" />
      <rect x="4" y="8" width="8" height="1" fill="#64748B" />
      {/* Top highlight & glowing lightning rune */}
      <rect x="4" y="3" width="8" height="1" fill="#E2E8F0" />
      <rect x="7" y="4" width="2" height="1" fill="#38BDF8" />
      <rect x="6" y="5" width="2" height="1" fill="#7DD3FC" />
      <rect x="7" y="6" width="2" height="1" fill="#38BDF8" />
      {/* Leather Handle */}
      <rect x="7" y="9" width="2" height="5" fill="#92400E" />
      <rect x="7" y="10" width="1" height="1" fill="#B45309" />
      <rect x="7" y="12" width="1" height="1" fill="#B45309" />
      {/* Pommel */}
      <rect x="6" y="14" width="4" height="1" fill="#CBD5E1" />
    </svg>
  );
}

export function PixelStormbreakerIcon({ size = 18 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* Lightning sparks */}
      <rect x="13" y="2" width="1" height="1" fill="#FACC15" />
      <rect x="2" y="5" width="1" height="1" fill="#38BDF8" />
      {/* Groot Wooden Handle */}
      <rect x="7" y="2" width="2" height="13" fill="#92400E" />
      <rect x="7" y="10" width="1" height="2" fill="#B45309" />
      <rect x="8" y="12" width="1" height="2" fill="#78350F" />
      {/* Hammer Back (Left) */}
      <rect x="3" y="3" width="4" height="4" fill="#64748B" />
      <rect x="4" y="3" width="3" height="1" fill="#94A3B8" />
      {/* Uru Axe Blade (Right) */}
      <rect x="9" y="2" width="3" height="6" fill="#CBD5E1" />
      <rect x="12" y="1" width="1" height="8" fill="#E2E8F0" />
      {/* Electric Blue Sharp Edge */}
      <rect x="13" y="2" width="1" height="6" fill="#38BDF8" />
      {/* Center Binding */}
      <rect x="7" y="4" width="2" height="2" fill="#38BDF8" />
    </svg>
  );
}

export function PixelWeaponIcon({
  skin,
  size = 18,
}: {
  skin: string;
  size?: number;
}) {
  if (skin === "stormbreaker" || skin === "awakened") {
    return <PixelStormbreakerIcon size={size} />;
  }
  return <PixelMjolnirIcon size={size} />;
}

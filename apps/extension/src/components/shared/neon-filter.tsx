export const NeonFilter = ({ id }: { id: string }) => (
  <svg aria-hidden className="pointer-events-none absolute size-0">
    <filter id={id} x="-30%" y="-80%" width="160%" height="260%" colorInterpolationFilters="sRGB">
      <feMorphology in="SourceAlpha" operator="erode" radius="0.9" result="core" />
      <feComposite in="SourceAlpha" in2="core" operator="out" result="tube" />
      <feMorphology in="tube" operator="dilate" radius="0.6" result="glass" />
      <feFlood style={{ floodColor: "var(--neon-wide, #7b3dff)" }} />
      <feComposite in2="glass" operator="in" result="outer" />
      <feGaussianBlur in="outer" stdDeviation="7" result="haze" />
      <feFlood style={{ floodColor: "var(--neon-near, #21d4ff)" }} />
      <feComposite in2="glass" operator="in" result="inner" />
      <feGaussianBlur in="inner" stdDeviation="2.2" result="halo" />
      <feFlood style={{ floodColor: "var(--neon-hot, #f0fdff)" }} />
      <feComposite in2="tube" operator="in" result="filament" />
      <feMerge>
        <feMergeNode in="haze" />
        <feMergeNode in="haze" />
        <feMergeNode in="halo" />
        <feMergeNode in="halo" />
        <feMergeNode in="inner" />
        <feMergeNode in="filament" />
      </feMerge>
    </filter>
  </svg>
);
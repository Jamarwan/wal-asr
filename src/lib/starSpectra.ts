export const STAR_SPECTRA: Record<
  string,
  { core: string; glow: string; tint: string; isSuperBright?: boolean }
> = {
  sirius: { core: '#FFFFFF', glow: '#60A5FA', tint: 'rgba(96, 165, 250, 0.45)', isSuperBright: true },
  canopus: { core: '#FFFFFF', glow: '#93C5FD', tint: 'rgba(147, 197, 253, 0.40)', isSuperBright: true },
  arcturus: { core: '#FFFBEB', glow: '#F59E0B', tint: 'rgba(245, 158, 11, 0.45)', isSuperBright: true },
  vega: { core: '#FFFFFF', glow: '#93C5FD', tint: 'rgba(147, 197, 253, 0.45)', isSuperBright: true },
  capella: { core: '#FFFBEB', glow: '#FBBF24', tint: 'rgba(251, 191, 36, 0.45)', isSuperBright: true },
  rigel: { core: '#FFFFFF', glow: '#38BDF8', tint: 'rgba(56, 189, 248, 0.50)', isSuperBright: true },
  procyon: { core: '#FFFBEB', glow: '#FDE047', tint: 'rgba(253, 224, 71, 0.40)' },
  betelgeuse: { core: '#FEF3C7', glow: '#EF4444', tint: 'rgba(239, 68, 68, 0.55)', isSuperBright: true },
  altair: { core: '#FFFFFF', glow: '#E2E8F0', tint: 'rgba(226, 232, 240, 0.35)' },
  aldebaran: { core: '#FFFBEB', glow: '#F97316', tint: 'rgba(249, 115, 22, 0.48)' },
  antares: { core: '#FEF2F2', glow: '#DC2626', tint: 'rgba(220, 38, 38, 0.52)' },
  spica: { core: '#FFFFFF', glow: '#60A5FA', tint: 'rgba(96, 165, 250, 0.45)' },
  pollux: { core: '#FFFBEB', glow: '#FB923C', tint: 'rgba(251, 146, 60, 0.42)' },
  fomalhaut: { core: '#FFFFFF', glow: '#A5F3FC', tint: 'rgba(165, 243, 252, 0.38)' },
  deneb: { core: '#FFFFFF', glow: '#E0F2FE', tint: 'rgba(224, 242, 254, 0.40)' },
  regulus: { core: '#FFFFFF', glow: '#38BDF8', tint: 'rgba(56, 189, 248, 0.45)' },
  polaris: { core: '#FFFBEB', glow: '#FDE68A', tint: 'rgba(253, 230, 138, 0.35)' },
};

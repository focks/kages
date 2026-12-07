// The 16 colour roles every Kages system styles its components with. Its own module so design.ts and the
// design-system layer can both import it without a cycle (each needs it at module load).
export const COLOR_ROLES = ["paper", "surface", "sunken", "line", "line-control", "ink", "ink-muted", "accent", "accent-ink", "accent-soft", "wire", "wire-soft", "success", "danger", "danger-soft", "focus"] as const;
export type ColorRole = (typeof COLOR_ROLES)[number];

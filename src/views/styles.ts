import { css } from 'styled-components'

/** Converts a 3- or 6-digit hex color to rgba() without pulling in `polished`. */
export function withAlpha(hex: string, alpha: number): string {
  const clean = hex.trim().replace(/^#/, '')
  const full =
    clean.length === 3
      ? `${clean[0]}${clean[0]}${clean[1]}${clean[1]}${clean[2]}${clean[2]}`
      : clean
  if (full.length !== 6) return hex
  const r = Number.parseInt(full.slice(0, 2), 16)
  const g = Number.parseInt(full.slice(2, 4), 16)
  const b = Number.parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// Follows poi's vibrant surface variables (`--poi-background-color` and
// `--bp-surface-background-color-default-*`) with flat theme fallbacks so
// standard, translucent, light, and dark poi windows render cleanly.

export const poiSurface = (fallback: string) => css`
  background-color: var(--poi-background-color, ${fallback});
  backdrop-filter: blur(12px);
`

export const controlSurface = (
  state: 'rest' | 'hover' | 'active',
  fallback: string,
) => css`
  background-color: var(
    --bp-surface-background-color-default-${state},
    ${fallback}
  );
`

export const scrollbarStyle = css`
  &::-webkit-scrollbar {
    width: 10px;
    height: 10px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.GRAY4
        : props.theme.GRAY1};
    border-radius: 5px;
    border: 2px solid transparent;
    background-clip: content-box;

    &:hover {
      background: ${(props) =>
        props.theme.variant === 'light'
          ? props.theme.GRAY2
          : props.theme.GRAY3};
      background-clip: content-box;
    }
  }

  scrollbar-width: thin;
  scrollbar-color: ${(props) =>
      props.theme.variant === 'light'
        ? props.theme.GRAY4
        : props.theme.GRAY1}
    transparent;
`

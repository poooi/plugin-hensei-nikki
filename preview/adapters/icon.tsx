import React from 'react'

const ICON_COLORS: Record<number, { bg: string; fg: string; glyph: string }> = {
  1: { bg: '#b83b3b', fg: '#ffe3e3', glyph: '砲' },
  3: { bg: '#8a2525', fg: '#ffc9c9', glyph: '大' },
  5: { bg: '#2c6fb8', fg: '#dceeff', glyph: '雷' },
  6: { bg: '#2a8f5c', fg: '#d9ffea', glyph: '戦' },
  8: { bg: '#2c7aa8', fg: '#daf2ff', glyph: '攻' },
  9: { bg: '#c99f1c', fg: '#fff8d4', glyph: '偵' },
  10: { bg: '#2b8a84', fg: '#d7fffa', glyph: '水' },
  11: { bg: '#c46c1f', fg: '#ffead4', glyph: '電' },
  13: { bg: '#c45b20', fg: '#ffe8d6', glyph: '三' },
  14: { bg: '#5a6f82', fg: '#e3edf5', glyph: '修' },
  16: { bg: '#4e8a4e', fg: '#e3ffe3', glyph: '高' },
  19: { bg: '#a87d2e', fg: '#fff3d4', glyph: '缶' },
  32: { bg: '#7d5b42', fg: '#ffebdb', glyph: '見' },
}

export const SlotitemIcon = ({
  slotitemId = 0,
  className,
  alt,
}: {
  slotitemId?: number
  className?: string
  alt?: string
}) => {
  const palette = ICON_COLORS[slotitemId] ?? {
    bg: '#4b5b6b',
    fg: '#e8edf2',
    glyph: slotitemId > 0 ? String(slotitemId) : '?',
  }
  const hasLabel = typeof alt === 'string' && alt.length > 0
  return (
    <span
      role={hasLabel ? 'img' : undefined}
      aria-label={hasLabel ? alt : undefined}
      aria-hidden={hasLabel ? undefined : true}
      className={className}
      data-slotitem={slotitemId}
      style={{
        alignItems: 'center',
        background: palette.bg,
        borderRadius: 4,
        color: palette.fg,
        display: 'inline-flex',
        fontSize: palette.glyph.length > 1 ? 9 : 11,
        fontWeight: 700,
        height: 20,
        justifyContent: 'center',
        lineHeight: 1,
        userSelect: 'none',
        width: 20,
      }}
    >
      {palette.glyph}
    </span>
  )
}

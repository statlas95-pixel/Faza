import { useState, type ReactNode } from 'react'

export type ClayAccent = 'sage' | 'ochre' | 'terracotta' | 'teal'
export type ClayNode = { id: string; title: string; description: ReactNode; accent?: ClayAccent }

export function useClaySelection() {
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [focused, setFocused] = useState<string | null>(null)
  return {
    active: hovered ?? focused ?? selected,
    bind(id: string) {
      return {
        'aria-pressed': selected === id,
        onPointerEnter: (event: React.PointerEvent) => { if (event.pointerType === 'mouse') setHovered(id) },
        onPointerLeave: () => setHovered(null),
        onFocus: (event: React.FocusEvent) => { if (event.currentTarget.matches(':focus-visible')) setFocused(id) },
        onBlur: () => setFocused(null),
        onClick: () => setSelected((current) => current === id ? null : id),
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.key === 'Escape') {
            setSelected(null)
            setHovered(null)
            setFocused(null)
          }
        },
      }
    },
  }
}

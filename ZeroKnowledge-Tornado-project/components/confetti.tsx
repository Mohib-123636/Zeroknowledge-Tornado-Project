"use client"

import { useEffect, useState } from "react"

interface Piece {
  id: number
  left: number
  delay: number
  duration: number
  color: string
  size: number
}

const COLORS = [
  "oklch(0.58 0.22 25)",
  "oklch(0.68 0.18 35)",
  "oklch(0.75 0.12 60)",
  "oklch(0.96 0.01 20)",
]

export function Confetti({ fire }: { fire: number }) {
  const [pieces, setPieces] = useState<Piece[]>([])

  useEffect(() => {
    if (fire === 0) return
    const next: Piece[] = Array.from({ length: 80 }, (_, i) => ({
      id: fire * 1000 + i,
      left: Math.random() * 100,
      delay: Math.random() * 0.4,
      duration: 1.6 + Math.random() * 1.4,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      size: 6 + Math.random() * 8,
    }))
    setPieces(next)
    const t = setTimeout(() => setPieces([]), 3500)
    return () => clearTimeout(t)
  }, [fire])

  if (pieces.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 rounded-sm"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.color,
            animation: `confetti-fall ${p.duration}s ${p.delay}s linear forwards`,
          }}
        />
      ))}
    </div>
  )
}

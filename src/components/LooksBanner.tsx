import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent } from 'react'
import { getHeroLooks, type HeroLookItem } from '../services/heroLooks'
import './LooksBanner.css'
import React from 'react'

const DEFAULT_LOOKS: HeroLookItem[] = [
  { name: 'Preto e Rosa', piece: 'Macaquinho', image: '/looks-otimizados/look-preto.jpg', color: '#9BAA70' },
  { name: 'Marrom', piece: 'Short + top', image: '/looks-otimizados/look-marrom.jpg', color: '#684438' },
  { name: 'Verde', piece: 'Top', image: '/looks-otimizados/look-verde.jpg', color: '#172329' },
  { name: 'Branco', piece: 'Camisetas', image: '/looks-otimizados/look-branco.jpg', color: '#DDA4C4' },
  { name: 'Preto e Bege', piece: 'Corta vento', image: '/looks-otimizados/look-casaco.jpg', color: '#62B9C4' },
]

type LensState = {
  x: number
  y: number
  px: number
  py: number
  on: boolean
}

export default function LooksBanner() {
  const [looks, setLooks] = useState<HeroLookItem[]>(DEFAULT_LOOKS)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const [lens, setLens] = useState<LensState>({ x: 0, y: 0, px: 50, py: 50, on: false })
  const stageRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    let cancelled = false

    getHeroLooks()
      .then(remoteLooks => {
        if (cancelled || remoteLooks.length === 0) return
        setLooks(prev => {
          const sameOrderAndImages =
            prev.length === remoteLooks.length &&
            prev.every(
              (item, idx) =>
                item.image === remoteLooks[idx].image &&
                item.name === remoteLooks[idx].name &&
                item.piece === remoteLooks[idx].piece &&
                item.color === remoteLooks[idx].color
            )
          return sameOrderAndImages ? prev : remoteLooks
        })
      })
      .catch(() => {
        // Mantém os looks padrão em caso de falha na rede
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    looks.forEach(item => {
      if (!item.image) return
      const img = new Image()
      img.decoding = 'async'
      img.src = item.image
      if (typeof img.decode === 'function') {
        img.decode().catch(() => {
          // Ignora falhas de decodificação antecipada
        })
      }
    })
  }, [looks])

  useEffect(() => {
    if (active >= looks.length && looks.length > 0) {
      setActive(0)
    }
  }, [active, looks.length])

  useEffect(() => {
    if (paused || looks.length === 0) return
    const t = window.setInterval(() => setActive(c => (c + 1) % looks.length), 4500)
    return () => window.clearInterval(t)
  }, [paused, looks.length])

  const moveLens = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !stageRef.current) return
    const r = stageRef.current.getBoundingClientRect()
    const x = e.clientX - r.left
    const y = e.clientY - r.top
    const px = r.width > 0 ? (x / r.width) * 100 : 50
    const py = r.height > 0 ? (y / r.height) * 100 : 50
    setLens({ x, y, px, py, on: true })
  }

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (looks.length === 0) return
    let nextIndex: number | null = null

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault()
      nextIndex = (index + 1) % looks.length
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault()
      nextIndex = (index - 1 + looks.length) % looks.length
    } else if (e.key === 'Home') {
      e.preventDefault()
      nextIndex = 0
    } else if (e.key === 'End') {
      e.preventDefault()
      nextIndex = looks.length - 1
    }

    if (nextIndex !== null) {
      setActive(nextIndex)
      tabRefs.current[nextIndex]?.focus()
    }
  }

  const current = looks[active] ?? DEFAULT_LOOKS[0]

  return (
    <section className="hero" id="inicio" style={{ '--look': current.color } as CSSProperties}>
      <div className="hero-text">
        <p className="hero-kicker">Moda fitness</p>
        <h1>Roupa que acompanha cada movimento.</h1>
        <p className="hero-sub">
          Leggings, tops e conjuntos com caimento firme e tecido que não marca.
          Escolha uma cor na arara e veja o look de perto.
        </p>
        <a href="#colecao" className="solar-button">Ver a coleção</a>
      </div>

      <div className="hero-visual">
        <div
          className="stage"
          ref={stageRef}
          onPointerMove={moveLens}
          onPointerLeave={() => setLens(l => ({ ...l, on: false }))}
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {looks.map((l, i) => {
            const isCurrent = i === active
            const isFirst = i === 0
            return (
              <img
                key={l.id ?? `${l.name}-${i}`}
                src={l.image}
                alt={`Look ${l.name}`}
                loading="eager"
                decoding={isFirst ? 'sync' : 'async'}
                fetchPriority={isFirst ? 'high' : undefined}
                className={`stage-photo ${isCurrent ? 'on' : ''}`}
                style={{ backgroundColor: l.color }}
              />
            )
          })}

          {lens.on && (
            <div
              className="lens on"
              style={{
                transform: `translate(${lens.x - 80}px, ${lens.y - 80}px)`,
                backgroundImage: `url(${current.image})`,
                backgroundPosition: `${lens.px}% ${lens.py}%`,
              }}
            />
          )}

          <div className="stage-caption">
            <strong>{current.name}</strong>
            <span>{current.piece}</span>
          </div>
        </div>

        <div className="rack" role="tablist" aria-label="Escolher look">
          <div className="rack-rail" />
          {looks.map((l, i) => (
            <button
              key={l.id ?? `${l.name}-${i}`}
              ref={el => {
                tabRefs.current[i] = el
              }}
              type="button"
              role="tab"
              aria-selected={i === active}
              tabIndex={i === active ? 0 : -1}
              className={`rack-item ${i === active ? 'on' : ''}`}
              onClick={() => setActive(i)}
              onKeyDown={e => handleTabKeyDown(e, i)}
              style={{ '--c': l.color } as CSSProperties}
            >
              <span className="rack-hook" />
              <span
                className="rack-thumb"
                style={{ backgroundColor: l.color, backgroundImage: `url(${l.image})` }}
              />
              <span className="rack-name">{l.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
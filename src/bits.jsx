// Small motion pieces modelled on React Bits components:
// CountUp, RotatingText, ClickSpark, ScrollVelocity, Stack.
import React, { useEffect, useRef, useState, useCallback } from 'react'
import {
  motion, AnimatePresence, useMotionValue, useTransform, useScroll, useVelocity,
  useSpring, useAnimationFrame, useReducedMotion,
} from 'motion/react'

/* ---------- CountUp ---------- */
export function CountUp({ value, format = (n) => Math.round(n).toLocaleString('en-IN'), duration = 520 }) {
  const [shown, setShown] = useState(value)
  const cur = useRef(value)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) { cur.current = value; setShown(value); return }
    const from = cur.current, to = value, start = performance.now()
    let raf
    const tick = (t) => {
      const p = Math.min(1, (t - start) / duration)
      const e = 1 - Math.pow(1 - p, 3)
      cur.current = from + (to - from) * e
      setShown(cur.current)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value, duration, reduce])
  return <span className="tnum">{format(shown)}</span>
}

/* ---------- RotatingText ---------- */
export function RotatingText({ words, interval = 2600, className = '' }) {
  const [i, setI] = useState(0)
  const reduce = useReducedMotion()
  useEffect(() => {
    const t = setInterval(() => setI((n) => (n + 1) % words.length), interval)
    return () => clearInterval(t)
  }, [words.length, interval])
  const word = words[i]
  return (
    <span className={`rot ${className}`} aria-live="polite">
      <span className="sr-only">{word}</span>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={word} className="rot-word" aria-hidden="true">
          {Array.from(word).map((ch, k) => (
            <motion.span
              key={k}
              className="rot-ch"
              initial={reduce ? { opacity: 0 } : { y: '105%' }}
              animate={reduce ? { opacity: 1 } : { y: 0 }}
              exit={reduce ? { opacity: 0 } : { y: '-110%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 420, delay: k * 0.016 }}
            >{ch === ' ' ? ' ' : ch}</motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/* ---------- ClickSpark ---------- */
export function ClickSpark({ children, color = '#0081a7', count = 8, radius = 18, size = 9, duration = 380 }) {
  const wrap = useRef(null)
  const canvas = useRef(null)
  const sparks = useRef([])
  const raf = useRef(0)

  const draw = useCallback((ts) => {
    const cv = canvas.current
    if (!cv) return
    const ctx = cv.getContext('2d')
    ctx.clearRect(0, 0, cv.width, cv.height)
    sparks.current = sparks.current.filter((s) => {
      const el = ts - s.t
      if (el >= duration) return false
      const p = el / duration
      const e = p * (2 - p)
      const dist = e * radius + 4
      const len = size * (1 - e)
      const x1 = s.x + dist * Math.cos(s.a), y1 = s.y + dist * Math.sin(s.a)
      const x2 = s.x + (dist + len) * Math.cos(s.a), y2 = s.y + (dist + len) * Math.sin(s.a)
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.lineCap = 'round'
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
      return true
    })
    if (sparks.current.length) raf.current = requestAnimationFrame(draw)
  }, [color, duration, radius, size])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const onClick = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cv = canvas.current, r = wrap.current.getBoundingClientRect()
    const pad = 30
    cv.width = r.width + pad * 2; cv.height = r.height + pad * 2
    const x = e.clientX ? e.clientX - r.left + pad : r.width / 2 + pad
    const y = e.clientY ? e.clientY - r.top + pad : r.height / 2 + pad
    const t = performance.now()
    for (let i = 0; i < count; i++) sparks.current.push({ x, y, a: (2 * Math.PI * i) / count, t })
    cancelAnimationFrame(raf.current)
    raf.current = requestAnimationFrame(draw)
  }

  return (
    <span ref={wrap} className="spark-wrap" onClickCapture={onClick}>
      <canvas ref={canvas} className="spark-canvas" aria-hidden="true" />
      {children}
    </span>
  )
}

/* ---------- ScrollVelocity (marquee) ---------- */
const wrapN = (min, max, v) => { const r = max - min; return ((((v - min) % r) + r) % r) + min }

export function ScrollVelocity({ children, baseVelocity = -40, className = '' }) {
  const baseX = useMotionValue(0)
  const { scrollY } = useScroll()
  const vel = useVelocity(scrollY)
  const smooth = useSpring(vel, { damping: 50, stiffness: 400 })
  const factor = useTransform(smooth, [0, 1000], [0, 4], { clamp: false })
  const copy = useRef(null)
  const [w, setW] = useState(0)
  const dir = useRef(1)
  const reduce = useReducedMotion()

  useEffect(() => {
    const m = () => copy.current && setW(copy.current.offsetWidth)
    m(); window.addEventListener('resize', m)
    return () => window.removeEventListener('resize', m)
  }, [])

  const x = useTransform(baseX, (v) => (w ? `${wrapN(-w, 0, v)}px` : '0px'))

  useAnimationFrame((_, delta) => {
    if (reduce) return
    let by = dir.current * baseVelocity * (delta / 1000)
    if (factor.get() < 0) dir.current = -1
    else if (factor.get() > 0) dir.current = 1
    by += dir.current * by * factor.get()
    baseX.set(baseX.get() + by)
  })

  return (
    <div className={`marquee ${className}`}>
      <motion.div className="marquee-track" style={{ x }}>
        {[0, 1, 2, 3].map((k) => (
          <span key={k} ref={k === 0 ? copy : null} className="marquee-copy" aria-hidden={k > 0}>{children}</span>
        ))}
      </motion.div>
    </div>
  )
}

/* ---------- Stack (card pile) ---------- */
function StackCard({ children, onSend, depth, total }) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotX = useTransform(y, [-100, 100], [14, -14])
  const rotY = useTransform(x, [-100, 100], [-14, 14])
  const top = depth === 0
  return (
    <motion.div
      className="stack-card"
      style={{ x, y, rotateX: rotX, rotateY: rotY, zIndex: total - depth }}
      animate={{ rotateZ: depth === 0 ? 0 : (depth % 2 ? 3.5 : -3) * depth, scale: 1 - depth * 0.04, y: depth * 7 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      drag={top}
      dragConstraints={{ top: 0, bottom: 0, left: 0, right: 0 }}
      dragElastic={0.6}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 70 || Math.abs(info.offset.y) > 70) onSend()
        else { x.set(0); y.set(0) }
      }}
      whileTap={top ? { cursor: 'grabbing' } : undefined}
    >
      {children}
    </motion.div>
  )
}

export function Stack({ items, render }) {
  const [order, setOrder] = useState(items.map((_, i) => i))
  const send = () => setOrder((o) => [...o.slice(1), o[0]])
  return (
    <div className="stack" style={{ perspective: 700 }}>
      {order.slice().reverse().map((idx) => {
        const depth = order.indexOf(idx)
        return (
          <StackCard key={items[idx].id} depth={depth} total={order.length} onSend={send}>
            {render(items[idx], depth === 0, send)}
          </StackCard>
        )
      })}
    </div>
  )
}

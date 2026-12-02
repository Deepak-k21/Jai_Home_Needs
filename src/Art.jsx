// Product art: a real photo when we have one, otherwise the drawn pack.
//
// Photos for everyone (works on the deployed link): put a file in
//   src/assets/products/<slug>.jpg   (also .jpeg .png .webp)
// where <slug> is brand + name in lowercase-with-dashes, e.g. "aavin-toned-milk.jpg".
// The admin page shows each product's slug.
//
// Photos uploaded from the admin page are kept in this browser only.
import React, { useState } from 'react'
import Pack from './Pack.jsx'
import KIND from './assets/photo-kind.json'

const files = import.meta.glob('./assets/products/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, query: '?url', import: 'default' })
const BY_SLUG = Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase(), url]))

export const slugOf = (p) => `${p.brand} ${p.name}`.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const photoOf = (p) => p.image || BY_SLUG[slugOf(p)] || null
/** 'pack' = product packshot on a plain background, 'scene' = a photo with its own surroundings */
export const photoKind = (p) => (p.image ? 'pack' : BY_SLUG[slugOf(p)] ? (KIND[slugOf(p)] || 'pack') : null)

export default function Art({ p, className = '' }) {
  const src = photoOf(p)
  const [broken, setBroken] = useState(false)
  if (src && !broken) {
    return <img className={`${className} photo photo-${photoKind(p)}`} src={src} alt={`${p.brand} ${p.name}`} loading="lazy" decoding="async" onError={() => setBroken(true)} />
  }
  return <Pack p={p} className={className} />
}

/** shrink an uploaded photo so it fits comfortably in browser storage */
export function fileToSmallDataUrl(file, max = 420) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s)
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.82))
    }
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that image')) }
    img.src = url
  })
}

import React from 'react'

const hex = (h) => h.replace('#', '').match(/.{2}/g).map((x) => parseInt(x, 16))
const toHex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)) }
const lum = (h) => { const [r, g, b] = hex(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255 }

const LABEL = '#fffaf0'
const INK = '#1c1a17'

function Label({ x, y, w, h, brand, size, rx = 3 }) {
  const long = brand.length > 8
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={rx} fill={LABEL} />
      <text x={x + w / 2} y={y + h * 0.5} textAnchor="middle" fontFamily="Familjen Grotesk, sans-serif" fontWeight="700" fontSize="8.5" fill={INK}
        {...(long ? { textLength: w - 6, lengthAdjust: 'spacingAndGlyphs' } : {})}>{brand.toUpperCase()}</text>
      {size && h > 20 && (
        <text x={x + w / 2} y={y + h * 0.5 + 10} textAnchor="middle" fontFamily="IBM Plex Mono, monospace" fontSize="6.5" fill="#5b554b">{size}</text>
      )}
    </g>
  )
}

export default function Pack({ p, className }) {
  const c = p.color
  const d = mix(c, '#000000', 0.28)
  const l = mix(c, '#ffffff', 0.25)
  const light = lum(c) > 0.78
  const edge = light ? mix(c, '#000000', 0.2) : 'none'
  const sw = light ? 1 : 0
  const brand = p.brand
  let body

  switch (p.pack) {
    case 'pouch':
      body = (<>
        <path d="M20 24 L80 24 Q85 66 82 108 Q50 113 18 108 Q15 66 20 24 Z" fill={c} stroke={edge} strokeWidth={sw} />
        <rect x="19" y="14" width="62" height="11" rx="1.5" fill={d} />
        {[24, 32, 40, 48, 56, 64, 72].map((x) => <line key={x} x1={x} y1="15" x2={x} y2="24" stroke={c} strokeWidth="1" opacity=".5" />)}
        <path d="M27 30 Q25 66 27 100" stroke="#fff" strokeOpacity=".18" strokeWidth="4" fill="none" strokeLinecap="round" />
        <Label x={25} y={52} w={50} h={34} brand={brand} size={p.size} />
      </>)
      break
    case 'bottle':
      body = (<>
        <rect x="41" y="6" width="18" height="11" rx="2" fill={INK} />
        <path d="M40 17 L60 17 L60 30 Q74 36 74 48 L74 104 Q74 110 68 110 L32 110 Q26 110 26 104 L26 48 Q26 36 40 30 Z" fill={c} stroke={edge} strokeWidth={sw} />
        <rect x="31" y="44" width="4" height="56" rx="2" fill="#fff" opacity=".2" />
        <Label x={29} y={58} w={42} h={32} brand={brand} size={p.size} />
      </>)
      break
    case 'jar':
      body = (<>
        <rect x="23" y="20" width="54" height="14" rx="3" fill={d} />
        <rect x="20" y="31" width="60" height="79" rx="11" fill={c} stroke={edge} strokeWidth={sw} />
        <rect x="25" y="38" width="4" height="64" rx="2" fill="#fff" opacity=".22" />
        <Label x={23} y={54} w={54} h={32} brand={brand} size={p.size} />
      </>)
      break
    case 'box':
      body = (<>
        <polygon points="22,26 34,16 90,16 78,26" fill={l} />
        <polygon points="78,26 90,16 90,100 78,110" fill={d} />
        <rect x="22" y="26" width="56" height="84" fill={c} stroke={edge} strokeWidth={sw} />
        <Label x={26} y={50} w={48} h={34} brand={brand} size={p.size} rx={1} />
      </>)
      break
    case 'tin':
      body = (<>
        <rect x="24" y="28" width="52" height="78" fill={c} stroke={edge} strokeWidth={sw} />
        <ellipse cx="50" cy="106" rx="26" ry="6" fill={c} />
        <ellipse cx="50" cy="28" rx="26" ry="7" fill={l} />
        <ellipse cx="50" cy="28" rx="20" ry="4.5" fill={d} opacity=".35" />
        <Label x={24} y={52} w={52} h={32} brand={brand} size={p.size} rx={0} />
      </>)
      break
    case 'tumblers':
      body = (<>
        {[[16, 50], [40, 44], [64, 50]].map(([x, y], i) => (
          <g key={i}>
            <path d={`M${x} ${y} L${x + 22} ${y} L${x + 19} 108 L${x + 3} 108 Z`} fill={i === 1 ? l : c} stroke={mix(c, '#000', .25)} strokeWidth="1" />
            <ellipse cx={x + 11} cy={y} rx="11" ry="3" fill={d} />
            <rect x={x + 5} y={y + 8} width="2.5" height="44" rx="1" fill="#fff" opacity=".5" />
          </g>
        ))}
      </>)
      break
    case 'sack':
      body = (<>
        <path d="M22 30 Q17 70 20 108 Q50 114 80 108 Q83 70 78 30 Q66 23 50 27 Q34 23 22 30 Z" fill={c} />
        {[40, 52, 64, 76, 88, 100].map((y) => <line key={y} x1="22" y1={y} x2="78" y2={y} stroke={d} strokeWidth=".6" opacity=".45" />)}
        <path d="M38 28 Q50 8 62 28" stroke={d} strokeWidth="3" fill="none" strokeLinecap="round" />
        <Label x={27} y={56} w={46} h={32} brand={brand} size={p.size} />
      </>)
      break
    case 'pan':
    case 'tawa':
    case 'kadai': {
      const flat = p.pack === 'tawa'
      body = (<>
        {p.pack !== 'kadai' && <rect x="66" y="58" width="32" height="9" rx="4.5" fill={INK} />}
        {p.pack === 'kadai' && <>
          <path d="M8 56 Q2 64 8 72" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M92 56 Q98 64 92 72" stroke={INK} strokeWidth="5" fill="none" strokeLinecap="round" />
        </>}
        <circle cx={p.pack === 'kadai' ? 50 : 42} cy="64" r={flat ? 36 : 32} fill={mix(c, '#888', .3)} />
        <circle cx={p.pack === 'kadai' ? 50 : 42} cy="64" r={flat ? 33 : 26} fill={c} />
        <path d={`M${p.pack === 'kadai' ? 34 : 26} 50 Q${p.pack === 'kadai' ? 40 : 32} 42 ${p.pack === 'kadai' ? 50 : 42} 41`} stroke="#fff" strokeOpacity=".25" strokeWidth="3" fill="none" strokeLinecap="round" />
        <text x={p.pack === 'kadai' ? 50 : 42} y="67" textAnchor="middle" fontFamily="Familjen Grotesk, sans-serif" fontWeight="700" fontSize="8" fill="#fff" opacity=".75">{brand.toUpperCase()}</text>
      </>)
      break
    }
    case 'cooker':
      body = (<>
        <path d="M18 56 L82 56 L80 104 Q50 111 20 104 Z" fill={c} />
        <rect x="24" y="62" width="4" height="36" rx="2" fill="#fff" opacity=".35" />
        <ellipse cx="50" cy="56" rx="34" ry="8" fill={l} />
        <path d="M54 50 L98 45 L98 53 L54 55 Z" fill={INK} />
        <rect x="45" y="36" width="9" height="13" rx="2" fill={INK} />
        <rect x="47.5" y="31" width="4" height="6" rx="1.5" fill={INK} />
        <Label x={30} y={70} w={40} h={22} brand={brand} />
      </>)
      break
    case 'bar':
      body = (<>
        <rect x="10" y="48" width="80" height="48" rx="15" fill={c} />
        <path d="M10 62 L4 72 L10 82 Z" fill={d} />
        <path d="M90 62 L96 72 L90 82 Z" fill={d} />
        <rect x="16" y="52" width="68" height="4" rx="2" fill="#fff" opacity=".2" />
        <Label x={27} y={57} w={46} h={30} brand={brand} size={p.size} />
      </>)
      break
    case 'tube':
      body = (<>
        <path d="M12 50 L76 45 L76 91 L12 86 Z" fill={c} />
        <rect x="6" y="48" width="8" height="40" rx="1" fill={d} />
        <rect x="76" y="56" width="16" height="24" rx="2.5" fill={INK} />
        <Label x={22} y={55} w={46} h={26} brand={brand} />
      </>)
      break
    case 'sticks':
      body = (<>
        {[40, 45, 50, 55, 60].map((x, i) => <line key={x} x1={x} y1={22} x2={x + (i - 2) * 2} y2={4 + (i % 2) * 4} stroke={p.aisle === 'clean' ? '#c9a45a' : '#6b3a1f'} strokeWidth="1.6" strokeLinecap="round" />)}
        <polygon points="34,24 42,18 72,18 64,24" fill={l} />
        <polygon points="64,24 72,18 72,104 64,110" fill={d} />
        <rect x="34" y="24" width="30" height="86" fill={c} />
        <rect x="37" y="44" width="24" height="44" rx="2" fill={LABEL} />
        <text transform="translate(52 66) rotate(-90)" textAnchor="middle" fontFamily="Familjen Grotesk, sans-serif" fontWeight="700" fontSize="7.5" fill={INK}
          {...(brand.length > 7 ? { textLength: 40, lengthAdjust: 'spacingAndGlyphs' } : {})}>{brand.toUpperCase()}</text>
      </>)
      break
    case 'tray':
      body = (<>
        {[18, 36, 54, 72].map((x, i) => <ellipse key={x} cx={x + 5} cy={i % 2 ? 62 : 64} rx="9" ry="12" fill="#f3e4cc" stroke="#d8c3a2" strokeWidth="1" />)}
        <path d="M8 70 L92 70 L86 104 L14 104 Z" fill={c} />
        {[22, 40, 58, 76].map((x) => <path key={x} d={`M${x - 6} 70 Q${x} 78 ${x + 6} 70`} fill={d} opacity=".4" />)}
        <Label x={26} y={82} w={48} h={16} brand={brand} />
      </>)
      break
    case 'rings':
      body = (<>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <ellipse key={i} cx="50" cy={96 - i * 9} rx="32" ry="10" fill="none" stroke={i % 3 === 1 ? '#d4a437' : i % 2 ? mix(c, '#fff', .2) : c} strokeWidth="5" />
        ))}
      </>)
      break
    case 'can':
      body = (<>
        <path d="M34 30 Q34 12 50 12 Q66 12 66 30" stroke={INK} strokeWidth="5" fill="none" />
        <rect x="62" y="16" width="9" height="14" rx="1.5" fill={d} />
        <rect x="22" y="28" width="56" height="82" rx="6" fill={c} />
        <rect x="26" y="34" width="4" height="70" rx="2" fill="#fff" opacity=".2" />
        <Label x={26} y={54} w={48} h={34} brand={brand} size={p.size} />
      </>)
      break
    default:
      body = <rect x="20" y="20" width="60" height="90" fill={c} />
  }

  return (
    <svg className={className} viewBox="0 0 100 120" role="img" aria-label={`${p.brand} ${p.name}`}>
      <ellipse cx="50" cy="113" rx="36" ry="4" fill={INK} opacity=".13" />
      {body}
    </svg>
  )
}

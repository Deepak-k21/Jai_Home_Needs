// UPI payment box: the shop's QR code or UPI ID, the exact amount, and the screenshot the customer must attach.
import React, { useState } from 'react'
import { PAYMENT, inr } from './data.js'
import { fileToSmallDataUrl } from './Art.jsx'

const qrFiles = import.meta.glob('./assets/payment/upi-qr.{png,jpg,jpeg,webp}', { eager: true, query: '?url', import: 'default' })
const QR = Object.values(qrFiles)[0] || null

function Copy({ text, label }) {
  const [state, setState] = useState('')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('Copied') } catch { setState('Press and hold to copy') }
    setTimeout(() => setState(''), 2000)
  }
  return <button type="button" className="btn-line sm" onClick={copy}><span aria-live="polite">{state || label}</span></button>
}

export default function Pay({ pay, amount, proof, setProof, error }) {
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  const pick = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setProblem(''); setBusy(true)
    try { setProof({ url: await fileToSmallDataUrl(file, 1300, 0.7), amount }) } catch { setProblem('We couldn’t open that picture. Choose a screenshot from your gallery.') }
    setBusy(false)
  }

  return (
    <div className="pay">
      <div className="pay-amt">
        <span>Pay exactly <b className="tnum">{inr(amount)}</b></span>
        <Copy text={String(amount)} label="Copy amount" />
      </div>

      {pay === 'upi-scan' ? (
        <div className="pay-scan">
          {QR
            ? <img className="qr" src={QR} alt={`UPI QR code for ${PAYMENT.payee}`} />
            : <div className="qr empty-qr"><b>QR code</b><span>The shop’s UPI QR will show here</span></div>}
          <div className="pay-how">
            <p>Scan this with GPay, PhonePe, Paytm or any UPI app.</p>
            <p className="muted">Ordering on this phone? Save the QR, then choose it from your gallery inside the UPI app’s scanner. Or pay by UPI ID.</p>
            {QR && <a className="btn-line sm" href={QR} download="jai-home-needs-upi-qr">Save QR</a>}
          </div>
        </div>
      ) : (
        <div className="pay-id">
          <div>
            <span className="muted">UPI ID of {PAYMENT.payee}</span>
            <b className={PAYMENT.upiId ? '' : 'todo'}>{PAYMENT.upiId || 'The shop’s UPI ID will show here'}</b>
          </div>
          {PAYMENT.upiId && <Copy text={PAYMENT.upiId} label="Copy UPI ID" />}
        </div>
      )}

      <div className={`proof ${error || problem ? 'bad' : ''}`}>
        {proof && <img src={proof.url} alt="Your payment screenshot" />}
        <div>
          <b>{proof ? 'Screenshot added' : 'Add your payment screenshot'}</b>
          <p className="muted">{proof ? 'Check that the amount and UTR number can be read.' : 'After paying, take a screenshot of the success page and add it here.'}</p>
          <label className="btn-line file">
            <input type="file" accept="image/*" onChange={pick} aria-invalid={!!error} />
            {busy ? 'Opening…' : proof ? 'Change screenshot' : 'Choose screenshot'}
          </label>
          {(problem || error) && <em role="alert">{problem || error}</em>}
        </div>
      </div>
    </div>
  )
}

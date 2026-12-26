// Password gate in front of the counter and admin screens. The server checks it, not this page.
import React, { useState } from 'react'
import { signIn, useSignedIn } from './store.js'

export default function Staff({ children }) {
  const ok = useSignedIn()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (ok) return children

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true); setError('')
    try { await signIn(password) } catch (x) { setError(x.message) }
    setBusy(false); setPassword('')
  }
  return (
    <form className="signin" onSubmit={submit}>
      <p className="eyebrow">Jai Home Needs</p>
      <h1>Staff sign in</h1>
      <label className={`fld ${error ? 'bad' : ''}`}>
        <span>Password</span>
        <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <em role="alert">{error}</em>}
      </label>
      <button type="submit" className="cta" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <a className="link" href="/">Back to the shop</a>
    </form>
  )
}

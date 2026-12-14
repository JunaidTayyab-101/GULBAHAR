import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { EmptyState, OrderTimeline, DemoBadge } from '../components/ui'
import { rs } from '../lib/format'

export function AuthForm({ redirectNote }) {
  const { signIn, signUp, isDemoAuth } = useAuth()
  const { toast } = useToast()
  const [mode, setMode] = useState('in')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault(); setBusy(true)
    const r = mode === 'in' ? await signIn(form.email, form.password) : await signUp(form.name, form.email, form.password)
    setBusy(false)
    toast(r.message, r.ok ? 'success' : 'error')
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="flex border hairline">
        {[['in', 'Sign in'], ['up', 'Create account']].map(([m, l]) => (
          <button key={m} onClick={() => setMode(m)}
            className={`flex-1 py-3 text-sm font-bold transition ${mode === m ? 'bg-forest text-ivory' : 'text-forest hover:bg-cream'}`}>{l}</button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === 'up' && <div><label className="label">Full name</label>
          <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>}
        <div><label className="label">Email</label>
          <input required type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div><label className="label">Password</label>
          <input required type="password" minLength={6} className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        <button disabled={busy} className="btn-forest w-full !py-3.5">{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
      </form>
      {redirectNote && <p className="mt-4 text-center text-sm text-ink/60">{redirectNote}</p>}
      {isDemoAuth && (
        <div className="mt-6 bg-cream/70 p-4 text-sm text-ink/70">
          <DemoBadge />
          <p className="mt-2">Demo accounts live only in this browser. To explore Admin, sign in as
            <strong> admin@gulbahar.pk</strong> with password <strong>admin123</strong>.</p>
        </div>
      )}
    </div>
  )
}

export function Account() {
  const { user, signOut } = useAuth()
  const { orders, team } = useData()
  if (!user) return (
    <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <p className="eyebrow text-center">Account</p>
      <h1 className="h-display mt-2 text-center text-4xl">Welcome back, grower.</h1>
      <div className="mt-10"><AuthForm /></div>
    </main>
  )
  const mine = orders.filter((o) => o.customer.email?.toLowerCase() === user.email.toLowerCase())
  const role = team.find((t) => t.email === user.email.toLowerCase())?.role
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Account{role ? ` · ${role}` : ''}</p>
          <h1 className="h-display mt-2 text-4xl">{user.name}</h1>
          <p className="mt-1 text-ink/60">{user.email}{user.demo ? ' · demo account' : ''}</p>
        </div>
        <div className="flex gap-3">
          {role && <Link to="/admin" className="btn-clay">Open Admin</Link>}
          <button onClick={signOut} className="btn-outline">Sign out</button>
        </div>
      </div>
      <h2 className="h-display mt-12 text-3xl">Order history</h2>
      {mine.length === 0
        ? <div className="mt-6"><EmptyState title="No orders yet" text="Orders placed with this email address will appear here with live tracking." to="/shop" cta="Start shopping" /></div>
        : <div className="mt-6 space-y-5">{mine.map((o) => (
            <article key={o.id} className="border hairline bg-white/50 p-6">
              <div className="flex flex-wrap justify-between gap-2">
                <p className="font-bold text-forest">{o.number} <span className="font-medium text-ink/50">· {new Date(o.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}</span></p>
                <p className="font-bold">{rs(o.total)} <span className="font-medium text-ink/50">· {o.payment}</span></p>
              </div>
              <p className="mt-2 text-sm text-ink/65">{o.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</p>
              <div className="mt-6"><OrderTimeline status={o.status} /></div>
            </article>))}</div>}
    </main>
  )
}

export function TrackOrder() {
  const { orders } = useData()
  const [form, setForm] = useState({ number: '', phone: '' })
  const [found, setFound] = useState(undefined)
  const submit = (e) => {
    e.preventDefault()
    const digits = (s) => String(s).replace(/\D/g, '').slice(-10)
    setFound(orders.find((o) => o.number.toUpperCase() === form.number.trim().toUpperCase() &&
      digits(o.customer.phone) === digits(form.phone)) || null)
  }
  return (
    <main className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
      <p className="eyebrow">Guest tracking</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">Track your order</h1>
      <p className="mt-3 text-ink/65">No account needed — enter the order number from your confirmation and the phone number you ordered with.</p>
      <form onSubmit={submit} className="mt-8 grid gap-4 sm:grid-cols-2">
        <div><label className="label">Order number</label>
          <input required placeholder="GB-XXXXXX" className="input uppercase" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} /></div>
        <div><label className="label">Phone number</label>
          <input required type="tel" placeholder="03xx-xxxxxxx" className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <button className="btn-forest sm:col-span-2 !py-3.5">Track order</button>
      </form>
      {found === null && <p className="mt-6 border border-clay/50 bg-clay/10 p-4 font-semibold text-claydark">No order matches that number and phone. Check both and try again.</p>}
      {found && (
        <article className="mt-8 border hairline bg-white/50 p-6">
          <div className="flex flex-wrap justify-between gap-2">
            <p className="font-bold text-forest">{found.number}</p>
            <p className="font-bold">{rs(found.total)} <span className="font-medium text-ink/50">· {found.payment}</span></p>
          </div>
          <p className="mt-2 text-sm text-ink/65">{found.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</p>
          <p className="mt-1 text-sm text-ink/65">Delivering to {found.customer.city} · placed {new Date(found.createdAt).toLocaleDateString('en-PK')}</p>
          <div className="mt-7"><OrderTimeline status={found.status} /></div>
        </article>
      )}
    </main>
  )
}

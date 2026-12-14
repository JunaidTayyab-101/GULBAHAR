import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { DemoBadge } from './ui'

const NAV = [
  ['Shop', '/shop'], ['Categories', '/shop#categories'], ['Guides', '/guides'],
  ['Track order', '/track'], ['FAQ', '/faq'], ['Contact', '/contact']
]

export function Header() {
  const { count } = useCart()
  const wishlist = useWishlist()
  const { user } = useAuth()
  const { cms } = useData()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const search = (e) => { e.preventDefault(); navigate(`/shop?q=${encodeURIComponent(q)}`); setOpen(false) }

  return (
    <header className="sticky top-0 z-50">
      <div className="bg-forest px-4 py-2 text-center text-[12px] font-semibold tracking-wide text-ivory">{cms.announcement}</div>
      <div className="border-b hairline bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:px-6">
          <button className="text-2xl text-forest lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
          <Link to="/" className="leading-none">
            <span className="font-serif text-[26px] font-semibold tracking-[0.08em] text-forest">GUL<span className="text-clay">BAHAR</span></span>
            <span className="mt-0.5 block text-[10px] font-bold uppercase tracking-widest2 text-sage">Seeds · Plants · Pakistan</span>
          </Link>
          <nav className="ml-8 hidden items-center gap-6 lg:flex">
            {NAV.map(([label, to]) => (
              <NavLink key={label} to={to} className={({ isActive }) =>
                `link-underline text-sm font-semibold ${isActive ? 'text-claydark' : 'text-forest'}`}>{label}</NavLink>
            ))}
          </nav>
          <form onSubmit={search} className="ml-auto hidden md:block">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search seeds, plants…"
              className="input !w-52 !py-2" aria-label="Search products" />
          </form>
          <div className="ml-auto flex items-center gap-4 text-sm font-semibold text-forest md:ml-0">
            <Link to="/account" className="link-underline hidden sm:block">{user ? user.name.split(' ')[0] : 'Sign in'}</Link>
            <Link to="/wishlist" aria-label="Wishlist" className="relative text-lg">♡
              {wishlist.ids.length > 0 && <span className="absolute -right-2.5 -top-1.5 bg-clay px-1 text-[10px] font-bold text-ivory">{wishlist.ids.length}</span>}
            </Link>
            <Link to="/cart" className="relative" aria-label="Bag">
              <span className="hidden sm:inline">Bag</span><span className="sm:hidden text-lg">🛍</span>
              {count > 0 && <span className="absolute -right-3 -top-2 bg-forest px-1.5 py-0.5 text-[10px] font-bold text-ivory">{count}</span>}
            </Link>
          </div>
        </div>
        {open && (
          <nav className="border-t hairline px-4 py-4 lg:hidden">
            <form onSubmit={search} className="mb-3 md:hidden">
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search seeds, plants…" className="input" />
            </form>
            {[...NAV, ['Account', '/account'], ['Wishlist', '/wishlist'], ['Admin', '/admin']].map(([label, to]) => (
              <Link key={label} to={to} onClick={() => setOpen(false)} className="block py-2 font-semibold text-forest">{label}</Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  )
}

export function Footer() {
  const { settings, isDemoMode, categories } = useData()
  const [email, setEmail] = useState('')
  const [done, setDone] = useState(false)
  return (
    <footer className="mt-24 bg-forest text-ivory">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-4">
          <p className="font-serif text-3xl font-semibold tracking-[0.08em]">GUL<span className="text-sage">BAHAR</span></p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-ivory/70">
            Germination-tested flower seed and small flowering plants for Pakistani gardens. {settings.city}.
          </p>
          {isDemoMode && <div className="mt-4"><DemoBadge /></div>}
        </div>
        <div className="md:col-span-2">
          <p className="eyebrow !text-sage">Shop</p>
          <ul className="mt-4 space-y-2 text-sm">
            {categories.slice(0, 6).map((c) => (
              <li key={c.slug}><Link className="text-ivory/80 hover:text-ivory" to={`/shop?category=${c.slug}`}>{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="eyebrow !text-sage">Help</p>
          <ul className="mt-4 space-y-2 text-sm">
            {[['Track your order', '/track'], ['Shipping & delivery', '/shipping'], ['Returns', '/returns'],
              ['FAQ', '/faq'], ['Contact us', '/contact'], ['Admin panel', '/admin']].map(([l, to]) => (
              <li key={to}><Link className="text-ivory/80 hover:text-ivory" to={to}>{l}</Link></li>
            ))}
          </ul>
        </div>
        <div className="md:col-span-3">
          <p className="eyebrow !text-sage">The sowing letter</p>
          <p className="mt-4 text-sm text-ivory/70">One email a month: what to sow now, in your climate.</p>
          {done ? <p className="mt-4 text-sm font-bold text-sage">Subscribed — see you at sowing time.</p> : (
            <form className="mt-4 flex" onSubmit={(e) => { e.preventDefault(); if (email.includes('@')) setDone(true) }}>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email"
                className="w-full border border-ivory/30 bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-ivory/40 focus:border-sage" />
              <button className="btn-clay shrink-0 !px-4">Join</button>
            </form>
          )}
          <p className="mt-4 text-sm text-ivory/60">{settings.email}{settings.phone ? ` · ${settings.phone}` : ''}</p>
        </div>
      </div>
      <div className="border-t border-ivory/15">
        <div className="mx-auto flex max-w-7xl flex-wrap gap-3 px-4 py-5 text-xs text-ivory/55 sm:px-6">
          <span>© {new Date().getFullYear()} GULBAHAR. Prices in PKR.</span>
          <span className="ml-auto flex gap-4">
            <Link to="/privacy" className="hover:text-ivory">Privacy</Link>
            <Link to="/terms" className="hover:text-ivory">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  )
}

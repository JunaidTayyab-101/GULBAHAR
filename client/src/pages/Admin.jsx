import { useMemo, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { AuthForm } from './Account'
import { DemoBadge, Stars } from '../components/ui'
import { rs, slugify } from '../lib/format'

const TABS = ['Dashboard', 'Products', 'Categories', 'Homepage', 'Coupons', 'Orders', 'Customers', 'Reviews', 'Settings', 'Team & Roles']
const STATUSES = ['Pending', 'Confirmed', 'On the way', 'Delivered', 'Cancelled']
const IMAGES = ['hero', 'balsam', 'vinca', 'portulaca', 'zinnia', 'cosmos', 'sunflower', 'petunia', 'marigold', 'seasonal', 'plants', 'accessories', 'balcony', 'bouquet', 'greenhouse', 'seedlings', 'sowing', 'watering']
  .map((n) => `/images/${n}.jpg`)

const blankProduct = () => ({
  name: '', latin: '', category: 'balsam', price: 349, compareAt: '', stock: 20, unlimited: false,
  visible: true, bestSeller: false, badge: '', season: 'Spring', image: '/images/seasonal.jpg',
  description: '', germination: '7–14 days', flowering: '8–10 weeks from sowing',
  sunlight: 'Full sun (6+ hrs)', watering: 'Keep evenly moist', rating: 4.6, reviews: 0,
  packetSizes: [{ label: 'Standard packet · ~50 seeds', multiplier: 1 }, { label: 'Value packet · ~150 seeds', multiplier: 2.4 }]
})

export default function Admin() {
  const { user, signOut } = useAuth()
  const data = useData()
  const { toast } = useToast()
  const [tab, setTab] = useState('Dashboard')
  const role = user ? (user.role && user.role !== 'customer' ? user.role : data.team.find((t) => t.email === user.email.toLowerCase())?.role) : null

  if (!user) return (
    <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <p className="eyebrow text-center">Admin</p>
      <h1 className="h-display mt-2 text-center text-4xl">Store admin sign in</h1>
      <div className="mt-10"><AuthForm /></div>
    </main>
  )
  if (!role) return (
    <main className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="h-display text-4xl">No admin access</h1>
      <p className="mt-3 text-ink/65">{user.email} is not on the GULBAHAR team. An admin must invite this email under Team &amp; Roles.</p>
      <button onClick={signOut} className="btn-outline mt-6">Sign out</button>
    </main>
  )

  const readOnly = role === 'viewer'
  const isAdmin = role === 'admin'
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Admin · {role}</p>
          <h1 className="h-display mt-1 text-4xl">GULBAHAR store panel</h1>
          {data.isDemoMode && <div className="mt-3"><DemoBadge />
            <p className="mt-1.5 text-sm text-ink/60">Edits persist in this browser (localStorage). Connect Supabase to make them live for everyone.</p></div>}
          {readOnly && <p className="mt-2 text-sm font-semibold text-claydark">Viewer role: you can look, but not change anything.</p>}
        </div>
        <button onClick={signOut} className="btn-outline">Sign out</button>
      </div>

      <nav className="mt-8 flex flex-wrap gap-2 border-y hairline py-3">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-3.5 py-1.5 text-sm font-bold transition ${tab === t ? 'bg-forest text-ivory' : 'text-forest hover:bg-cream'}`}>{t}</button>
        ))}
      </nav>

      <fieldset disabled={readOnly} className="mt-8 min-w-0">
        {tab === 'Dashboard' && <Dashboard data={data} go={setTab} />}
        {tab === 'Products' && <Products data={data} toast={toast} />}
        {tab === 'Categories' && <Categories data={data} toast={toast} />}
        {tab === 'Homepage' && <HomepageCms data={data} toast={toast} />}
        {tab === 'Coupons' && <Coupons data={data} toast={toast} />}
        {tab === 'Orders' && <Orders data={data} toast={toast} />}
        {tab === 'Customers' && <Customers data={data} />}
        {tab === 'Reviews' && <Reviews data={data} toast={toast} />}
        {tab === 'Settings' && <Settings data={data} toast={toast} isAdmin={isAdmin} />}
        {tab === 'Team & Roles' && <Team data={data} toast={toast} isAdmin={isAdmin} currentEmail={user.email} />}
      </fieldset>
    </main>
  )
}

function Dashboard({ data, go }) {
  const live = data.orders.filter((o) => o.status !== 'Cancelled')
  const revenue = live.reduce((s, o) => s + o.total, 0)
  const low = data.products.filter((p) => !p.unlimited && p.stock > 0 && p.stock <= 5)
  const out = data.products.filter((p) => !p.unlimited && p.stock <= 0)
  const sold = {}
  live.forEach((o) => o.items.forEach((i) => { sold[i.name] = (sold[i.name] || 0) + i.qty }))
  const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const cards = [
    ['Revenue (non-cancelled)', rs(revenue)], ['Orders', data.orders.length],
    ['Pending orders', data.orders.filter((o) => o.status === 'Pending').length],
    ['Products', data.products.length], ['Low stock (≤5)', low.length], ['Sold out', out.length]
  ]
  return (
    <div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {cards.map(([l, v]) => (
          <div key={l} className="border hairline bg-white/60 p-5">
            <p className="text-xs font-bold uppercase tracking-wider text-ink/55">{l}</p>
            <p className="mt-1 font-serif text-3xl text-forest">{v}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="font-serif text-2xl text-forest">Recent orders</h2>
          {data.orders.length === 0 ? <p className="mt-3 text-ink/60">No orders yet. Place a demo order from the storefront to see it here.</p>
            : <ul className="mt-3 divide-y divide-forest/10 border-y hairline">
                {data.orders.slice(0, 6).map((o) => (
                  <li key={o.id} className="flex justify-between py-3 text-sm">
                    <span><strong>{o.number}</strong> · {o.customer.name}</span>
                    <span>{rs(o.total)} · <strong className="text-forest">{o.status}</strong></span>
                  </li>))}
              </ul>}
          <button onClick={() => go('Orders')} className="link-underline mt-3 text-sm font-bold text-forest">Manage orders →</button>
        </section>
        <section>
          <h2 className="font-serif text-2xl text-forest">Stock watch &amp; top sellers</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {out.map((p) => <li key={p.id} className="font-semibold text-claydark">Sold out: {p.name}</li>)}
            {low.map((p) => <li key={p.id}>Only {p.stock} left: {p.name}</li>)}
            {top.map(([name, qty]) => <li key={name}>Sold {qty} × {name}</li>)}
            {!out.length && !low.length && !top.length && <li className="text-ink/60">Stock is healthy; no sales yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  )
}

function Products({ data, toast }) {
  const [form, setForm] = useState(null)
  const set = (k, v) => setForm({ ...form, [k]: v })
  const save = (e) => {
    e.preventDefault()
    data.saveProduct({ ...form, price: Number(form.price), stock: Number(form.stock),
      compareAt: form.compareAt ? Number(form.compareAt) : null, slug: form.slug || slugify(form.name) })
    toast(`${form.name} saved.`); setForm(null)
  }
  return (
    <div>
      <div className="flex justify-between gap-4">
        <h2 className="font-serif text-2xl text-forest">Products ({data.products.length})</h2>
        <button onClick={() => setForm(blankProduct())} className="btn-forest !py-2.5">+ Add product</button>
      </div>
      {form && (
        <form onSubmit={save} className="mt-6 grid gap-4 bg-cream/70 p-6 sm:grid-cols-2 lg:grid-cols-3">
          <div><label className="label">Name</label><input required className="input" value={form.name} onChange={(e) => set('name', e.target.value)} /></div>
          <div><label className="label">Latin name</label><input className="input" value={form.latin} onChange={(e) => set('latin', e.target.value)} /></div>
          <div><label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
              {data.categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</select></div>
          <div><label className="label">Price (Rs)</label><input required type="number" min="0" className="input" value={form.price} onChange={(e) => set('price', e.target.value)} /></div>
          <div><label className="label">Compare-at price (optional)</label><input type="number" min="0" className="input" value={form.compareAt || ''} onChange={(e) => set('compareAt', e.target.value)} /></div>
          <div><label className="label">Season</label>
            <select className="input" value={form.season} onChange={(e) => set('season', e.target.value)}>
              {['Spring', 'Summer', 'Monsoon', 'Autumn', 'Winter', 'All year'].map((s) => <option key={s}>{s}</option>)}</select></div>
          <div>
            <label className="label">Stock quantity</label>
            <input type="number" min="0" disabled={form.unlimited} className="input disabled:opacity-40" value={form.stock} onChange={(e) => set('stock', e.target.value)} />
            <label className="mt-2 flex items-center gap-2 text-sm font-semibold">
              <input type="checkbox" checked={form.unlimited} onChange={(e) => set('unlimited', e.target.checked)} className="accent-[#1E3A2F]" />
              Unlimited orders (no stock limit, never sold out)</label>
          </div>
          <div><label className="label">Badge</label><input className="input" value={form.badge} onChange={(e) => set('badge', e.target.value)} placeholder="e.g. New, Heat-proof" /></div>
          <div><label className="label">Image</label>
            <select className="input" value={form.image} onChange={(e) => set('image', e.target.value)}>
              {IMAGES.map((src) => <option key={src} value={src}>{src.replace('/images/', '')}</option>)}</select></div>
          {[['germination', 'Germination'], ['flowering', 'Flowering'], ['sunlight', 'Sunlight'], ['watering', 'Watering']].map(([k, l]) => (
            <div key={k}><label className="label">{l}</label><input className="input" value={form[k]} onChange={(e) => set(k, e.target.value)} /></div>
          ))}
          <div className="flex items-end gap-5 pb-2">
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.visible} onChange={(e) => set('visible', e.target.checked)} className="accent-[#1E3A2F]" /> Visible in shop</label>
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={form.bestSeller} onChange={(e) => set('bestSeller', e.target.checked)} className="accent-[#1E3A2F]" /> Best seller</label>
          </div>
          <div className="sm:col-span-2 lg:col-span-3"><label className="label">Description</label>
            <textarea rows={3} className="input" value={form.description} onChange={(e) => set('description', e.target.value)} /></div>
          <div className="flex gap-3 sm:col-span-2 lg:col-span-3">
            <button className="btn-forest">Save product</button>
            <button type="button" onClick={() => setForm(null)} className="btn-outline">Cancel</button>
          </div>
        </form>
      )}
      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead><tr className="border-b hairline text-xs uppercase tracking-wider text-ink/55">
            <th className="py-3 pr-3">Product</th><th className="pr-3">Category</th><th className="pr-3">Price</th>
            <th className="pr-3">Stock</th><th className="pr-3">Visible</th><th>Actions</th></tr></thead>
          <tbody className="divide-y divide-forest/10">
            {data.products.map((p) => (
              <tr key={p.id} className={p.visible === false ? 'opacity-50' : ''}>
                <td className="py-3 pr-3"><span className="flex items-center gap-3">
                  <img src={p.image} alt="" className="h-11 w-11 object-cover" />
                  <span><strong className="text-forest">{p.name}</strong>
                    {p.unlimited && <span className="ml-2 bg-sage/30 px-1.5 py-0.5 text-[11px] font-bold text-forest">Unlimited</span>}
                    {!p.unlimited && p.stock <= 0 && <span className="ml-2 bg-clay/15 px-1.5 py-0.5 text-[11px] font-bold text-claydark">Sold out</span>}</span></span></td>
                <td className="pr-3">{data.categoryName(p.category)}</td>
                <td className="pr-3">{rs(p.price)}</td>
                <td className="pr-3">{p.unlimited ? '∞' : (
                  <input type="number" min="0" defaultValue={p.stock} key={p.stock} aria-label={`Stock for ${p.name}`}
                    className="input !w-20 !py-1.5"
                    onBlur={(e) => { const v = Number(e.target.value); if (v !== p.stock) { data.saveProduct({ ...p, stock: v }); toast(`${p.name} stock set to ${v}.`) } }} />)}
                </td>
                <td className="pr-3">
                  <button onClick={() => data.saveProduct({ ...p, visible: p.visible === false })}
                    className="font-bold text-forest hover:underline">{p.visible === false ? 'Hidden' : 'Shown'}</button></td>
                <td className="whitespace-nowrap">
                  <button onClick={() => setForm({ ...p })} className="mr-3 font-bold text-forest hover:underline">Edit</button>
                  <button onClick={() => { if (confirm(`Delete ${p.name}?`)) { data.deleteProduct(p.id); toast('Product deleted.') } }}
                    className="font-bold text-claydark hover:underline">Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Categories({ data, toast }) {
  const [form, setForm] = useState({ name: '', blurb: '', image: '/images/seasonal.jpg' })
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2 className="font-serif text-2xl text-forest">Categories ({data.categories.length})</h2>
        <ul className="mt-4 divide-y divide-forest/10 border-y hairline">
          {data.categories.map((c) => (
            <li key={c.slug} className="flex items-center gap-3 py-3">
              <img src={c.image} alt="" className="h-11 w-11 object-cover" />
              <span className="flex-1"><strong className="text-forest">{c.name}</strong>
                <span className="block text-sm text-ink/55">{data.products.filter((p) => p.category === c.slug).length} products · {c.blurb}</span></span>
              <button onClick={() => setForm(c)} className="font-bold text-forest hover:underline">Edit</button>
              <button onClick={() => { if (confirm(`Delete category ${c.name}? Products keep the category slug.`)) data.deleteCategory(c.slug) }}
                className="font-bold text-claydark hover:underline">Delete</button>
            </li>
          ))}
        </ul>
      </div>
      <form className="h-fit bg-cream/70 p-6" onSubmit={(e) => { e.preventDefault(); data.saveCategory({ ...form, slug: form.slug || slugify(form.name) }); toast('Category saved.'); setForm({ name: '', blurb: '', image: '/images/seasonal.jpg' }) }}>
        <h3 className="font-serif text-xl text-forest">{form.slug ? `Edit ${form.name}` : 'Add category'}</h3>
        <label className="label mt-4">Name</label>
        <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <label className="label mt-4">Blurb</label>
        <input className="input" value={form.blurb} onChange={(e) => setForm({ ...form, blurb: e.target.value })} />
        <label className="label mt-4">Image</label>
        <select className="input" value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })}>
          {IMAGES.map((src) => <option key={src} value={src}>{src.replace('/images/', '')}</option>)}</select>
        <button className="btn-forest mt-5">Save category</button>
      </form>
    </div>
  )
}

function HomepageCms({ data, toast }) {
  const [form, setForm] = useState(data.cms)
  const field = (label, key, rows) => (
    <div><label className="label">{label}</label>
      {rows ? <textarea rows={rows} className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
        : <input className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />}</div>
  )
  return (
    <form className="grid max-w-3xl gap-4" onSubmit={(e) => { e.preventDefault(); data.saveCms(form); toast('Homepage updated — refresh the storefront to see it.') }}>
      <h2 className="font-serif text-2xl text-forest">Homepage CMS</h2>
      {field('Announcement bar', 'announcement')}
      {field('Hero eyebrow', 'heroEyebrow')}
      {field('Hero title (line break = new line)', 'heroTitle', 2)}
      {field('Hero text', 'heroText', 3)}
      <div><label className="label">Hero image — tap a picture to choose it</label>
        <img src={form.heroImage} alt="Current hero" className="mb-3 aspect-[16/9] w-full max-w-md object-cover" />
        <div className="grid max-w-2xl grid-cols-4 gap-2 sm:grid-cols-6">
          {IMAGES.map((src) => (
            <button type="button" key={src} onClick={() => setForm({ ...form, heroImage: src })}
              className={`overflow-hidden outline-offset-2 ${form.heroImage === src ? 'outline outline-2 outline-forest' : ''}`}
              aria-label={`Use ${src.replace('/images/', '')} as hero image`}>
              <img src={src} alt="" loading="lazy" className="aspect-square w-full object-cover" />
            </button>))}
        </div>
        <p className="mt-2 text-sm text-ink/55">Selected picture shows above. Press “Save homepage” to apply it on the storefront.</p></div>
      {field('Story title', 'storyTitle')}
      {field('Story text', 'storyText', 4)}
      <button className="btn-forest w-fit">Save homepage</button>
    </form>
  )
}

function Coupons({ data, toast }) {
  const [form, setForm] = useState({ code: '', percent: 10, active: true, note: '' })
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2 className="font-serif text-2xl text-forest">Coupons</h2>
        <ul className="mt-4 divide-y divide-forest/10 border-y hairline">
          {data.coupons.map((c) => (
            <li key={c.id} className="flex items-center gap-3 py-3">
              <span className="flex-1"><strong className="text-forest">{c.code}</strong> · {c.percent}% off
                <span className="block text-sm text-ink/55">{c.note} · {c.active ? 'Active' : 'Inactive'}</span></span>
              <button onClick={() => data.saveCoupon({ ...c, active: !c.active })} className="font-bold text-forest hover:underline">{c.active ? 'Deactivate' : 'Activate'}</button>
              <button onClick={() => data.deleteCoupon(c.id)} className="font-bold text-claydark hover:underline">Delete</button>
            </li>
          ))}
        </ul>
      </div>
      <form className="h-fit bg-cream/70 p-6" onSubmit={(e) => { e.preventDefault(); data.saveCoupon({ ...form, code: form.code.trim().toUpperCase(), percent: Number(form.percent) }); toast('Coupon saved.'); setForm({ code: '', percent: 10, active: true, note: '' }) }}>
        <h3 className="font-serif text-xl text-forest">Add coupon</h3>
        <label className="label mt-4">Code</label>
        <input required className="input uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="WELCOME10" />
        <label className="label mt-4">Percent off</label>
        <input required type="number" min="1" max="90" className="input" value={form.percent} onChange={(e) => setForm({ ...form, percent: e.target.value })} />
        <label className="label mt-4">Note</label>
        <input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <button className="btn-forest mt-5">Save coupon</button>
      </form>
    </div>
  )
}

function Orders({ data, toast }) {
  const [openId, setOpenId] = useState(null)
  if (data.orders.length === 0) return <p className="text-ink/60">No orders yet. Place a demo order from the storefront — it will appear here with stock already deducted.</p>
  return (
    <div>
      <h2 className="font-serif text-2xl text-forest">Orders ({data.orders.length})</h2>
      <p className="mt-1 text-sm text-ink/60">Cancelling an order restores its stock automatically.</p>
      <ul className="mt-5 space-y-4">
        {data.orders.map((o) => (
          <li key={o.id} className="border hairline bg-white/50 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => setOpenId(openId === o.id ? null : o.id)} className="font-bold text-forest hover:underline">{o.number}</button>
              <span className="text-sm text-ink/60">{new Date(o.createdAt).toLocaleString('en-PK')} · {o.customer.name} · {o.customer.city}</span>
              <span className="ml-auto font-bold">{rs(o.total)}</span>
              <select value={o.status} aria-label={`Status for ${o.number}`} className="input !w-auto !py-2 font-semibold"
                onChange={(e) => { data.setOrderStatus(o.id, e.target.value); toast(`${o.number} → ${e.target.value}${e.target.value === 'Cancelled' ? ' (stock restored)' : ''}`) }}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            {openId === o.id && (
              <div className="mt-4 border-t hairline pt-4 text-sm">
                <ul className="space-y-1">{o.items.map((i) => <li key={i.key} className="flex justify-between"><span>{i.name} · {i.sizeLabel} × {i.qty}</span><span>{rs(i.unitPrice * i.qty)}</span></li>)}</ul>
                <p className="mt-3 text-ink/65">
                  Subtotal {rs(o.subtotal)}{o.discount ? ` · coupon ${o.coupon} −${rs(o.discount)}` : ''} · delivery {o.delivery ? rs(o.delivery) : 'Free'} · {o.payment}<br />
                  {o.customer.address}, {o.customer.city} · {o.customer.phone} · {o.customer.email}
                  {o.customer.notes ? <><br />Notes: {o.customer.notes}</> : null}
                </p>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Customers({ data }) {
  const customers = useMemo(() => {
    const map = {}
    data.orders.forEach((o) => {
      const k = o.customer.email || o.customer.phone
      map[k] = map[k] || { ...o.customer, orders: 0, spent: 0 }
      map[k].orders += 1
      if (o.status !== 'Cancelled') map[k].spent += o.total
    })
    return Object.values(map)
  }, [data.orders])
  if (!customers.length) return <p className="text-ink/60">No customers yet — they appear here after their first order.</p>
  return (
    <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
      <thead><tr className="border-b hairline text-xs uppercase tracking-wider text-ink/55">
        <th className="py-3 pr-3">Customer</th><th className="pr-3">Contact</th><th className="pr-3">City</th><th className="pr-3">Orders</th><th>Spent</th></tr></thead>
      <tbody className="divide-y divide-forest/10">{customers.map((c, i) => (
        <tr key={i}><td className="py-3 pr-3 font-bold text-forest">{c.name}</td>
          <td className="pr-3">{c.email}<br />{c.phone}</td><td className="pr-3">{c.city}</td>
          <td className="pr-3">{c.orders}</td><td>{rs(c.spent)}</td></tr>))}
      </tbody></table></div>
  )
}

function Reviews({ data, toast }) {
  return (
    <div>
      <h2 className="font-serif text-2xl text-forest">Reviews moderation</h2>
      <ul className="mt-5 divide-y divide-forest/10 border-y hairline">
        {data.reviews.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start gap-3 py-4">
            <div className="min-w-[240px] flex-1">
              <Stars value={r.rating} />
              <p className="mt-1">{r.text}</p>
              <p className="text-sm text-ink/55">{r.name} · {data.productBySlug(r.productSlug)?.name || r.productSlug} · {r.date} · <strong>{r.status}</strong></p>
            </div>
            {r.status !== 'approved' && <button onClick={() => { data.setReviewStatus(r.id, 'approved'); toast('Review approved.') }} className="font-bold text-pine hover:underline">Approve</button>}
            {r.status !== 'rejected' && <button onClick={() => data.setReviewStatus(r.id, 'rejected')} className="font-bold text-claydark hover:underline">Reject</button>}
            <button onClick={() => data.deleteReview(r.id)} className="font-bold text-claydark hover:underline">Delete</button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Settings({ data, toast, isAdmin }) {
  const [form, setForm] = useState(data.settings)
  const set = (k, v) => setForm({ ...form, [k]: v })
  return (
    <form className="grid max-w-2xl gap-4" onSubmit={(e) => { e.preventDefault(); data.saveSettings({ ...form, deliveryFee: Number(form.deliveryFee), freeDeliveryOver: Number(form.freeDeliveryOver) }); toast('Settings saved.') }}>
      <h2 className="font-serif text-2xl text-forest">Store settings</h2>
      {!isAdmin && <p className="text-sm font-semibold text-claydark">Only admins should change settings — your role can view them.</p>}
      {[['storeName', 'Store name'], ['email', 'Contact email'], ['phone', 'Phone (optional)'], ['city', 'City']].map(([k, l]) => (
        <div key={k}><label className="label">{l}</label><input className="input" value={form[k]} onChange={(e) => set(k, e.target.value)} /></div>
      ))}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Delivery fee (Rs)</label><input type="number" min="0" className="input" value={form.deliveryFee} onChange={(e) => set('deliveryFee', e.target.value)} /></div>
        <div><label className="label">Free delivery over (Rs)</label><input type="number" min="0" className="input" value={form.freeDeliveryOver} onChange={(e) => set('freeDeliveryOver', e.target.value)} /></div>
      </div>
      <div><label className="label">Bank transfer details (shown at checkout)</label>
        <textarea rows={3} className="input" value={form.bankDetails} onChange={(e) => set('bankDetails', e.target.value)} /></div>
      <div className="flex flex-wrap gap-3">
        <button className="btn-forest">Save settings</button>
        {data.isDemoMode && <button type="button" className="btn-outline"
          onClick={() => { if (confirm('Reset all demo data (products, orders, edits) to the original seed?')) { data.resetDemo(); toast('Demo data reset.') } }}>
          Reset demo data</button>}
      </div>
    </form>
  )
}

function Team({ data, toast, isAdmin, currentEmail }) {
  const [form, setForm] = useState({ email: '', role: 'editor' })
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div>
        <h2 className="font-serif text-2xl text-forest">Team &amp; roles</h2>
        <ul className="mt-4 divide-y divide-forest/10 border-y hairline">
          {data.team.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-3 py-3">
              <span className="min-w-[200px] flex-1"><strong className="text-forest">{t.email}</strong>
                <span className="block text-sm capitalize text-ink/55">{t.role} · {t.status}</span></span>
              <select value={t.role} disabled={!isAdmin} aria-label={`Role for ${t.email}`} className="input !w-auto !py-1.5 capitalize"
                onChange={(e) => { data.setTeamRole(t.id, e.target.value); toast(`${t.email} is now ${e.target.value}.`) }}>
                {['admin', 'editor', 'viewer'].map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <button disabled={!isAdmin || t.email === currentEmail.toLowerCase()}
                onClick={() => { if (confirm(`Remove access for ${t.email}?`)) { data.removeTeam(t.id); toast('Access removed.') } }}
                className="font-bold text-claydark hover:underline disabled:opacity-40">Remove</button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-ink/60">
          Roles: <strong>admin</strong> — everything including team &amp; settings; <strong>editor</strong> — products, content, orders;
          <strong> viewer</strong> — read-only.
        </p>
      </div>
      <div className="h-fit bg-cream/70 p-6">
        <h3 className="font-serif text-xl text-forest">Invite by Gmail</h3>
        <form onSubmit={(e) => { e.preventDefault(); data.inviteTeam(form.email.trim(), form.role); toast(`Invite recorded for ${form.email} as ${form.role}.`); setForm({ email: '', role: 'editor' }) }}>
          <label className="label mt-4">Gmail address</label>
          <input required type="email" disabled={!isAdmin} className="input" placeholder="teammate@gmail.com"
            value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <label className="label mt-4">Role</label>
          <select disabled={!isAdmin} className="input capitalize" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {['admin', 'editor', 'viewer'].map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <button disabled={!isAdmin} className="btn-forest mt-5 disabled:opacity-40">Send invite</button>
        </form>
        <p className="mt-4 border border-clay/40 bg-clay/10 p-3 text-sm text-claydark">
          Honest note: real Gmail sign-in and emailed invites need the Supabase backend configured
          (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY + auth). In demo mode the invite is recorded locally,
          and that person gets access here once they create a demo account with the same email.
        </p>
      </div>
    </div>
  )
}

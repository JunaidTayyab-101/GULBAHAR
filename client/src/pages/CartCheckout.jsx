import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useData } from '../context/DataContext'
import { useAuth } from '../context/AuthContext'
import { useWishlist } from '../context/WishlistContext'
import { useToast } from '../context/ToastContext'
import { EmptyState, OrderTimeline, ProductCard, QtyStepper, DemoBadge } from '../components/ui'
import { rs } from '../lib/format'

function CartLines({ editable = true }) {
  const cart = useCart()
  const { products } = useData()
  return (
    <ul className="divide-y divide-forest/10 border-y hairline">
      {cart.items.map((i) => {
        const prod = products.find((p) => p.id === i.productId)
        const over = prod && !prod.unlimited && cart.inCartQty(i.productId) > prod.stock
        return (
          <li key={i.key} className="flex gap-4 py-5">
            <Link to={`/product/${i.slug}`}><img src={i.image} alt={i.name} className="h-24 w-20 object-cover" /></Link>
            <div className="flex-1">
              <Link to={`/product/${i.slug}`} className="font-serif text-lg text-forest hover:text-claydark">{i.name}</Link>
              <p className="text-sm text-ink/55">{i.sizeLabel} · {rs(i.unitPrice)} each</p>
              {over && <p className="mt-1 text-sm font-bold text-claydark">Only {prod.stock} in stock — reduce quantity to check out.</p>}
              {editable && (
                <div className="mt-3 flex items-center gap-4">
                  <QtyStepper qty={i.qty} setQty={(v) => cart.setQty(i.key, v)} />
                  <button onClick={() => cart.remove(i.key)} className="text-sm font-bold text-claydark hover:underline">Remove</button>
                </div>
              )}
              {!editable && <p className="mt-1 text-sm">Qty {i.qty}</p>}
            </div>
            <p className="font-bold text-forest">{rs(i.unitPrice * i.qty)}</p>
          </li>
        )
      })}
    </ul>
  )
}

export function Cart() {
  const cart = useCart()
  const { settings } = useData()
  const away = settings.freeDeliveryOver - cart.subtotal
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <p className="eyebrow">Your bag</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">Shopping bag</h1>
      {cart.items.length === 0
        ? <div className="mt-10"><EmptyState title="Your bag is empty" text="Seeds for every season are waiting in the shop." to="/shop" cta="Browse the shop" /></div>
        : <>
            <div className="mt-8"><CartLines /></div>
            <div className="mt-6 bg-cream/70 p-5 text-sm">
              {away > 0
                ? <>Add <strong>{rs(away)}</strong> more for free delivery (otherwise {rs(settings.deliveryFee)}).</>
                : <strong className="text-pine">Your order qualifies for free delivery.</strong>}
              <div className="mt-3 h-1.5 bg-forest/10">
                <div className="h-full bg-sage transition-all" style={{ width: `${Math.min(100, cart.subtotal / settings.freeDeliveryOver * 100)}%` }} />
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-lg">Subtotal <strong className="font-serif text-2xl text-forest">{rs(cart.subtotal)}</strong></p>
              <div className="flex gap-3">
                <Link to="/shop" className="btn-outline">Continue shopping</Link>
                <Link to="/checkout" className="btn-forest">Checkout</Link>
              </div>
            </div>
          </>}
    </main>
  )
}

export function Wishlist() {
  const { products } = useData()
  const wishlist = useWishlist()
  const saved = products.filter((p) => wishlist.ids.includes(p.id))
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="eyebrow">Saved</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">Wishlist</h1>
      {saved.length === 0
        ? <div className="mt-10"><EmptyState title="Nothing saved yet" text="Tap the heart on any product to keep it here." to="/shop" cta="Browse the shop" /></div>
        : <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {saved.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>}
    </main>
  )
}

export function Checkout() {
  const cart = useCart()
  const { placeOrder, coupons, settings, isDemoMode } = useData()
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '', phone: '', address: '', city: '', notes: '' })
  const [payment, setPayment] = useState('Cash on Delivery')
  const [coupon, setCoupon] = useState('')
  const [applied, setApplied] = useState(null)
  const [error, setError] = useState('')

  const totals = useMemo(() => {
    const discount = applied ? Math.round(cart.subtotal * applied.percent / 100) : 0
    const delivery = cart.subtotal - discount >= settings.freeDeliveryOver ? 0 : settings.deliveryFee
    return { discount, delivery, total: cart.subtotal - discount + delivery }
  }, [cart.subtotal, applied, settings])

  if (cart.items.length === 0) return (
    <main className="mx-auto max-w-4xl px-4 py-16"><EmptyState title="Nothing to check out" text="Your bag is empty." to="/shop" cta="Browse the shop" /></main>
  )

  const applyCoupon = () => {
    const found = coupons.find((c) => c.code === coupon.trim().toUpperCase() && c.active)
    if (found) { setApplied(found); toast(`${found.code} applied — ${found.percent}% off.`) }
    else { setApplied(null); toast('That coupon is not valid. Try WELCOME10.', 'error') }
  }

  const submit = (e) => {
    e.preventDefault(); setError('')
    // Stock is re-checked atomically inside placeOrder before deducting.
    const result = placeOrder({ items: cart.items, customer: form, payment, coupon: applied?.code || '' })
    if (!result.ok) { setError(result.message); toast(result.message, 'error'); return }
    cart.clear()
    navigate(`/order-confirmation/${result.order.number}`)
  }

  const field = (label, key, props = {}) => (
    <div><label className="label">{label}</label>
      <input required className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} {...props} /></div>
  )

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <p className="eyebrow">Checkout</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">Delivery &amp; payment</h1>
      {isDemoMode && <div className="mt-4"><DemoBadge />
        <p className="mt-2 text-sm text-ink/65">Demo checkout — no real payment is processed and no parcel is shipped. Stock deduction and order tracking work locally so you can test the full flow.</p></div>}

      <form onSubmit={submit} className="mt-10 grid gap-12 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-7">
          <section>
            <h2 className="font-serif text-2xl text-forest">Your details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {field('Full name', 'name')}
              {field('Phone (for delivery & tracking)', 'phone', { type: 'tel', placeholder: '03xx-xxxxxxx' })}
              {field('Email', 'email', { type: 'email' })}
              {field('City', 'city')}
              <div className="sm:col-span-2">{field('Delivery address', 'address')}</div>
              <div className="sm:col-span-2"><label className="label">Order notes (optional)</label>
                <textarea rows={2} className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
          </section>
          <section>
            <h2 className="font-serif text-2xl text-forest">Payment</h2>
            <div className="mt-4 space-y-3">
              {[['Cash on Delivery', 'Pay in cash when your parcel arrives.'],
                ['Bank Transfer', settings.bankDetails]].map(([value, desc]) => (
                <label key={value} className={`flex cursor-pointer gap-3 border p-4 transition ${payment === value ? 'border-forest bg-cream/70' : 'hairline hover:bg-cream/40'}`}>
                  <input type="radio" name="payment" checked={payment === value} onChange={() => setPayment(value)} className="mt-1 accent-[#1E3A2F]" />
                  <span><span className="font-bold text-forest">{value}</span><span className="block text-sm text-ink/65">{desc}</span></span>
                </label>
              ))}
            </div>
          </section>
          {error && <p className="border border-clay/50 bg-clay/10 p-4 font-semibold text-claydark">{error}</p>}
          <button className="btn-clay w-full !py-4 text-base">Place order · {rs(totals.total)}</button>
        </div>

        <aside className="h-fit bg-cream/70 p-6 lg:col-span-5">
          <h2 className="font-serif text-2xl text-forest">Order summary</h2>
          <div className="mt-4"><CartLines editable={false} /></div>
          <div className="mt-5 flex gap-2">
            <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Coupon code (try WELCOME10)" className="input uppercase" />
            <button type="button" onClick={applyCoupon} className="btn-outline shrink-0 !px-4">Apply</button>
          </div>
          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{rs(cart.subtotal)}</dd></div>
            {totals.discount > 0 && <div className="flex justify-between text-pine"><dt>Coupon {applied.code} (−{applied.percent}%)</dt><dd>−{rs(totals.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{totals.delivery === 0 ? 'Free' : rs(totals.delivery)}</dd></div>
            <div className="flex justify-between border-t hairline pt-3 text-base font-bold text-forest"><dt>Total</dt><dd>{rs(totals.total)}</dd></div>
          </dl>
          <p className="mt-4 text-xs text-ink/55">Free delivery on orders of {rs(settings.freeDeliveryOver)} or more (after discount). Stock is re-checked when you place the order.</p>
        </aside>
      </form>
    </main>
  )
}

export function OrderConfirmation() {
  const { number } = useParams()
  const { orders, isDemoMode } = useData()
  const order = orders.find((o) => o.number === number)
  if (!order) return <main className="mx-auto max-w-4xl px-4 py-16"><EmptyState title="Order not found" text="Check the order number, or track it with your phone number." to="/track" cta="Track order" /></main>
  return (
    <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <p className="eyebrow">Order placed</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">Shukriya, {order.customer.name.split(' ')[0]}.</h1>
      <p className="mt-3 text-ink/70">Your order number is <strong className="text-forest">{order.number}</strong>. Keep it with your phone number to track delivery.</p>
      {isDemoMode && <div className="mt-4"><DemoBadge /></div>}
      <div className="mt-10 bg-cream/70 p-6"><OrderTimeline status={order.status} /></div>
      <ul className="mt-8 divide-y divide-forest/10 border-y hairline">
        {order.items.map((i) => (
          <li key={i.key} className="flex justify-between py-3 text-sm">
            <span>{i.name} <span className="text-ink/55">· {i.sizeLabel} × {i.qty}</span></span>
            <span className="font-bold">{rs(i.unitPrice * i.qty)}</span>
          </li>
        ))}
      </ul>
      <dl className="mt-5 space-y-2 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{rs(order.subtotal)}</dd></div>
        {order.discount > 0 && <div className="flex justify-between text-pine"><dt>Coupon {order.coupon}</dt><dd>−{rs(order.discount)}</dd></div>}
        <div className="flex justify-between"><dt>Delivery</dt><dd>{order.delivery === 0 ? 'Free' : rs(order.delivery)}</dd></div>
        <div className="flex justify-between border-t hairline pt-3 text-base font-bold text-forest"><dt>Total ({order.payment})</dt><dd>{rs(order.total)}</dd></div>
      </dl>
      <p className="mt-5 text-sm text-ink/65">Delivering to {order.customer.address}, {order.customer.city} · {order.customer.phone}</p>
      <div className="mt-8 flex gap-3">
        <Link to="/track" className="btn-forest">Track this order</Link>
        <Link to="/shop" className="btn-outline">Continue shopping</Link>
      </div>
    </main>
  )
}

import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useData } from '../context/DataContext'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useToast } from '../context/ToastContext'
import { ProductCard, QtyStepper, Stars, EmptyState } from '../components/ui'
import { rs, packetPrice, isSoldOut } from '../lib/format'

export default function Product() {
  const { slug } = useParams()
  const { products, productBySlug, categoryName, reviews, addReview } = useData()
  const cart = useCart(); const wishlist = useWishlist(); const { toast } = useToast()
  const navigate = useNavigate()
  const product = productBySlug(slug)
  const [sizeIdx, setSizeIdx] = useState(0)
  const [qty, setQty] = useState(1)
  const [imgIdx, setImgIdx] = useState(0)
  const [form, setForm] = useState({ name: '', rating: 5, text: '' })

  const related = useMemo(() => product
    ? products.filter((p) => p.id !== product.id && p.visible !== false &&
        (p.category === product.category || p.season === product.season)).slice(0, 4) : [],
    [products, product])

  if (!product) return <main className="mx-auto max-w-4xl px-4 py-16"><EmptyState title="Product not found" text="It may have been removed from the catalogue." to="/shop" cta="Back to shop" /></main>

  const size = product.packetSizes[sizeIdx] || product.packetSizes[0]
  const soldOut = isSoldOut(product)
  const gallery = [product.image, '/images/sowing.jpg', '/images/seedlings.jpg'].filter((v, i, a) => a.indexOf(v) === i)
  const productReviews = reviews.filter((r) => r.productSlug === product.slug && r.status === 'approved')
  const maxQty = product.unlimited ? null : Math.max(product.stock - cart.inCartQty(product.id), 0)

  const buyNow = () => { if (cart.add(product, size, qty, { silent: true })) navigate('/checkout') }

  const specs = [
    ['Season to sow', product.season], ['Germination', product.germination],
    ['Flowering', product.flowering], ['Sunlight', product.sunlight], ['Watering', product.watering]
  ]

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <nav className="text-sm text-ink/55">
        <Link to="/shop" className="hover:text-forest">Shop</Link> /{' '}
        <Link to={`/shop?category=${product.category}`} className="hover:text-forest">{categoryName(product.category)}</Link> /{' '}
        <span className="font-semibold text-forest">{product.name}</span>
      </nav>

      <div className="mt-6 grid gap-12 lg:grid-cols-2">
        <div>
          <div className="img-zoom overflow-hidden bg-cream">
            <img src={gallery[imgIdx]} alt={product.name} className="aspect-[4/5] w-full object-cover sm:aspect-square" />
          </div>
          <div className="mt-3 flex gap-3">
            {gallery.map((src, i) => (
              <button key={src} onClick={() => setImgIdx(i)} aria-label={`Image ${i + 1}`}
                className={`overflow-hidden border-2 ${i === imgIdx ? 'border-forest' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                <img src={src} alt="" className="h-20 w-20 object-cover" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="eyebrow">{categoryName(product.category)}{product.badge ? ` · ${product.badge}` : ''}</p>
          <h1 className="h-display mt-2 text-4xl sm:text-5xl">{product.name}</h1>
          <p className="mt-1 font-serif text-lg italic text-ink/55">{product.latin}</p>
          <p className="mt-3 text-sm"><Stars value={product.rating} /> <span className="text-ink/60">{product.rating} · {product.reviews} reviews</span></p>
          <p className="mt-5 leading-relaxed text-ink/75">{product.description}</p>

          <p className="mt-6 font-serif text-3xl text-forest">{rs(packetPrice(product, size))}
            {product.compareAt && sizeIdx === 0 && <span className="ml-3 text-lg text-ink/45 line-through">{rs(product.compareAt)}</span>}
          </p>
          <p className={`mt-1 text-sm font-bold ${soldOut ? 'text-claydark' : 'text-pine'}`}>
            {soldOut ? 'Sold out — no orders can be placed.' :
              product.unlimited ? 'In stock (unlimited)' :
              product.stock <= 5 ? `Only ${product.stock} in stock — order soon.` : `In stock (${product.stock} available)`}
          </p>

          <fieldset className="mt-6">
            <legend className="label">Packet / pot size</legend>
            <div className="flex flex-wrap gap-2">
              {product.packetSizes.map((s, i) => (
                <button key={s.label} onClick={() => setSizeIdx(i)}
                  className={`border px-4 py-2.5 text-left text-sm transition ${i === sizeIdx ? 'border-forest bg-forest text-ivory' : 'border-forest/30 text-forest hover:bg-cream'}`}>
                  <span className="block font-bold">{s.label}</span>
                  <span className={i === sizeIdx ? 'text-ivory/75' : 'text-ink/55'}>{rs(packetPrice(product, s))}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QtyStepper qty={qty} max={maxQty} setQty={(v) => setQty(Math.max(1, maxQty != null ? Math.min(v, Math.max(maxQty, 1)) : v))} />
            <button disabled={soldOut} onClick={() => cart.add(product, size, qty)} className="btn-forest flex-1 sm:flex-none sm:px-10">
              {soldOut ? 'Sold out' : 'Add to bag'}
            </button>
            <button disabled={soldOut} onClick={buyNow} className="btn-clay flex-1 sm:flex-none sm:px-10">Buy now</button>
            <button onClick={() => wishlist.toggle(product)} aria-label="Toggle wishlist"
              className={`flex h-11 w-11 items-center justify-center border text-xl transition hover:text-clay ${wishlist.has(product.id) ? 'border-clay text-clay' : 'border-forest/30 text-forest/60'}`}>
              {wishlist.has(product.id) ? '♥' : '♡'}
            </button>
          </div>
          {maxQty != null && maxQty > 0 && qty >= maxQty && !soldOut &&
            <p className="mt-2 text-sm font-semibold text-claydark">That is all remaining stock{cart.inCartQty(product.id) ? ' (including what is already in your bag)' : ''}.</p>}
          <p className="mt-4 text-sm text-ink/60">Delivery Rs 350 · free over Rs 5,000 · cash on delivery or bank transfer.</p>

          <dl className="mt-8 divide-y divide-forest/10 border-y hairline">
            {specs.map(([k, v]) => (
              <div key={k} className="grid grid-cols-2 gap-4 py-3 text-sm">
                <dt className="font-bold uppercase tracking-wide text-forest/70">{k}</dt><dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-20 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 className="h-display text-3xl">Grower reviews</h2>
          {productReviews.length === 0
            ? <p className="mt-4 text-ink/65">No approved reviews yet — be the first after your first flowering.</p>
            : <ul className="mt-6 space-y-5">{productReviews.map((r) => (
                <li key={r.id} className="border-b hairline pb-5">
                  <Stars value={r.rating} />
                  <p className="mt-1.5 leading-relaxed text-ink/80">{r.text}</p>
                  <p className="mt-1 text-sm font-bold text-ink/60">{r.name} <span className="font-medium text-ink/40">· {r.date}</span></p>
                </li>))}</ul>}
        </div>
        <form className="h-fit bg-cream/70 p-6 lg:col-span-5" onSubmit={(e) => {
          e.preventDefault()
          addReview({ productSlug: product.slug, ...form })
          setForm({ name: '', rating: 5, text: '' })
          toast('Thank you — your review will appear after moderation.')
        }}>
          <h3 className="font-serif text-xl text-forest">Write a review</h3>
          <label className="label mt-4">Your name</label>
          <input required className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <label className="label mt-4">Rating</label>
          <select className="input" value={form.rating} onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)} ({n})</option>)}
          </select>
          <label className="label mt-4">Review</label>
          <textarea required rows={4} className="input" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })}
            placeholder="Germination, flowering, how it handled the weather…" />
          <button className="btn-forest mt-5 w-full">Submit review</button>
        </form>
      </section>

      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="h-display text-3xl">Pairs well with</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {related.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </main>
  )
}

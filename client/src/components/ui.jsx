import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { rs, isSoldOut } from '../lib/format'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { useData } from '../context/DataContext'

gsap.registerPlugin(ScrollTrigger)
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Subtle one-time rise on scroll; disabled for reduced motion.
export function Reveal({ children, className = '', delay = 0 }) {
  const ref = useRef(null)
  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return
    const tween = gsap.fromTo(ref.current, { y: 28, opacity: 0 }, {
      y: 0, opacity: 1, duration: 0.9, delay, ease: 'power3.out',
      scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true }
    })
    return () => { tween.scrollTrigger?.kill(); tween.kill() }
  }, [delay])
  return <div ref={ref} className={className}>{children}</div>
}

export const DemoBadge = () => (
  <span className="inline-block border border-clay/60 bg-clay/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-claydark">
    Demo mode — sample data, no real orders or payments
  </span>
)

export const Stars = ({ value }) => (
  <span className="text-clay" aria-label={`Rated ${value} of 5`}>
    {'★'.repeat(Math.round(value))}<span className="text-forest/25">{'★'.repeat(5 - Math.round(value))}</span>
  </span>
)

export function SectionHead({ eyebrow, title, text, linkTo, linkText }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-xl">
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="h-display mt-2 text-3xl sm:text-4xl">{title}</h2>
        {text && <p className="mt-3 text-[15px] leading-relaxed text-ink/70">{text}</p>}
      </div>
      {linkTo && <Link to={linkTo} className="link-underline text-sm font-bold text-forest">{linkText} →</Link>}
    </div>
  )
}

export function ProductCard({ product, tall = false }) {
  const { add } = useCart()
  const wishlist = useWishlist()
  const { categoryName } = useData()
  const soldOut = isSoldOut(product)
  const size = product.packetSizes[0]
  return (
    <article className="group flex flex-col">
      <div className="img-zoom relative overflow-hidden bg-cream">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <img src={product.image} alt={product.name} loading="lazy"
            className={`w-full object-cover ${tall ? 'aspect-[3/4]' : 'aspect-[4/5]'}`} />
        </Link>
        {product.badge && !soldOut && (
          <span className="absolute left-3 top-3 bg-ivory/95 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-forest">{product.badge}</span>
        )}
        {soldOut && (
          <span className="absolute left-3 top-3 bg-forest px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-ivory">Sold out</span>
        )}
        <button onClick={() => wishlist.toggle(product)} aria-label="Toggle wishlist"
          className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-ivory/95 text-lg transition hover:text-clay ${wishlist.has(product.id) ? 'text-clay' : 'text-forest/60'}`}>
          {wishlist.has(product.id) ? '♥' : '♡'}
        </button>
      </div>
      <div className="flex flex-1 flex-col pt-4">
        <p className="text-[11px] font-bold uppercase tracking-widest2 text-sage">{categoryName(product.category)}</p>
        <Link to={`/product/${product.slug}`} className="mt-1 font-serif text-lg leading-snug text-forest hover:text-claydark">{product.name}</Link>
        <p className="text-sm italic text-ink/55">{product.latin}</p>
        <p className="mt-1.5 text-sm"><Stars value={product.rating} /> <span className="text-ink/55">{product.rating} ({product.reviews})</span></p>
        <div className="mt-auto flex items-center justify-between pt-3">
          <p className="font-bold text-forest">{rs(product.price)}
            {product.compareAt && <span className="ml-2 text-sm font-medium text-ink/45 line-through">{rs(product.compareAt)}</span>}
          </p>
          {!product.unlimited && !soldOut && product.stock <= 5 &&
            <span className="text-xs font-bold text-claydark">Only {product.stock} left</span>}
        </div>
        <button disabled={soldOut} onClick={() => add(product, size, 1)}
          className="btn-outline mt-3 w-full !py-2.5">
          {soldOut ? 'Sold out' : 'Add to bag'}
        </button>
      </div>
    </article>
  )
}

export function QtyStepper({ qty, setQty, max }) {
  return (
    <div className="inline-flex items-center border border-forest/30">
      <button className="h-11 w-10 text-lg hover:bg-cream" onClick={() => setQty(qty - 1)} aria-label="Decrease quantity">−</button>
      <span className="w-10 text-center font-bold">{qty}</span>
      <button className="h-11 w-10 text-lg hover:bg-cream disabled:opacity-30" disabled={max != null && qty >= max}
        onClick={() => setQty(qty + 1)} aria-label="Increase quantity">+</button>
    </div>
  )
}

export const ORDER_STEPS = ['Pending', 'Confirmed', 'On the way', 'Delivered']
export function OrderTimeline({ status }) {
  if (status === 'Cancelled') return <p className="font-bold text-claydark">This order was cancelled. Stock was restored.</p>
  const idx = ORDER_STEPS.indexOf(status)
  return (
    <ol className="flex items-start">
      {ORDER_STEPS.map((step, i) => (
        <li key={step} className="relative flex-1 text-center">
          {i > 0 && <span className={`absolute left-[-50%] top-[7px] h-px w-full ${i <= idx ? 'bg-forest' : 'bg-forest/20'}`} />}
          <span className={`relative mx-auto block h-3.5 w-3.5 rounded-full border-2 ${i <= idx ? 'border-forest bg-forest' : 'border-forest/30 bg-ivory'}`} />
          <span className={`mt-2 block text-[11px] font-bold uppercase tracking-wide ${i <= idx ? 'text-forest' : 'text-ink/40'}`}>{step}</span>
        </li>
      ))}
    </ol>
  )
}

export const EmptyState = ({ title, text, to, cta }) => (
  <div className="border hairline bg-cream/60 px-6 py-16 text-center">
    <p className="font-serif text-2xl text-forest">{title}</p>
    <p className="mx-auto mt-2 max-w-md text-sm text-ink/65">{text}</p>
    {to && <Link to={to} className="btn-forest mt-6">{cta}</Link>}
  </div>
)

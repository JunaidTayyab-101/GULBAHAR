import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useData } from '../context/DataContext'
import { useToast } from '../context/ToastContext'
import { EmptyState, Reveal } from '../components/ui'

const wrap = 'mx-auto max-w-3xl px-4 py-14 sm:px-6'
const prose = 'mt-6 space-y-4 leading-relaxed text-ink/75'

export function Guides() {
  const { guides } = useData()
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="eyebrow">Learn</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">Care guides</h1>
      <p className="mt-3 max-w-xl text-ink/65">Written for Pakistani conditions — heat, monsoon, and all.</p>
      <div className="mt-10 grid gap-8 md:grid-cols-2">
        {guides.map((g, i) => (
          <Reveal key={g.slug} delay={i * 0.05}>
            <Link to={`/guides/${g.slug}`} className="group grid gap-5 sm:grid-cols-2">
              <div className="img-zoom overflow-hidden"><img src={g.image} alt={g.title} loading="lazy" className="aspect-[4/3] h-full w-full object-cover" /></div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-sage">{g.minutes} min read</p>
                <h2 className="mt-1 font-serif text-2xl leading-snug text-forest group-hover:text-claydark">{g.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink/65">{g.excerpt}</p>
                <span className="link-underline mt-3 inline-block text-sm font-bold text-forest">Read guide →</span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </main>
  )
}

export function GuideDetail() {
  const { slug } = useParams()
  const { guides } = useData()
  const guide = guides.find((g) => g.slug === slug)
  if (!guide) return <main className={wrap}><EmptyState title="Guide not found" text="" to="/guides" cta="All guides" /></main>
  return (
    <main className={wrap}>
      <p className="eyebrow">Care guide · {guide.minutes} min</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">{guide.title}</h1>
      <img src={guide.image} alt={guide.title} className="mt-8 aspect-[16/9] w-full object-cover" />
      <div className={prose}>
        <p className="font-serif text-xl leading-relaxed text-forest">{guide.excerpt}</p>
        {guide.body.map((para, i) => <p key={i}>{para}</p>)}
      </div>
      <Link to="/shop" className="btn-forest mt-10">Shop seeds for this guide</Link>
    </main>
  )
}

const FAQS = [
  ['How do I pay?', 'Cash on delivery anywhere in Pakistan, or bank transfer. Online card payment is not offered yet — in demo mode no real payment is processed at all.'],
  ['How much is delivery, and how long does it take?', 'Delivery is Rs 350, free on orders of Rs 5,000 or more. Orders are dispatched in 1–2 working days and typically arrive in 2–4 working days.'],
  ['What does the stock count mean?', 'It is exact. If 5 packets remain you can order up to 5; ordering 3 leaves 2, and a further order of 3 is refused. At 0 the product is sold out. Products marked unlimited are exempt.'],
  ['Can I use a coupon?', 'Yes — WELCOME10 gives 10% off. Enter it at checkout; only one coupon applies per order.'],
  ['How do I track my order without an account?', 'Use Track order with your order number (GB-XXXXXX) and the phone number you ordered with.'],
  ['What if my seeds do not germinate?', 'Tell us within the germination window on the packet, with a photo of your setup. If the batch is at fault we replace the packet or refund it.']
]

export function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <main className={wrap}>
      <p className="eyebrow">Help</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">Frequently asked questions</h1>
      <div className="mt-10 divide-y divide-forest/10 border-y hairline">
        {FAQS.map(([q, a], i) => (
          <div key={q}>
            <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between py-5 text-left font-serif text-lg text-forest">
              {q}<span className="text-clay">{open === i ? '−' : '+'}</span>
            </button>
            {open === i && <p className="pb-5 leading-relaxed text-ink/70">{a}</p>}
          </div>
        ))}
      </div>
    </main>
  )
}

export function Contact() {
  const { settings } = useData()
  const { toast } = useToast()
  const [sent, setSent] = useState(false)
  return (
    <main className={wrap}>
      <p className="eyebrow">Contact</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">Talk to a grower</h1>
      <p className="mt-3 text-ink/65">{settings.email}{settings.phone ? ` · ${settings.phone}` : ''} · {settings.city}</p>
      {sent ? <p className="mt-8 bg-cream/70 p-6 font-semibold text-forest">Message received — we reply within one working day.</p> : (
        <form className="mt-8 space-y-4" onSubmit={(e) => { e.preventDefault(); setSent(true); toast('Message sent.') }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><label className="label">Name</label><input required className="input" /></div>
            <div><label className="label">Email or phone</label><input required className="input" /></div>
          </div>
          <div><label className="label">Subject</label>
            <select className="input"><option>Order help</option><option>Growing advice</option><option>Wholesale</option><option>Other</option></select></div>
          <div><label className="label">Message</label><textarea required rows={5} className="input" /></div>
          <button className="btn-forest !py-3.5">Send message</button>
        </form>
      )}
    </main>
  )
}

const PAGES = {
  shipping: ['Shipping & delivery', [
    'Delivery is Rs 350 nationwide, free on orders of Rs 5,000 or more after any coupon discount.',
    'Orders are packed and dispatched within 1–2 working days. Typical delivery is 2–4 working days depending on city; remote areas may take longer.',
    'Potted plants are packed to protect foliage and soil. Open the box on arrival, water, and place plants in bright indirect light for a day before moving to their final spot.',
    'Track any order from the Track order page using your order number and phone number — no account needed.']],
  returns: ['Returns & refunds', [
    'Unopened seed packets can be returned within 14 days for a refund or exchange.',
    'If seed fails to germinate within the window printed on the packet despite following the guide, contact us with a photo — we replace the packet or refund it.',
    'Potted plants damaged in transit: photograph within 24 hours of delivery and we will replace or refund.',
    'Cash-on-delivery refunds are made by bank transfer or Easypaisa/JazzCash to the number you provide.']],
  privacy: ['Privacy policy', [
    'We collect only what an order needs: name, phone, email, delivery address and order contents.',
    'In demo mode, accounts, orders and Admin edits are stored only in your browser (localStorage) and never leave your device.',
    'When the live backend is configured, data is stored in Supabase and used solely to fulfil orders and answer messages. We do not sell personal data.',
    'You may ask us to delete your account and order history at any time via the contact page.']],
  terms: ['Terms of service', [
    'Prices are in Pakistani Rupees (PKR) and include applicable taxes unless stated otherwise.',
    'Stock counts are exact: orders cannot exceed available stock, and a product at zero stock cannot be ordered. Unlimited-stock products are exempt and labelled as such.',
    'An order is confirmed once its status moves from Pending to Confirmed. We may cancel and refund orders that cannot be fulfilled.',
    'Demo mode: where the Demo mode badge appears, data is sample data, no payment is processed and no goods are shipped.']]
}

export function SimplePage({ page }) {
  const [title, paras] = PAGES[page]
  return (
    <main className={wrap}>
      <p className="eyebrow">GULBAHAR</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">{title}</h1>
      <div className={prose}>{paras.map((p, i) => <p key={i}>{p}</p>)}</div>
    </main>
  )
}

export const NotFound = () => (
  <main className={wrap}><EmptyState title="This bed is empty (404)" text="The page you are looking for does not exist." to="/" cta="Back home" /></main>
)

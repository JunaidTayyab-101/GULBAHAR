import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useData } from '../context/DataContext'
import { ProductCard, Reveal, SectionHead, Stars, prefersReducedMotion } from '../components/ui'
import { rs } from '../lib/format'

gsap.registerPlugin(ScrollTrigger)

export default function Home() {
  const { products, categories, testimonials, guides, cms } = useData()
  const visible = products.filter((p) => p.visible !== false)
  const best = visible.filter((p) => p.bestSeller).slice(0, 8)
  const collections = visible.filter((p) => p.category === 'seasonal-flower-seeds')
  const plants = visible.filter((p) => p.category === 'small-flowering-plants')
  const heroImg = useRef(null)
  const [email, setEmail] = useState(''); const [joined, setJoined] = useState(false)

  useEffect(() => {
    if (prefersReducedMotion() || !heroImg.current) return
    const tween = gsap.to(heroImg.current, {
      yPercent: 12, ease: 'none',
      scrollTrigger: { trigger: heroImg.current, start: 'top top', end: 'bottom top', scrub: true }
    })
    return () => { tween.scrollTrigger?.kill(); tween.kill() }
  }, [])

  return (
    <main>
      {/* Editorial hero — asymmetric split, oversized serif */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-12 lg:pt-16">
        <div className="lg:col-span-5">
          <Reveal>
            <p className="eyebrow">{cms.heroEyebrow}</p>
            <h1 className="h-display mt-4 whitespace-pre-line text-5xl sm:text-6xl xl:text-7xl">{cms.heroTitle}</h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink/70">{cms.heroText}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/shop" className="btn-forest">Shop seeds &amp; plants</Link>
              <Link to="/guides/sowing-calendar-pakistan" className="btn-outline">Sowing calendar</Link>
            </div>
            <dl className="mt-12 grid max-w-md grid-cols-3 gap-4 border-t hairline pt-6 text-center sm:text-left">
              {[['24+', 'varieties trialled'], ['11', 'categories'], ['COD', 'across Pakistan']].map(([a, b]) => (
                <div key={b}><dt className="font-serif text-2xl text-forest">{a}</dt><dd className="text-xs text-ink/60">{b}</dd></div>
              ))}
            </dl>
          </Reveal>
        </div>
        <div className="relative lg:col-span-7">
          <div className="overflow-hidden">
            <img ref={heroImg} src={cms.heroImage} alt="Flowering garden" className="aspect-[4/3] w-full scale-110 object-cover lg:aspect-[16/11]" />
          </div>
          <div className="absolute -bottom-6 left-4 max-w-[260px] bg-ivory p-5 shadow-xl sm:left-8">
            <p className="eyebrow">Sow this month</p>
            <p className="mt-1 font-serif text-lg text-forest">Winter annuals &amp; gainda</p>
            <Link to="/shop?season=Winter" className="link-underline mt-2 inline-block text-sm font-bold text-claydark">See winter picks →</Link>
          </div>
        </div>
      </section>

      {/* Shop by category — varied editorial tiles, not a uniform grid */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6" id="categories">
        <SectionHead eyebrow="Browse" title="Shop by category" linkTo="/shop" linkText="All products"
          text="Eleven collections, from monsoon balsam to ready potted plants." />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {categories.map((c, i) => (
            <Reveal key={c.slug} delay={(i % 4) * 0.06} className={i === 0 || i === 8 ? 'col-span-2' : ''}>
              <Link to={`/shop?category=${c.slug}`} className="img-zoom group relative block overflow-hidden">
                <img src={c.image} alt={c.name} loading="lazy" className={`w-full object-cover ${i === 0 || i === 8 ? 'aspect-[2/1]' : 'aspect-[4/5]'}`} />
                <span className="absolute inset-x-0 bottom-0 bg-forest/85 px-4 py-3 text-ivory backdrop-blur-sm">
                  <span className="font-serif text-base sm:text-lg">{c.name}</span>
                  <span className="hidden text-xs text-ivory/70 sm:block">{c.blurb}</span>
                </span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Best sellers */}
      <section className="bg-cream/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead eyebrow="Loved by growers" title="Best sellers" linkTo="/shop?sort=rating" linkText="Shop all"
            text="The packets that sell out first, season after season." />
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {best.map((p, i) => <Reveal key={p.id} delay={(i % 4) * 0.06}><ProductCard product={p} tall={i % 2 === 0} /></Reveal>)}
          </div>
        </div>
      </section>

      {/* Seasonal collections — wide editorial rows */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHead eyebrow="Curated" title="Seasonal collections" text="Whole-season planting plans in one box, with a sowing calendar." />
        <div className="space-y-4">
          {collections.map((p, i) => (
            <Reveal key={p.id}>
              <Link to={`/product/${p.slug}`} className={`group grid overflow-hidden border hairline bg-white/50 md:grid-cols-2`}>
                <div className={`img-zoom overflow-hidden ${i % 2 ? 'md:order-2' : ''}`}>
                  <img src={p.image} alt={p.name} loading="lazy" className="aspect-[16/9] h-full w-full object-cover md:aspect-auto md:min-h-[280px]" />
                </div>
                <div className="flex flex-col justify-center p-7 sm:p-10">
                  <p className="eyebrow">{p.season} · {p.badge}</p>
                  <h3 className="h-display mt-2 text-3xl">{p.name}</h3>
                  <p className="mt-3 max-w-md text-[15px] leading-relaxed text-ink/70">{p.description}</p>
                  <p className="mt-5 font-bold text-forest">{rs(p.price)}
                    {p.compareAt && <span className="ml-2 font-medium text-ink/45 line-through">{rs(p.compareAt)}</span>}
                    <span className="link-underline ml-5 text-sm text-claydark">View collection →</span></p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Small flowering plants — split feature */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <div className="img-zoom overflow-hidden"><img src="/images/greenhouse.jpg" alt="Nursery plants" className="aspect-[4/5] w-full object-cover" loading="lazy" /></div>
        </Reveal>
        <div className="lg:col-span-7">
          <SectionHead eyebrow="No waiting" title="Small flowering plants, ready to place"
            text="Hardened outdoors in Lahore, shipped in their pots. Colour from the day the box opens." />
          <div className="grid gap-5 sm:grid-cols-3">
            {plants.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      {/* Brand story */}
      <section className="mt-16 bg-forest py-20 text-ivory">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <Reveal>
            <p className="eyebrow !text-sage">Our story</p>
            <h2 className="mt-3 font-serif text-4xl font-medium leading-tight sm:text-5xl">{cms.storyTitle}</h2>
            <p className="mt-5 max-w-lg leading-relaxed text-ivory/75">{cms.storyText}</p>
            <ul className="mt-8 space-y-3 text-sm">
              {['Germination tested every season, results on the packet', 'Honest stock counts — sold out means sold out', 'Cash on delivery, bank transfer, nationwide shipping'].map((t) => (
                <li key={t} className="flex gap-3"><span className="text-sage">✿</span>{t}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="grid grid-cols-2 gap-4">
              <img src="/images/bouquet.jpg" alt="Cut flowers" className="aspect-[3/4] w-full object-cover" loading="lazy" />
              <img src="/images/watering.jpg" alt="Watering seedlings" className="mt-10 aspect-[3/4] w-full object-cover" loading="lazy" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Care guides */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHead eyebrow="Learn" title="Care guides" linkTo="/guides" linkText="All guides" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {guides.map((g, i) => (
            <Reveal key={g.slug} delay={i * 0.06}>
              <Link to={`/guides/${g.slug}`} className="group block">
                <div className="img-zoom overflow-hidden"><img src={g.image} alt={g.title} loading="lazy" className="aspect-[4/3] w-full object-cover" /></div>
                <p className="mt-4 text-xs font-bold uppercase tracking-wider text-sage">{g.minutes} min read</p>
                <h3 className="mt-1 font-serif text-xl leading-snug text-forest group-hover:text-claydark">{g.title}</h3>
                <p className="mt-1.5 text-sm text-ink/65">{g.excerpt}</p>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-parchment/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHead eyebrow="From our growers" title="Gardens that speak for us" />
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {testimonials.map((t, i) => (
              <Reveal key={t.id} delay={i * 0.06}>
                <figure className={`h-full bg-ivory p-6 ${i % 2 ? 'lg:translate-y-4' : ''}`}>
                  <Stars value={t.rating} />
                  <blockquote className="mt-3 font-serif text-[17px] leading-relaxed text-forest">“{t.quote}”</blockquote>
                  <figcaption className="mt-4 text-sm font-bold text-ink/70">{t.name} <span className="font-medium text-ink/45">· {t.city}</span></figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter */}
      <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <Reveal>
          <p className="eyebrow">The sowing letter</p>
          <h2 className="h-display mt-3 text-4xl">Know what to sow, before the season turns.</h2>
          <p className="mx-auto mt-3 max-w-md text-ink/65">One practical email a month. No noise, unsubscribe anytime.</p>
          {joined ? <p className="mt-7 font-bold text-forest">Welcome aboard — your first letter arrives with the new month.</p> : (
            <form className="mx-auto mt-7 flex max-w-md" onSubmit={(e) => { e.preventDefault(); if (email.includes('@')) setJoined(true) }}>
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" className="input" />
              <button className="btn-forest shrink-0">Subscribe</button>
            </form>
          )}
        </Reveal>
      </section>
    </main>
  )
}

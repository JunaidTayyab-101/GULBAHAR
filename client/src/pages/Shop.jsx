import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useData } from '../context/DataContext'
import { ProductCard, EmptyState } from '../components/ui'
import { rs, isSoldOut } from '../lib/format'

const SEASONS = ['Spring', 'Summer', 'Monsoon', 'Autumn', 'Winter', 'All year']
const PRICE_BANDS = [
  ['all', 'All prices', 0, Infinity], ['u300', 'Under Rs 300', 0, 300],
  ['300-500', 'Rs 300 – 500', 300, 500], ['500-1000', 'Rs 500 – 1,000', 500, 1000],
  ['o1000', 'Over Rs 1,000', 1000, Infinity]
]

export default function Shop() {
  const { products, categories } = useData()
  const [params, setParams] = useSearchParams()
  const get = (k, d = '') => params.get(k) || d
  const set = (k, v) => {
    const next = new URLSearchParams(params)
    if (!v || v === 'all') next.delete(k); else next.set(k, v)
    setParams(next)
  }
  const category = get('category'), season = get('season'), band = get('price', 'all')
  const avail = get('avail'), sort = get('sort', 'featured'), q = get('q')

  const results = useMemo(() => {
    const [, , lo, hi] = PRICE_BANDS.find((b) => b[0] === band) || PRICE_BANDS[0]
    let list = products.filter((p) => p.visible !== false)
    if (category) list = list.filter((p) => p.category === category)
    if (season) list = list.filter((p) => p.season === season || p.season === 'All year')
    if (avail === 'in') list = list.filter((p) => !isSoldOut(p))
    if (avail === 'out') list = list.filter((p) => isSoldOut(p))
    list = list.filter((p) => p.price >= lo && p.price < hi)
    if (q) {
      const needle = q.toLowerCase()
      list = list.filter((p) => [p.name, p.latin, p.category, p.description].join(' ').toLowerCase().includes(needle))
    }
    const by = {
      'price-asc': (a, b) => a.price - b.price, 'price-desc': (a, b) => b.price - a.price,
      rating: (a, b) => b.rating - a.rating, name: (a, b) => a.name.localeCompare(b.name),
      featured: (a, b) => (b.bestSeller - a.bestSeller) || (isSoldOut(a) - isSoldOut(b))
    }
    return [...list].sort(by[sort] || by.featured)
  }, [products, category, season, band, avail, sort, q])

  const cat = categories.find((c) => c.slug === category)
  const selectCls = 'input !w-auto !py-2 text-sm font-semibold'

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="eyebrow">Shop</p>
      <h1 className="h-display mt-2 text-4xl sm:text-5xl">{cat ? cat.name : q ? `Results for “${q}”` : 'All seeds & plants'}</h1>
      {cat && <p className="mt-2 max-w-xl text-ink/65">{cat.blurb}</p>}

      <div id="categories" className="mt-8 flex flex-wrap gap-2">
        <button onClick={() => set('category', '')}
          className={`border px-3.5 py-1.5 text-sm font-bold transition ${!category ? 'border-forest bg-forest text-ivory' : 'border-forest/30 text-forest hover:bg-cream'}`}>All</button>
        {categories.map((c) => (
          <button key={c.slug} onClick={() => set('category', c.slug)}
            className={`border px-3.5 py-1.5 text-sm font-bold transition ${category === c.slug ? 'border-forest bg-forest text-ivory' : 'border-forest/30 text-forest hover:bg-cream'}`}>{c.name}</button>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3 border-y hairline py-4">
        <input value={q} onChange={(e) => set('q', e.target.value)} placeholder="Search…" className="input !w-44 !py-2" aria-label="Search" />
        <select value={season} onChange={(e) => set('season', e.target.value)} className={selectCls} aria-label="Season">
          <option value="">Any season</option>{SEASONS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={band} onChange={(e) => set('price', e.target.value)} className={selectCls} aria-label="Price">
          {PRICE_BANDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select value={avail} onChange={(e) => set('avail', e.target.value)} className={selectCls} aria-label="Availability">
          <option value="">Any availability</option><option value="in">In stock</option><option value="out">Sold out</option>
        </select>
        <select value={sort} onChange={(e) => set('sort', e.target.value)} className={`${selectCls} ml-auto`} aria-label="Sort">
          <option value="featured">Featured</option><option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option><option value="rating">Top rated</option>
          <option value="name">Name A–Z</option>
        </select>
        <span className="text-sm text-ink/55">{results.length} product{results.length === 1 ? '' : 's'}</span>
      </div>

      {results.length === 0
        ? <div className="mt-10"><EmptyState title="Nothing matches those filters" text="Try a different category, season or search term." to="/shop" cta="Clear filters" /></div>
        : <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {results.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>}
      <p className="mt-12 text-center text-sm text-ink/55">Delivery {rs(350)} · free on orders of {rs(5000)} or more · cash on delivery available.</p>
    </main>
  )
}

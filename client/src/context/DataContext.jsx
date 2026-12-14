import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { PRODUCTS, CATEGORIES, TESTIMONIALS, GUIDES, SEED_REVIEWS, SEED_COUPONS, DEFAULT_CMS, DEFAULT_SETTINGS, SEED_TEAM } from '../data/demo'
import { isDemoMode } from '../lib/supabase'
import { slugify, uid } from '../lib/format'

const DataContext = createContext(null)
export const useData = () => useContext(DataContext)
const KEY = 'gulbahar-data-v1'

const seed = () => ({
  products: PRODUCTS, categories: CATEGORIES, testimonials: TESTIMONIALS, guides: GUIDES,
  reviews: SEED_REVIEWS, coupons: SEED_COUPONS, orders: [], cms: DEFAULT_CMS,
  settings: DEFAULT_SETTINGS, team: SEED_TEAM
})

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...seed(), ...JSON.parse(raw) }
  } catch { /* fall through to seed */ }
  return seed()
}

// Single source of truth for catalogue/orders. In demo mode everything
// (including Admin edits and stock deductions) persists to localStorage.
// When Supabase/API are configured this is the seam to swap in live queries;
// the UI only talks to these actions.
export function DataProvider({ children }) {
  const [data, setData] = useState(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { /* storage full */ } }, [data])
  const patch = useCallback((fn) => setData((d) => ({ ...d, ...fn(d) })), [])

  const placeOrder = useCallback(({ items, customer, payment, coupon }) => {
    let result
    setData((d) => {
      // Aggregate quantity per product (packet sizes share one stock pool).
      const wanted = {}
      items.forEach((i) => { wanted[i.productId] = (wanted[i.productId] || 0) + i.qty })
      for (const [pid, qty] of Object.entries(wanted)) {
        const prod = d.products.find((x) => x.id === pid)
        if (!prod) { result = { ok: false, message: 'An item in your bag is no longer available.' }; return d }
        if (!prod.unlimited && qty > prod.stock) {
          result = { ok: false, message: prod.stock <= 0 ? `${prod.name} is sold out.` : `Only ${prod.stock} in stock — ${prod.name} cannot be ordered in quantity ${qty}.` }
          return d
        }
      }
      const subtotal = items.reduce((s, i) => s + i.unitPrice * i.qty, 0)
      const cpn = coupon ? d.coupons.find((c) => c.code === coupon.toUpperCase() && c.active) : null
      const discount = cpn ? Math.round(subtotal * cpn.percent / 100) : 0
      const delivery = subtotal - discount >= d.settings.freeDeliveryOver ? 0 : d.settings.deliveryFee
      const order = {
        id: uid('ord'), number: `GB-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        items, customer, payment, coupon: cpn?.code || '', subtotal, discount, delivery,
        total: subtotal - discount + delivery, status: 'Pending',
        createdAt: new Date().toISOString(), stockDeducted: true
      }
      result = { ok: true, order }
      return {
        ...d, orders: [order, ...d.orders],
        products: d.products.map((prod) => wanted[prod.id] && !prod.unlimited
          ? { ...prod, stock: prod.stock - wanted[prod.id] } : prod)
      }
    })
    return result
  }, [])

  const setOrderStatus = useCallback((orderId, status) => {
    setData((d) => {
      const order = d.orders.find((o) => o.id === orderId)
      if (!order || order.status === status) return d
      let products = d.products
      let stockDeducted = order.stockDeducted
      const wanted = {}
      order.items.forEach((i) => { wanted[i.productId] = (wanted[i.productId] || 0) + i.qty })
      if (status === 'Cancelled' && stockDeducted) { // restore stock on cancel
        products = products.map((prod) => wanted[prod.id] && !prod.unlimited ? { ...prod, stock: prod.stock + wanted[prod.id] } : prod)
        stockDeducted = false
      } else if (order.status === 'Cancelled' && status !== 'Cancelled' && !stockDeducted) { // re-deduct if reinstated
        const short = Object.entries(wanted).find(([pid, qty]) => {
          const prod = products.find((x) => x.id === pid)
          return prod && !prod.unlimited && qty > prod.stock
        })
        if (short) return d
        products = products.map((prod) => wanted[prod.id] && !prod.unlimited ? { ...prod, stock: prod.stock - wanted[prod.id] } : prod)
        stockDeducted = true
      }
      return { ...d, products, orders: d.orders.map((o) => o.id === orderId ? { ...o, status, stockDeducted } : o) }
    })
  }, [])

  const value = useMemo(() => ({
    ...data, isDemoMode, placeOrder, setOrderStatus,
    productBySlug: (slug) => data.products.find((p) => p.slug === slug),
    categoryName: (slug) => data.categories.find((c) => c.slug === slug)?.name || slug,
    saveProduct: (prod) => patch((d) => ({
      products: prod.id && d.products.some((x) => x.id === prod.id)
        ? d.products.map((x) => x.id === prod.id ? prod : x)
        : [...d.products, { ...prod, id: uid('p'), slug: prod.slug || slugify(prod.name) }]
    })),
    deleteProduct: (id) => patch((d) => ({ products: d.products.filter((x) => x.id !== id) })),
    saveCategory: (cat) => patch((d) => ({
      categories: d.categories.some((x) => x.slug === cat.slug)
        ? d.categories.map((x) => x.slug === cat.slug ? cat : x)
        : [...d.categories, { ...cat, slug: cat.slug || slugify(cat.name) }]
    })),
    deleteCategory: (slug) => patch((d) => ({ categories: d.categories.filter((x) => x.slug !== slug) })),
    saveCoupon: (cpn) => patch((d) => ({
      coupons: cpn.id && d.coupons.some((x) => x.id === cpn.id)
        ? d.coupons.map((x) => x.id === cpn.id ? cpn : x)
        : [...d.coupons, { ...cpn, id: uid('c') }]
    })),
    deleteCoupon: (id) => patch((d) => ({ coupons: d.coupons.filter((x) => x.id !== id) })),
    addReview: (review) => patch((d) => ({ reviews: [{ ...review, id: uid('r'), status: 'pending', date: new Date().toISOString().slice(0, 10) }, ...d.reviews] })),
    setReviewStatus: (id, status) => patch((d) => ({ reviews: d.reviews.map((r) => r.id === id ? { ...r, status } : r) })),
    deleteReview: (id) => patch((d) => ({ reviews: d.reviews.filter((r) => r.id !== id) })),
    saveCms: (cms) => patch(() => ({ cms })),
    saveSettings: (settings) => patch(() => ({ settings })),
    inviteTeam: (email, role) => patch((d) => d.team.some((t) => t.email === email.toLowerCase())
      ? {} : { team: [...d.team, { id: uid('tm'), email: email.toLowerCase(), role, status: 'invited' }] }),
    setTeamRole: (id, role) => patch((d) => ({ team: d.team.map((t) => t.id === id ? { ...t, role } : t) })),
    removeTeam: (id) => patch((d) => ({ team: d.team.filter((t) => t.id !== id) })),
    resetDemo: () => setData(seed())
  }), [data, patch, placeOrder, setOrderStatus])

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

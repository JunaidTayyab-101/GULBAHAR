import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useToast } from './ToastContext'
import { useData } from './DataContext'
import { packetPrice, stockCheck } from '../lib/format'

const CartContext = createContext(null)
export const useCart = () => useContext(CartContext)
const KEY = 'gulbahar-cart-v1'

export function CartProvider({ children }) {
  const { toast } = useToast()
  const { products } = useData()
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
  })
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(items)) }, [items])

  const inCartQty = useCallback((productId, list = items) =>
    list.filter((i) => i.productId === productId).reduce((s, i) => s + i.qty, 0), [items])

  // Returns true on success. Refuses (with toast) anything over stock.
  const add = useCallback((product, size, qty = 1, { silent = false } = {}) => {
    const wanted = inCartQty(product.id) + qty
    const check = stockCheck(product, wanted)
    if (!check.ok) { toast(check.message, 'error'); return false }
    const key = `${product.id}::${size.label}`
    setItems((list) => {
      const found = list.find((i) => i.key === key)
      if (found) return list.map((i) => i.key === key ? { ...i, qty: i.qty + qty } : i)
      return [...list, {
        key, productId: product.id, slug: product.slug, name: product.name,
        image: product.image, sizeLabel: size.label, unitPrice: packetPrice(product, size), qty
      }]
    })
    if (!silent) toast(`${product.name} added to your bag.`)
    return true
  }, [inCartQty, toast])

  const setQty = useCallback((key, qty) => {
    const item = items.find((i) => i.key === key)
    if (!item) return
    if (qty <= 0) { setItems((l) => l.filter((i) => i.key !== key)); return }
    const product = products.find((p) => p.id === item.productId)
    const others = inCartQty(item.productId) - item.qty
    const check = stockCheck(product, others + qty)
    if (!check.ok) { toast(check.message, 'error'); return }
    setItems((l) => l.map((i) => i.key === key ? { ...i, qty } : i))
  }, [items, products, inCartQty, toast])

  const value = useMemo(() => ({
    items, add, setQty, inCartQty,
    remove: (key) => setItems((l) => l.filter((i) => i.key !== key)),
    clear: () => setItems([]),
    count: items.reduce((s, i) => s + i.qty, 0),
    subtotal: items.reduce((s, i) => s + i.unitPrice * i.qty, 0)
  }), [items, add, setQty, inCartQty])
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

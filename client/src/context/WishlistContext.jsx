import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { useToast } from './ToastContext'

const WishlistContext = createContext(null)
export const useWishlist = () => useContext(WishlistContext)
const KEY = 'gulbahar-wishlist-v1'

export function WishlistProvider({ children }) {
  const { toast } = useToast()
  const [ids, setIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || [] } catch { return [] }
  })
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(ids)) }, [ids])
  const value = useMemo(() => ({
    ids, has: (id) => ids.includes(id),
    toggle: (product) => {
      const on = ids.includes(product.id)
      setIds(on ? ids.filter((x) => x !== product.id) : [...ids, product.id])
      toast(on ? `${product.name} removed from wishlist.` : `${product.name} saved to wishlist.`)
    }
  }), [ids, toast])
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

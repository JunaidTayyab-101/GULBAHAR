export const rs = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`
export const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const uid = (p = 'id') => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

// Packet-size price scaling, rounded to the nearest Rs 10 for clean pricing.
export const packetPrice = (product, size) =>
  Math.round((product.price * (size?.multiplier || 1)) / 10) * 10

// The stock rule, in one place: unlimited is exempt; otherwise an order may
// never exceed remaining stock, and stock 0 is sold out.
export function stockCheck(product, qty) {
  if (!product) return { ok: false, message: 'Product not found.' }
  if (product.unlimited) return { ok: true }
  if (product.stock <= 0) return { ok: false, message: `${product.name} is sold out.` }
  if (qty > product.stock)
    return { ok: false, message: `Only ${product.stock} in stock — ${product.name} cannot be ordered in quantity ${qty}.` }
  return { ok: true }
}
export const isSoldOut = (p) => !p.unlimited && p.stock <= 0

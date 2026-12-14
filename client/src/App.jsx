import { useEffect } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import { Header, Footer } from './components/layout'
import Home from './pages/Home'
import Shop from './pages/Shop'
import Product from './pages/Product'
import { Cart, Checkout, OrderConfirmation, Wishlist } from './pages/CartCheckout'
import { Account, TrackOrder } from './pages/Account'
import { Guides, GuideDetail, Faq, Contact, SimplePage, NotFound } from './pages/Info'
import Admin from './pages/Admin'

function ScrollToTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' })
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Header />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/order-confirmation/:number" element={<OrderConfirmation />} />
          <Route path="/account" element={<Account />} />
          <Route path="/track" element={<TrackOrder />} />
          <Route path="/guides" element={<Guides />} />
          <Route path="/guides/:slug" element={<GuideDetail />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/shipping" element={<SimplePage page="shipping" />} />
          <Route path="/returns" element={<SimplePage page="returns" />} />
          <Route path="/privacy" element={<SimplePage page="privacy" />} />
          <Route path="/terms" element={<SimplePage page="terms" />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </div>
      <Footer />
    </div>
  )
}

import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import Header from './components/Header.jsx'
import Footer from './components/Footer.jsx'
import FloatButtons from './components/FloatButtons.jsx'
import ReservePill from './components/ReservePill.jsx'
import { CafeSettingsProvider } from './components/CafeSettings.jsx'

const Home = lazy(() => import('./pages/Home.jsx'))
const Menu = lazy(() => import('./pages/Menu.jsx'))
const About = lazy(() => import('./pages/About.jsx'))
const Gallery = lazy(() => import('./pages/Gallery.jsx'))
const Reserve = lazy(() => import('./pages/Reserve.jsx'))
const Contact = lazy(() => import('./pages/Contact.jsx'))
const Order = lazy(() => import('./pages/Order.jsx'))
const Blog = lazy(() => import('./pages/Blog.jsx'))
const AdminImages = lazy(() => import('./pages/AdminImages.jsx'))

export default function App() {
  return (
    <CafeSettingsProvider>
      <Header />
      <Suspense fallback={<p className="container" role="status">Loading page…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/about" element={<About />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/reserve" element={<Reserve />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/order" element={<Order />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/admin" element={<AdminImages />} />
        </Routes>
      </Suspense>
      <Footer />
      <ReservePill />
      <FloatButtons />
    </CafeSettingsProvider>
  )
}

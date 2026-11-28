import { useEffect, useState } from 'react'
import { getGallery } from '../api.js'
import Newsletter from '../components/Newsletter.jsx'
import localGalleryItems from '../data/galleryItems.js'

export default function Gallery() {
  const [galleryItems, setGalleryItems] = useState(localGalleryItems)
  const [filter, setFilter] = useState('all')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    getGallery()
      .then((data) => {
        if (active && Array.isArray(data)) setGalleryItems(data)
      })
      .catch((requestError) => {
        if (active) setError(requestError.message)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const galleryFilters = [
    { key: 'all', label: 'All Photos' },
    ...Array.from(new Set(galleryItems.map((item) => item.category).filter(Boolean))).map(
      (key) => ({
        key,
        label:
          {
            interior: 'Café Interior',
            coffee: 'Coffee Specials',
            bakery: 'Bakery Delights',
          }[key] || key.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
      }),
    ),
  ]
  const items = filter === 'all' ? galleryItems : galleryItems.filter((i) => i.category === filter)

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Visual Gallery</h1>
          <div className="rule"></div>
          <p>Take a look around {galleryItems.length ? 'the café' : 'our gallery'}.</p>
        </div>
      </section>

      <div className="menu-tools" style={{ textAlign: 'center' }}>
        <div className="container chip-row" style={{ justifyContent: 'center' }}>
          {galleryFilters.map((f) => (
            <button
              key={f.key}
              className={`chip${filter === f.key ? ' active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <section>
        <div className="container">
          {loading && <p role="status">Loading gallery…</p>}
          {error && (
            <p className="form-error" role="alert">
              Gallery unavailable: {error}
            </p>
          )}
          <div className="gallery-grid">
            {items.map((item) => (
              <div className="gallery-item" key={item.id}>
                <img src={item.img} alt={item.title} />
                <div className="cap">
                  <span>{item.category}</span>
                  <b>{item.title}</b>
                </div>
                {!loading && !error && items.length === 0 && <p>No photos to display yet.</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <Newsletter />
    </>
  )
}

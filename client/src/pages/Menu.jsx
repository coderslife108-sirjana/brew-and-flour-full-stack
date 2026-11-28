import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMenu } from '../api.js'
import localMenuItems from '../data/menuItems.js'
import Newsletter from '../components/Newsletter.jsx'
import { useCafeSettings } from '../components/CafeSettings.jsx'
import { formatCurrency } from '../currency.js'

const dietTags = {
  veg: { label: 'Veg', className: 'veg' },
  vegan: { label: 'Vegan', className: 'veg' },
  gf: { label: 'Gluten Free', className: 'gf' },
}

export default function Menu() {
  const settings = useCafeSettings()
  const [menuItems, setMenuItems] = useState(localMenuItems)
  const [loadError, setLoadError] = useState('')
  const [loading, setLoading] = useState(true)

  const [query, setQuery] = useState('')
  const [priceRange, setPriceRange] = useState('all')
  const [category, setCategory] = useState('all')
  const [dietFilter, setDietFilter] = useState('all')
  const [likedOnly, setLikedOnly] = useState(false)
  const [liked, setLiked] = useState(new Set())

  useEffect(() => {
    let cancelled = false
    getMenu()
      .then((data) => {
        if (!cancelled) setMenuItems(Array.isArray(data) ? data : [])
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const toggleLike = (id) => {
    setLiked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const categories = useMemo(
    () => [
      { key: 'all', label: 'All' },
      ...Array.from(new Set(menuItems.map((item) => item.category).filter(Boolean))).map((key) => ({
        key,
        label:
          {
            tea: 'Tea & Other',
            savory: 'Bakery Savory',
            sweet: 'Bakery Sweet',
            breakfast: 'All-Day Breakfast',
          }[key] || key.replace(/[-_]/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
      })),
    ],
    [menuItems],
  )

  const categoryCounts = useMemo(() => {
    const counts = { all: menuItems.length }
    categories.forEach((c) => {
      if (c.key !== 'all') counts[c.key] = menuItems.filter((m) => m.category === c.key).length
    })
    return counts
  }, [menuItems, categories])

  const filtered = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesCategory = category === 'all' || item.category === category
      const matchesDiet = dietFilter === 'all' || (item.diet || []).includes(dietFilter)
      const matchesLiked = !likedOnly || liked.has(item.id)
      const matchesQuery = !query || item.name.toLowerCase().includes(query.toLowerCase())
      let matchesPrice = true
      if (priceRange === 'low') matchesPrice = item.price < 150
      else if (priceRange === 'mid') matchesPrice = item.price >= 150 && item.price <= 300
      else if (priceRange === 'high') matchesPrice = item.price > 300
      return matchesCategory && matchesDiet && matchesLiked && matchesQuery && matchesPrice
    })
  }, [menuItems, category, dietFilter, likedOnly, liked, query, priceRange])

  const clearFilters = () => {
    setQuery('')
    setPriceRange('all')
    setCategory('all')
    setDietFilter('all')
    setLikedOnly(false)
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Our Menu</h1>
          <div className="rule"></div>
          <p>Explore the food and drinks available at {settings.name}.</p>
        </div>
      </section>

      <div className="menu-tools">
        <div className="container">
          {loadError && (
            <p style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '12px' }}>
              Couldn't reach the menu service: {loadError}
            </p>
          )}
          <div className="search-box">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              placeholder="Search menu items..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="filter-row">
            <select
              className="price-select"
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
            >
              <option value="all">Prices: All Ranges</option>
              <option value="low">Under {formatCurrency(150, settings.currency)}</option>
              <option value="mid">
                {formatCurrency(150, settings.currency)} – {formatCurrency(300, settings.currency)}
              </option>
              <option value="high">Above {formatCurrency(300, settings.currency)}</option>
            </select>
            <div className="chip-row">
              <button
                className={`chip${dietFilter === 'all' ? ' active' : ''}`}
                onClick={() => setDietFilter('all')}
              >
                All Items
              </button>
              <button
                className={`chip${dietFilter === 'veg' ? ' active' : ''}`}
                onClick={() => setDietFilter('veg')}
              >
                Veg
              </button>
              <button
                className={`chip${dietFilter === 'vegan' ? ' active' : ''}`}
                onClick={() => setDietFilter('vegan')}
              >
                Vegan
              </button>
              <button
                className={`chip${dietFilter === 'gf' ? ' active' : ''}`}
                onClick={() => setDietFilter('gf')}
              >
                Gluten Free
              </button>
              <button
                className={`chip liked${likedOnly ? ' active' : ''}`}
                onClick={() => setLikedOnly((v) => !v)}
              >
                &#9829; Liked Only
              </button>
            </div>
            <div className="filter-meta">
              <span>Showing {filtered.length} items</span>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault()
                  clearFilters()
                }}
              >
                Clear all filters
              </a>
            </div>
          </div>
        </div>
      </div>

      <section>
        <div className="container">
          <div className="special-banner">
            <h3>Something for Every Visit</h3>
            <p>Browse the current selection and find a new favorite.</p>
          </div>

          <div className="category-tabs">
            {categories.map((c) => (
              <button
                key={c.key}
                className={category === c.key ? 'active' : ''}
                onClick={() => setCategory(c.key)}
              >
                {c.label}
                {c.key !== 'all' ? ` (${categoryCounts[c.key] ?? 0})` : ''}
              </button>
            ))}
          </div>

          <div className="menu-grid">
            {filtered.map((item) => (
              <div className="menu-card" key={item.id}>
                <div className="thumb">
                  <img src={item.img} alt={item.name} />
                  <button
                    className={`heart-btn${liked.has(item.id) ? ' liked' : ''}`}
                    onClick={() => toggleLike(item.id)}
                    aria-label="Like this item"
                  >
                    {liked.has(item.id) ? '\u2665' : '\u2661'}
                  </button>
                </div>
                <div className="body">
                  <div className="tag-row">
                    {(item.diet || []).map((d) => (
                      <span key={d} className={`tag ${dietTags[d]?.className || 'veg'}`}>
                        {dietTags[d]?.label || d}
                      </span>
                    ))}
                  </div>
                  <h3>{item.name}</h3>
                  <p className="desc">{item.desc}</p>
                  <div className="price-row">
                    <span className="price">{formatCurrency(item.price, settings.currency)}</span>
                    <Link
                      className="reserve-btn"
                      to={`/reserve?item=${encodeURIComponent(item.name)}`}
                      aria-label={`Reserve ${item.name}`}
                    >
                      Reserve
                    </Link>
                  </div>
                </div>
              </div>
            ))}
            {loading && <p role="status">Loading menu…</p>}
            {!loading && !loadError && filtered.length === 0 && (
              <p style={{ gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)' }}>
                No items match your filters. Try clearing them above.
              </p>
            )}
          </div>
        </div>
      </section>

      <Newsletter />
    </>
  )
}

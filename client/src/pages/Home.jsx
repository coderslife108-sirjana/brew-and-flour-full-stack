import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Newsletter from '../components/Newsletter.jsx'
import { useCafeSettings } from '../components/CafeSettings.jsx'
import { formatCurrency } from '../currency.js'
import { getMenu } from '../api.js'

const photos = [
  [
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600&q=80',
    'Freshly prepared coffee',
  ],
  [
    'https://images.unsplash.com/photo-1481833761820-0509d3217039?w=600&q=80',
    'A welcoming café interior',
  ],
  [
    'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80',
    'Freshly baked pastries',
  ],
]

export default function Home() {
  const settings = useCafeSettings()
  const [menuItems, setMenuItems] = useState([])
  const [menuError, setMenuError] = useState('')

  useEffect(() => {
    let active = true
    getMenu()
      .then((items) => {
        if (active) setMenuItems(items.slice(0, 3))
      })
      .catch((error) => {
        if (active) setMenuError(error.message)
      })
    return () => {
      active = false
    }
  }, [])

  const { latitude, longitude } = settings.mapCoordinates
  const mapUrl = `https://www.google.com/maps?q=${latitude},${longitude}`

  return (
    <>
      <section className="hero">
        <div className="container hero-inner">
          <div>
            <span className="eyebrow-dot">
              <span className="dot"></span> YOUR NEIGHBORHOOD CAFÉ
            </span>
            <h1>
              {settings.name}
              <br />
              <em>{settings.tagline}</em>
            </h1>
            <p className="lead">{settings.aboutText}</p>
            <div className="hero-ctas">
              <Link to="/reserve" className="btn btn-gold">
                Reserve a Table &rarr;
              </Link>
              <Link to="/menu" className="btn btn-outline-dark">
                Explore the Menu
              </Link>
            </div>
            <div className="hero-stats">
              <div className="stat">
                <b>Made fresh</b>
                <span>Thoughtful food and drink</span>
              </div>
              <div className="stat">
                <b>Made for you</b>
                <span>Warm, welcoming service</span>
              </div>
              <div className="stat">
                <b>Come by</b>
                <span>{settings.address}</span>
              </div>
            </div>
          </div>
          <div className="hero-collage">
            {photos.map(([src, alt], index) => (
              <img key={src} className={`img${index + 1}`} src={src} alt={alt} />
            ))}
          </div>
        </div>
      </section>

      <div className="ticker">
        <div className="ticker-track">
          <span>&#9656; A WARM WELCOME, EVERY DAY</span>
          <span>&#9656; GOOD THINGS ARE MADE FRESH</span>
          <span>&#9656; YOUR TABLE IS WAITING</span>
          <span>&#9656; A WARM WELCOME, EVERY DAY</span>
        </div>
      </div>

      <section>
        <div className="container">
          <div className="quickfacts">
            <h3>Welcome to {settings.name}</h3>
            <p>{settings.aboutText}</p>
          </div>
          <div className="trust-row">
            <div className="item">Thoughtful ingredients</div>
            <div className="item">Freshly prepared</div>
            <div className="item">A place to gather</div>
          </div>
        </div>
      </section>

      <section id="headliners">
        <div className="container">
          <div className="section-head">
            <h2>From Our Menu</h2>
            <p>Explore a few favorites from the café.</p>
            <div className="rule"></div>
          </div>
          {menuError && (
            <p className="form-error" role="alert">
              Menu unavailable: {menuError}
            </p>
          )}
          <div className="grid-3">
            {menuItems.map((item) => (
              <div className="food-card" key={item.id}>
                <div className="thumb">
                  <img src={item.img} alt={item.name} />
                </div>
                <div className="body">
                  <h3>{item.name}</h3>
                  <p>{item.desc}</p>
                  <p className="price">{formatCurrency(item.price, settings.currency)}</p>
                  <Link to="/menu" className="link">
                    View the Menu &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="foundations-section">
        <div className="container">
          <div className="section-head">
            <h2>Made with Care</h2>
            <p>Good food, good company, and the details that make a visit feel special.</p>
            <div className="rule"></div>
          </div>
          <div className="grid-3">
            <div className="value-card">
              <div className="icon-circle">&#9749;</div>
              <h3>Good Coffee</h3>
              <p>Carefully prepared drinks, made to be enjoyed at your own pace.</p>
            </div>
            <div className="value-card">
              <div className="icon-circle">&#127838;</div>
              <h3>Fresh Food</h3>
              <p>A considered menu with something comforting for every part of the day.</p>
            </div>
            <div className="value-card">
              <div className="icon-circle">&#128101;</div>
              <h3>Good Company</h3>
              <p>A welcoming spot for catching up, taking a break, or sharing a meal.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="insta-section">
        <div className="container">
          <h2>A Little Look Around</h2>
          <p>Find a seat, take a breath, and enjoy something good.</p>
          <div className="rule" style={{ margin: '22px auto 0' }}></div>
          <div className="insta-grid">
            {photos.map(([src, alt]) => (
              <img key={src} src={src} alt={alt} />
            ))}
            <img
              src="https://images.unsplash.com/photo-1509440159596-0249088772ff?w=400&q=80"
              alt="Fresh bread"
            />
          </div>
          {settings.socialLinks.instagram && (
            <a
              href={settings.socialLinks.instagram}
              target="_blank"
              rel="noreferrer"
              className="btn btn-dark"
            >
              Follow us on Instagram
            </a>
          )}
        </div>
      </section>

      <section id="find-us">
        <div className="container">
          <div className="section-head">
            <h2>Find Us</h2>
            <p>{settings.address}</p>
            <div className="rule"></div>
          </div>
          <div className="map-wrap">
            <iframe
              title={`Map showing ${settings.name}`}
              src={`${mapUrl}&output=embed`}
              loading="lazy"
              allowFullScreen
            ></iframe>
          </div>
          <div className="location-detail">
            <div>
              <div className="block">
                <span className="icon">&#128205;</span>
                <div>
                  <h4>Address</h4>
                  <p>{settings.address}</p>
                </div>
              </div>
              <div className="block">
                <span className="icon">&#128337;</span>
                <div>
                  <h4>Opening Hours</h4>
                  {settings.openingHours.map(({ day, hours }) => (
                    <p key={day}>
                      {day}: {hours}
                    </p>
                  ))}
                </div>
              </div>
              <div className="hero-ctas">
                <a href={mapUrl} target="_blank" rel="noreferrer" className="btn btn-dark">
                  Get Directions
                </a>
                <Link to="/reserve" className="btn btn-outline">
                  Request a Table
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Newsletter />
    </>
  )
}

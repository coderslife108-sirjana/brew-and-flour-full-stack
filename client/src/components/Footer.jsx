import { Link } from 'react-router-dom'
import { useCafeSettings } from './CafeSettings.jsx'

export default function Footer() {
  const settings = useCafeSettings()
  const socialLinks = Object.entries(settings.socialLinks).filter(([, url]) => url)

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="logo">
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt={settings.name} />
              ) : (
                settings.name
              )}
            </div>
            <p>{settings.tagline}</p>
            <div className="footer-social">
              {socialLinks.map(([name, url]) => (
                <a key={name} href={url} target="_blank" rel="noreferrer" aria-label={name}>
                  {name}
                </a>
              ))}
            </div>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul>
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/menu">Our Menu</Link>
              </li>
              <li>
                <Link to="/about">About Story</Link>
              </li>
              <li>
                <Link to="/gallery">Visual Gallery</Link>
              </li>
              <li>
                <Link to="/reserve">Reserve Table</Link>
              </li>
              <li>
                <Link to="/contact">Contact Information</Link>
              </li>
              <li>
                <Link to="/order">Order Online</Link>
              </li>
              <li>
                <Link to="/blog">Our Blog</Link>
              </li>
              <li>
                <Link to="/admin">Admin sign in</Link>
              </li>
            </ul>
          </div>
          <div>
            <h4>Hours</h4>
            {settings.openingHours.map(({ day, hours }) => (
              <div className="hours-row" key={day}>
                <span>{day}</span>
                <span>{hours}</span>
              </div>
            ))}
          </div>
          <div>
            <h4>Contact</h4>
            <div className="contact-row">&#128205; {settings.address}</div>
            <div className="contact-row">
              &#128222; <a href={`tel:${settings.phone}`}>{settings.phone}</a>
            </div>
            <div className="contact-row">
              &#9993; <a href={`mailto:${settings.email}`}>{settings.email}</a>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            &copy; {new Date().getFullYear()} {settings.name}. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  )
}

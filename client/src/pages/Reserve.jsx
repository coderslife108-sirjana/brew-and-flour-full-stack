import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { submitReservation } from '../api.js'
import { useCafeSettings } from '../components/CafeSettings.jsx'

const initialForm = { name: '', phone: '', email: '', date: '', time: '', guests: '', notes: '' }

export default function Reserve() {
  const settings = useCafeSettings()
  const [searchParams] = useSearchParams()
  const selectedItem = searchParams.get('item')?.trim().slice(0, 120) || ''
  const [form, setForm] = useState(initialForm)
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('')

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setStatus('loading')
    setErrorMsg('')
    try {
      const notes = [
        selectedItem && `Requested menu item: ${selectedItem}`,
        form.notes.trim(),
      ]
        .filter(Boolean)
        .join('\n\n')
      await submitReservation({ ...form, notes })
      setStatus('success')
      setForm(initialForm)
    } catch (err) {
      setStatus('error')
      setErrorMsg(err.message)
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Reserve a Table</h1>
          <div className="rule"></div>
          <p>Request a table at {settings.name}. We will contact you to confirm availability.</p>
        </div>
      </section>

      <section>
        <div className="container">
          <div className="form-wrap">
            <div className="reservation-form-heading">
              <span className="eyebrow-dot">
                <span className="dot" />
                Your visit
              </span>
              <h2>Plan your visit</h2>
              <p>Share your details and our team will be in touch to confirm your table.</p>
            </div>
            {selectedItem && (
              <div className="reservation-selected-item" role="status">
                <span>Requested menu item</span>
                <strong>{selectedItem}</strong>
              </div>
            )}
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Full Name</label>
                  <input
                    type="text"
                    id="name"
                    placeholder="Your name"
                    value={form.name}
                    onChange={update('name')}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="phone">Phone Number</label>
                  <input
                    type="tel"
                    id="phone"
                    placeholder={settings.phone}
                    value={form.phone}
                    onChange={update('phone')}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="remail">Email Address</label>
                <input
                  type="email"
                  id="remail"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={update('email')}
                  required
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="date">Date</label>
                  <input
                    type="date"
                    id="date"
                    value={form.date}
                    onChange={update('date')}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="time">Time</label>
                  <input
                    type="time"
                    id="time"
                    value={form.time}
                    onChange={update('time')}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="guests">Number of Guests</label>
                <select id="guests" value={form.guests} onChange={update('guests')} required>
                  <option value="">Select guests</option>
                  <option>1 Guest</option>
                  <option>2 Guests</option>
                  <option>3 Guests</option>
                  <option>4 Guests</option>
                  <option>5+ Guests</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="notes">Special Requests (optional)</label>
                <textarea
                  id="notes"
                  placeholder="Window seat, birthday cake, dietary needs..."
                  value={form.notes}
                  onChange={update('notes')}
                ></textarea>
              </div>
              <button type="submit" className="btn btn-gold" disabled={status === 'loading'}>
                {status === 'loading' ? 'Submitting…' : 'Confirm Reservation'}
              </button>
            </form>
            {status === 'success' && (
              <div className="form-success" style={{ display: 'block' }}>
                Thank you! Your table request has been received — we'll confirm by phone or email
                shortly.
              </div>
            )}
            {status === 'error' && (
              <div
                className="form-success"
                style={{
                  display: 'block',
                  background: 'var(--danger-background)',
                  color: 'var(--danger)',
                }}
              >
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

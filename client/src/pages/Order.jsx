import { useEffect, useMemo, useState } from 'react'
import { getMenu, submitOrder } from '../api.js'
import localMenuItems from '../data/menuItems.js'
import { useCafeSettings } from '../components/CafeSettings.jsx'
import { formatCurrency } from '../currency.js'

export default function Order() {
  const settings = useCafeSettings()
  const [menuItems, setMenuItems] = useState(localMenuItems)
  const [cart, setCart] = useState({})
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [menuLoading, setMenuLoading] = useState(true)

  useEffect(() => {
    getMenu()
      .then((items) => {
        if (Array.isArray(items)) setMenuItems(items)
      })
      .catch(() =>
        setError(
          'Could not load the live menu. You can still browse; placing an order needs the server online.',
        ),
      )
      .finally(() => setMenuLoading(false))
  }, [])

  const cartItems = useMemo(
    () =>
      menuItems
        .filter((item) => cart[item.id])
        .map((item) => ({ ...item, quantity: cart[item.id] })),
    [menuItems, cart],
  )
  const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const changeQuantity = (id, amount) => {
    setCart((current) => {
      const quantity = (current[id] || 0) + amount
      const next = { ...current }
      if (quantity <= 0) delete next[id]
      else next[id] = Math.min(quantity, 50)
      return next
    })
    setError('')
    setMessage('')
  }

  const placeOrder = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    setMessage('')
    try {
      const result = await submitOrder({
        name,
        phone,
        items: cartItems.map(({ id, quantity }) => ({ id, quantity })),
      })
      setMessage(
        `Pickup request #${result.order.id} received. It is not confirmed until the café contacts you.`,
      )
      setCart({})
      setName('')
      setPhone('')
    } catch (submitError) {
      setError(submitError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>Order for Pickup</h1>
          <div className="rule"></div>
          <p>
            Choose your favorites from {settings.name} and send a pickup request. Pay at the
            counter.
          </p>
        </div>
      </section>

      <section>
        <div className="container order-page">
          <div>
            <h2 className="order-section-title">Menu</h2>
            {menuLoading && <p role="status">Loading menu…</p>}
            {!menuLoading && error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="order-menu-list">
              {menuItems.map((item) => (
                <article className="order-menu-item" key={item.id}>
                  <div>
                    <h3>{item.name}</h3>
                    <p>{item.desc}</p>
                    <strong>{formatCurrency(item.price, settings.currency)}</strong>
                  </div>
                  <button
                    className="btn btn-outline"
                    type="button"
                    onClick={() => changeQuantity(item.id, 1)}
                  >
                    Add
                  </button>
                </article>
              ))}
            </div>
          </div>

          <aside className="order-cart">
            <h2>Your pickup</h2>
            {cartItems.length === 0 ? (
              <p className="order-empty">Your cart is empty. Add something from the menu.</p>
            ) : (
              <ul className="order-cart-items">
                {cartItems.map((item) => (
                  <li key={item.id}>
                    <span>
                      {item.name} × {item.quantity}
                    </span>
                    <span>{formatCurrency(item.price * item.quantity, settings.currency)}</span>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.id, -1)}
                      aria-label={`Remove one ${item.name}`}
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() => changeQuantity(item.id, 1)}
                      aria-label={`Add one ${item.name}`}
                    >
                      +
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="order-total">
              <strong>Total</strong>
              <strong>{formatCurrency(total, settings.currency)}</strong>
            </p>
            <form onSubmit={placeOrder}>
              <div className="form-group">
                <label htmlFor="order-name">Name</label>
                <input
                  id="order-name"
                  required
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
              </div>
              <div className="form-group">
                <label htmlFor="order-phone">Phone</label>
                <input
                  id="order-phone"
                  type="tel"
                  placeholder={settings.phone}
                  required
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                />
              </div>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              {message && (
                <p className="form-success" role="status">
                  {message}
                </p>
              )}
              <button
                className="btn btn-gold order-submit"
                type="submit"
                disabled={!cartItems.length || submitting}
              >
                {submitting ? 'Sending…' : 'Send pickup request'}
              </button>
            </form>
            <p className="order-payment-note">
              This is a pickup request, not a confirmed order. Payment is collected at pickup;
              online payment is not available.
            </p>
          </aside>
        </div>
      </section>
    </>
  )
}

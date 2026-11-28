import Newsletter from '../components/Newsletter.jsx'
import { useCafeSettings } from '../components/CafeSettings.jsx'

export default function About() {
  const settings = useCafeSettings()

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1>About {settings.name}</h1>
          <div className="rule"></div>
          <p>{settings.tagline}</p>
        </div>
      </section>

      <section>
        <div className="container story-grid">
          <div>
            <h2>A Place to Pause and Enjoy</h2>
            <p>{settings.aboutText}</p>
            <p>
              Whether you are stopping in for a quick drink or settling in for a meal, we want every
              visit to feel easy, warm, and worth repeating.
            </p>
            <p>Come by, find your favorite, and make yourself at home.</p>
          </div>
          <img
            src="https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=700&q=80"
            alt="Café interior"
          />
        </div>
      </section>

      <section className="stats-strip">
        <div className="container grid-3">
          <div>
            <h3>Good Ingredients</h3>
            <span>THOUGHTFULLY CHOSEN</span>
          </div>
          <div>
            <h3>Made with Care</h3>
            <span>FRESHLY PREPARED</span>
          </div>
          <div>
            <h3>Warm Welcome</h3>
            <span>EVERY TIME YOU VISIT</span>
          </div>
        </div>
      </section>

      <section>
        <div className="container">
          <div className="section-head">
            <h2>Our Core Philosophies</h2>
            <p>The simple ideas behind the food, drink, and hospitality we share.</p>
            <div className="rule"></div>
          </div>
          <div className="grid-3">
            <div className="value-card">
              <div className="icon-circle">&#9749;</div>
              <h3>Quality Coffee</h3>
              <p>
                Carefully prepared coffee and a menu of drinks made for slow mornings and lively
                afternoons.
              </p>
            </div>
            <div className="value-card">
              <div className="icon-circle">&#127838;</div>
              <h3>Fresh Baked Daily</h3>
              <p>
                Freshly prepared food, familiar favorites, and new things to discover on every
                visit.
              </p>
            </div>
            <div className="value-card">
              <div className="icon-circle">&#128101;</div>
              <h3>Cozy Community</h3>
              <p>
                A welcoming place to meet friends, share a meal, or take a quiet moment for
                yourself.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="quote-strip">
        <div className="container">
          <p>"We don't just serve coffee. We give people a reason to slow down."</p>
          <div className="rule" style={{ margin: '0 auto' }}></div>
        </div>
      </section>

      <section className="space-tour">
        <div className="container">
          <div className="section-head">
            <h2>Come on In</h2>
            <p>
              A glimpse of the spaces where our guests gather, unwind, and enjoy something good.
            </p>
            <div className="rule"></div>
          </div>
          <div className="tour-grid">
            <img
              src="https://images.unsplash.com/photo-1521017432531-fbd92d768814?w=500&q=80"
              alt="Café sign"
            />
            <img
              src="https://images.unsplash.com/photo-1447933601403-0c6688de566e?w=500&q=80"
              alt="Coffee cups from above"
            />
            <img
              src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=500&q=80"
              alt="Café seating area"
            />
          </div>
        </div>
      </section>

      <Newsletter />
    </>
  )
}

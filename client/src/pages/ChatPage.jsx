import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Brand from '../components/Brand.jsx';
import { request } from '../api.js';

const QUICK_QUESTIONS = [
  "What's on the menu?",
  'Are you open now?',
  'Do you have vegetarian options?',
  'Where are you?',
];

function StatusPill({ today }) {
  if (!today) return null;
  if (today.openNow) {
    return (
      <span className="pill pill-open">
        <span className="pill-dot" /> Open now, until {today.closes}
      </span>
    );
  }
  if (today.closed) {
    return (
      <span className="pill pill-closed">
        <span className="pill-dot" /> Closed today
      </span>
    );
  }
  return (
    <span className="pill pill-closed">
      <span className="pill-dot" /> Closed now, today {today.opens} - {today.closes}
    </span>
  );
}

export default function ChatPage() {
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const sessionRef = useRef(null);
  const logRef = useRef(null);

  useEffect(() => {
    request('/public/restaurant')
      .then((payload) => {
        setData(payload);
        setMessages([
          {
            role: 'assistant',
            content: `Hi, welcome to ${payload.restaurant.name}. Ask me anything about the menu, prices, opening hours or bookings. Arabic or English, both are fine.`,
          },
        ]);
      })
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages, sending]);

  async function send(text) {
    const message = String(text ?? input).trim();
    if (!message || sending || !data) return;

    setInput('');
    setMessages((previous) => [...previous, { role: 'user', content: message }]);
    setSending(true);

    try {
      const response = await request(`/public/restaurant/${data.restaurant.slug}/chat`, {
        method: 'POST',
        body: { message, sessionId: sessionRef.current },
      });
      sessionRef.current = response.sessionId;
      setMessages((previous) => [...previous, { role: 'assistant', content: response.reply }]);
    } catch {
      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          content: "I couldn't reach the restaurant just now. Please try again in a moment.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    send();
  }

  if (loadError) {
    return (
      <div className="page">
        <div className="empty-state">
          <h1>The assistant is offline</h1>
          <p>Start the server, then reload this page.</p>
        </div>
      </div>
    );
  }

  const restaurant = data?.restaurant;
  const today = data?.today;

  return (
    <div className="page">
      <header className="site-header">
        <Brand />
        <div className="site-header-right">
          <span className="header-note">AI assistant for cafés and restaurants</span>
          <Link to="/owner/login" className="btn btn-quiet">
            Owner login
          </Link>
        </div>
      </header>

      <main className="chat-layout">
        <section className="hero">
          <div className="hero-inner">
            <p className="eyebrow">Your table, your questions</p>
            <h1>{restaurant ? restaurant.name : 'Café Noor'}</h1>
            <p className="tagline">
              {restaurant?.tagline ||
                'Specialty coffee, slow breakfasts and homemade basbousa in the heart of Zagazig.'}
            </p>

            <div className="hero-status">
              <StatusPill today={today} />
            </div>

            {data?.menu?.length > 0 && (
              <div className="hero-menu">
                <p className="hero-menu-label">From the menu</p>
                <ul>
                  {data.menu.slice(0, 3).map((item) => (
                    <li key={item.id}>
                      <span className="hero-menu-name">{item.name}</span>
                      <span className="hero-menu-dots" aria-hidden="true" />
                      <span className="hero-menu-price">
                        {item.price} {data.restaurant.currency}
                      </span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="hero-menu-link"
                  onClick={() => send("What's on the menu?")}
                >
                  See the full menu
                </button>
              </div>
            )}

            <dl className="hero-meta">
              <div>
                <dt>Today</dt>
                <dd>
                  {today && !today.closed
                    ? `${today.opens} - ${today.closes}`
                    : today
                      ? 'Closed'
                      : 'Loading'}
                </dd>
              </div>
              <div>
                <dt>Find us</dt>
                <dd>{restaurant?.address || '12 Ahmed Orabi Street, Zagazig'}</dd>
              </div>
              <div>
                <dt>Call</dt>
                <dd>{restaurant?.phone || '+20 100 123 4567'}</dd>
              </div>
            </dl>

            <p className="hero-footnote">
              Every answer comes from this café's own menu, hours and house rules, in Arabic or
              English.
            </p>
          </div>
        </section>

        <section className="chat-card" aria-label="Chat with the café assistant">
          <div className="chat-head">
            <span className="chat-avatar" aria-hidden="true">
              {restaurant ? restaurant.name.slice(0, 1) : 'C'}
            </span>
            <div>
              <p className="chat-title">Café assistant</p>
              <p className="chat-subtitle">Usually answers in a second</p>
            </div>
          </div>

          <div className="chat-log" ref={logRef} aria-live="polite">
            {messages.map((message, index) => (
              <div key={index} className={`bubble ${message.role}`} dir="auto">
                {message.content}
              </div>
            ))}
            {sending && (
              <div className="bubble assistant typing" aria-label="The assistant is typing">
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <div className="chips">
            {QUICK_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                className="chip"
                onClick={() => send(question)}
                disabled={sending || !data}
              >
                {question}
              </button>
            ))}
          </div>

          <form className="composer" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about the menu, hours or bookings"
              aria-label="Your question"
              maxLength={500}
            />
            <button type="submit" className="btn btn-primary" disabled={sending || !input.trim()}>
              Send
            </button>
          </form>
        </section>
      </main>

      <footer className="site-footer">
        <span>TableTalk</span>
        <span>Built for small restaurants and cafés</span>
      </footer>
    </div>
  );
}

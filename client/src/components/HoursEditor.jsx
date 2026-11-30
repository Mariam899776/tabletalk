import { useEffect, useState } from 'react';
import { request } from '../api.js';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function HoursEditor({ notify }) {
  const [hours, setHours] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    request('/owner/hours', { auth: true })
      .then((result) => {
        // Make sure all seven days exist in the form, even before the first save.
        const byDay = new Map(result.hours.map((row) => [Number(row.weekday), row]));
        const full = DAYS.map((_, weekday) =>
          byDay.get(weekday) || { weekday, opens: '09:00', closes: '22:00', closed: 0 },
        );
        setHours(full);
      })
      .catch(() => setError('Could not load opening hours.'))
      .finally(() => setLoading(false));
  }, []);

  function update(weekday, key, value) {
    setDirty(true);
    setHours((current) =>
      current.map((row) => (row.weekday === weekday ? { ...row, [key]: value } : row)),
    );
  }

  async function save() {
    setBusy(true);
    setError('');
    try {
      const result = await request('/owner/hours', { method: 'PUT', body: { hours }, auth: true });
      setHours(result.hours);
      setDirty(false);
      notify('Opening hours saved');
    } catch (err) {
      setError(
        err.code === 'time_invalid' ? 'Each open day needs a valid opening and closing time.' : 'Could not save hours.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Opening hours</h2>
          <p className="muted">
            The assistant reads these times. A shift that ends after midnight, like 18:00 to 02:00,
            works too.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={save} disabled={busy || !dirty}>
          {busy ? 'Saving...' : dirty ? 'Save changes' : 'Saved'}
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading && <p className="muted">Loading hours...</p>}

      {!loading && (
        <ul className="hours-list">
          {hours.map((row) => (
            <li key={row.weekday} className={`hours-row ${row.closed ? 'is-closed' : ''}`}>
              <span className="hours-day">{DAYS[row.weekday]}</span>

              <label className="field field-inline">
                <span className="sr-only">Opens</span>
                <input
                  type="time"
                  value={row.opens}
                  disabled={Boolean(row.closed)}
                  onChange={(event) => update(row.weekday, 'opens', event.target.value)}
                />
              </label>

              <span className="hours-dash">to</span>

              <label className="field field-inline">
                <span className="sr-only">Closes</span>
                <input
                  type="time"
                  value={row.closes}
                  disabled={Boolean(row.closed)}
                  onChange={(event) => update(row.weekday, 'closes', event.target.value)}
                />
              </label>

              <label className="check check-inline">
                <input
                  type="checkbox"
                  checked={Boolean(row.closed)}
                  onChange={(event) => update(row.weekday, 'closed', event.target.checked ? 1 : 0)}
                />
                <span>Closed</span>
              </label>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

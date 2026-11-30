import { useEffect, useState } from 'react';
import { request } from '../api.js';

function timeAgo(sqlDate) {
  if (!sqlDate) return '';
  // SQLite stores "YYYY-MM-DD HH:MM:SS" in UTC.
  const then = new Date(`${String(sqlDate).replace(' ', 'T')}Z`);
  const seconds = Math.max(1, Math.round((Date.now() - then.getTime()) / 1000));
  if (seconds < 90) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

function sentenceCase(text) {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export default function TopQuestions({ overview }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    request('/owner/questions?days=30&limit=10', { auth: true })
      .then(setData)
      .catch(() => setError('Could not load customer questions.'));
  }, []);

  const topCount = data?.questions?.length ? data.questions[0].count : 1;

  return (
    <>
      <div className="stat-grid">
        <div className="stat">
          <p className="stat-label">Chats, last 30 days</p>
          <p className="stat-value">{data ? data.chats : '-'}</p>
        </div>
        <div className="stat">
          <p className="stat-label">Questions asked</p>
          <p className="stat-value">{data ? data.questionsAsked : '-'}</p>
        </div>
        <div className="stat">
          <p className="stat-label">Menu items</p>
          <p className="stat-value">{overview ? overview.counts.menuItems : '-'}</p>
        </div>
        <div className="stat">
          <p className="stat-label">Custom answers</p>
          <p className="stat-value">{overview ? overview.counts.faqs : '-'}</p>
        </div>
      </div>

      <section className="card">
        <div className="card-head">
          <div>
            <h2>What customers ask</h2>
            <p className="muted">
              Grouped from the stored chat log. If the same question keeps coming up, add a custom
              answer or put it on the menu.
            </p>
          </div>
        </div>

        {error && <p className="form-error">{error}</p>}
        {!error && !data && <p className="muted">Loading questions...</p>}

        {data && !data.questions.length && (
          <p className="muted">No customer questions in the last 30 days yet.</p>
        )}

        {data && data.questions.length > 0 && (
          <ul className="question-list">
            {data.questions.map((row) => (
              <li key={row.question} className="question-row">
                <div className="question-head">
                  <span className="question-text" dir="auto">{sentenceCase(row.example || row.question)}</span>
                  <span className="question-count">
                    {row.count} {row.count === 1 ? 'time' : 'times'}
                  </span>
                </div>
                <div className="bar">
                  <span style={{ width: `${Math.max(8, (row.count / topCount) * 100)}%` }} />
                </div>
                <p className="question-time">Last asked {timeAgo(row.last_asked)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

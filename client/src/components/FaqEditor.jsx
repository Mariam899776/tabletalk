import { useCallback, useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { request } from '../api.js';

function FaqForm({ initial, busy, error, onCancel, onSubmit }) {
  const [question, setQuestion] = useState(initial?.question || '');
  const [answer, setAnswer] = useState(initial?.answer || '');

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ question: question.trim(), answer: answer.trim() });
      }}
    >
      <label className="field">
        <span>Customer question</span>
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Do you have oat milk?"
          required
        />
      </label>

      <label className="field">
        <span>Answer</span>
        <textarea
          rows={4}
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          placeholder="Yes, oat milk is available for 10 EGP extra."
          required
        />
      </label>

      <p className="hint">
        Write questions the way customers ask them, in Arabic or English. The assistant matches on
        the words in the question.
      </p>

      {error && <p className="form-error">{error}</p>}

      <div className="modal-actions">
        <button type="button" className="btn btn-quiet" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving...' : 'Save answer'}
        </button>
      </div>
    </form>
  );
}

export default function FaqEditor({ notify }) {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    const result = await request('/owner/faqs', { auth: true });
    setFaqs(result.faqs);
  }, []);

  useEffect(() => {
    load()
      .catch(() => setError('Could not load the FAQ list.'))
      .finally(() => setLoading(false));
  }, [load]);

  async function save(values) {
    setBusy(true);
    setFormError('');
    try {
      if (editing?.id) {
        await request(`/owner/faqs/${editing.id}`, { method: 'PATCH', body: values, auth: true });
        notify('Answer updated');
      } else {
        await request('/owner/faqs', { method: 'POST', body: values, auth: true });
        notify('Answer added');
      }
      setEditing(null);
      await load();
    } catch {
      setFormError('Could not save this answer. Both fields are required.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(faq) {
    if (!window.confirm('Delete this answer?')) return;
    try {
      await request(`/owner/faqs/${faq.id}`, { method: 'DELETE', auth: true });
      await load();
      notify('Answer deleted');
    } catch {
      notify('Could not delete this answer');
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Custom answers</h2>
          <p className="muted">
            Anything the menu and hours do not cover: Wi-Fi, parking, delivery, kids' seats. These
            are the first answers the assistant reaches for.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setFormError('');
            setEditing({});
          }}
        >
          Add answer
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading && <p className="muted">Loading answers...</p>}

      {!loading && !faqs.length && <p className="muted">No custom answers yet.</p>}

      <ul className="faq-list">
        {faqs.map((faq) => (
          <li key={faq.id} className="faq-row">
            <div className="faq-main">
              <p className="faq-question">{faq.question}</p>
              <p className="faq-answer">{faq.answer}</p>
            </div>
            <div className="item-actions">
              <button
                type="button"
                className="btn btn-quiet btn-small"
                onClick={() => {
                  setFormError('');
                  setEditing(faq);
                }}
              >
                Edit
              </button>
              <button type="button" className="btn btn-danger btn-small" onClick={() => remove(faq)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editing && (
        <Modal title={editing.id ? 'Edit answer' : 'New answer'} onClose={() => setEditing(null)}>
          <FaqForm
            initial={editing}
            busy={busy}
            error={formError}
            onCancel={() => setEditing(null)}
            onSubmit={save}
          />
        </Modal>
      )}
    </section>
  );
}

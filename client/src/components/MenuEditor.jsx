import { useCallback, useEffect, useState } from 'react';
import Modal from './Modal.jsx';
import { request } from '../api.js';

function ItemForm({ initial, busy, error, onCancel, onSubmit }) {
  const [form, setForm] = useState({
    name: initial?.name || '',
    description: initial?.description || '',
    price: initial?.price ?? '',
    category: initial?.category || 'Menu',
    // A new item is available by default; an existing one keeps its state.
    available: initial?.available === undefined ? true : Boolean(initial.available),
  });

  function update(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({
          ...form,
          name: form.name.trim(),
          price: Number(form.price),
        });
      }}
    >
      <label className="field">
        <span>Name</span>
        <input
          value={form.name}
          onChange={(event) => update('name', event.target.value)}
          placeholder="Flat White"
          required
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Price</span>
          <input
            type="number"
            min="0"
            step="0.5"
            value={form.price}
            onChange={(event) => update('price', event.target.value)}
            placeholder="55"
            required
          />
        </label>

        <label className="field">
          <span>Category</span>
          <input
            value={form.category}
            onChange={(event) => update('category', event.target.value)}
            placeholder="Coffee"
          />
        </label>
      </div>

      <label className="field">
        <span>Description</span>
        <textarea
          rows={3}
          value={form.description}
          onChange={(event) => update('description', event.target.value)}
          placeholder="Double espresso with steamed milk. Vegetarian."
        />
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={form.available}
          onChange={(event) => update('available', event.target.checked)}
        />
        <span>Available today</span>
      </label>

      {error && <p className="form-error">{error}</p>}

      <div className="modal-actions">
        <button type="button" className="btn btn-quiet" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? 'Saving...' : 'Save item'}
        </button>
      </div>
    </form>
  );
}

export default function MenuEditor({ notify }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const load = useCallback(async () => {
    const result = await request('/owner/menu-items', { auth: true });
    setItems(result.items);
  }, []);

  useEffect(() => {
    load()
      .catch(() => setError('Could not load the menu. Is the server running?'))
      .finally(() => setLoading(false));
  }, [load]);

  async function save(values) {
    setBusy(true);
    setFormError('');
    try {
      if (editing?.id) {
        await request(`/owner/menu-items/${editing.id}`, { method: 'PATCH', body: values, auth: true });
        notify('Item updated');
      } else {
        await request('/owner/menu-items', { method: 'POST', body: values, auth: true });
        notify('Item added');
      }
      setEditing(null);
      await load();
    } catch (err) {
      setFormError(
        err.code === 'price_invalid' ? 'Enter a price of 0 or more.' : 'Could not save this item.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function toggleAvailable(item) {
    const next = item.available ? 0 : 1;
    setItems((current) =>
      current.map((row) => (row.id === item.id ? { ...row, available: next } : row)),
    );
    try {
      await request(`/owner/menu-items/${item.id}`, {
        method: 'PATCH',
        body: { available: Boolean(next) },
        auth: true,
      });
      notify(next ? `${item.name} is back on the menu` : `${item.name} marked unavailable`);
    } catch {
      setItems((current) =>
        current.map((row) => (row.id === item.id ? { ...row, available: item.available } : row)),
      );
      notify('Could not change availability');
    }
  }

  async function remove(item) {
    if (!window.confirm(`Delete "${item.name}" from the menu?`)) return;
    try {
      await request(`/owner/menu-items/${item.id}`, { method: 'DELETE', auth: true });
      await load();
      notify('Item deleted');
    } catch {
      notify('Could not delete this item');
    }
  }

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Menu</h2>
          <p className="muted">
            {items.length} items. Only available items are shown to customers and used by the
            assistant.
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
          Add item
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}
      {loading && <p className="muted">Loading menu...</p>}

      {!loading && !items.length && (
        <p className="muted">No items yet. Add the first dish to get started.</p>
      )}

      <ul className="item-list">
        {items.map((item) => (
          <li key={item.id} className={`item-row ${item.available ? '' : 'is-off'}`}>
            <div className="item-main">
              <div className="item-title">
                <strong>{item.name}</strong>
                <span className="item-category">{item.category}</span>
                {!item.available && <span className="badge badge-off">Unavailable</span>}
              </div>
              {item.description && <p className="item-desc">{item.description}</p>}
            </div>

            <span className="item-price">
              {item.price} EGP
            </span>

            <div className="item-actions">
              <label className="switch" title={item.available ? 'Mark unavailable' : 'Mark available'}>
                <input
                  type="checkbox"
                  checked={Boolean(item.available)}
                  onChange={() => toggleAvailable(item)}
                />
                <span className="switch-track" />
                <span className="sr-only">Available today</span>
              </label>
              <button
                type="button"
                className="btn btn-quiet btn-small"
                onClick={() => {
                  setFormError('');
                  setEditing(item);
                }}
              >
                Edit
              </button>
              <button type="button" className="btn btn-danger btn-small" onClick={() => remove(item)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>

      {editing && (
        <Modal title={editing.id ? 'Edit item' : 'New menu item'} onClose={() => setEditing(null)}>
          <ItemForm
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

import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  HeartHandshake,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import { categories, emptyPost, formatDate } from '../lib/presentation.js';

export function AuthModal({ onClose, onSuccess }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api(`/auth/${mode === 'login' ? 'login' : 'register'}`, {
        method: 'POST',
        body: mode === 'login' ? { email: form.email, password: form.password } : form,
      });
      onSuccess(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <ModalShell onClose={onClose}>
      <div className="auth-visual">
        <span className="auth-mark">
          <HeartHandshake size={25} />
        </span>
        <div className="auth-note">
          “A good campus
          <br />
          looks out for each other.”
        </div>
        <span className="auth-visual-bottom">
          <Sparkles size={15} /> Northbridge community board
        </span>
      </div>
      <div className="modal-main auth-main">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <div className="modal-eyebrow">YOUR CAMPUS ACCOUNT</div>
        <h2>{mode === 'login' ? 'Welcome back.' : 'Join the board.'}</h2>
        <p className="modal-subtitle">
          {mode === 'login'
            ? 'Sign in to post or respond to an item.'
            : 'Create an account to help reunite campus items.'}
        </p>
        <form className="form-stack" onSubmit={submit}>
          {mode === 'register' && (
            <FormField label="Your name">
              <input
                required
                minLength="2"
                maxLength="60"
                autoComplete="name"
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="e.g. Sam Taylor"
              />
            </FormField>
          )}
          <FormField label="Campus email">
            <input
              required
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="you@northbridge.edu"
            />
          </FormField>
          <FormField label="Password">
            <input
              required
              type="password"
              minLength={mode === 'register' ? 8 : 1}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              placeholder={mode === 'register' ? 'At least 8 characters' : 'Your password'}
            />
          </FormField>
          {error && <div className="form-error">{error}</div>}
          <button className="button-primary button-wide" disabled={busy}>
            {busy ? 'One moment...' : mode === 'login' ? 'Sign in' : 'Create account'}{' '}
            <ArrowUpRight size={16} />
          </button>
        </form>
        <p className="auth-switch">
          {mode === 'login' ? 'New to the board?' : 'Already have an account?'}{' '}
          <button
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setError('');
            }}
          >
            {mode === 'login' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
        <div className="auth-privacy">
          <ShieldCheck size={15} /> Your account details stay private.
        </div>
      </div>
    </ModalShell>
  );
}

export function PostModal({ item, onClose, onSubmit }) {
  const [form, setForm] = useState(
    item
      ? { ...emptyPost, ...item, occurredAt: new Date(item.occurredAt).toISOString().slice(0, 10) }
      : emptyPost,
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit({
        type: form.type,
        title: form.title,
        category: form.category,
        description: form.description,
        location: form.location,
        verificationDetails: form.verificationDetails || '',
        occurredAt: new Date(`${form.occurredAt}T12:00:00`).toISOString(),
      });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <ModalShell onClose={onClose} compact>
      <div className="modal-main post-main">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <div className="modal-eyebrow">COMMUNITY BOARD</div>
        <h2>{item ? 'Update your post' : 'What happened?'}</h2>
        <p className="modal-subtitle">
          Share enough detail for someone to recognize it. Keep unique identifying details private.
        </p>
        <form className="form-stack post-form" onSubmit={submit}>
          <div className="segmented">
            <button
              type="button"
              className={form.type === 'lost' ? 'selected' : ''}
              onClick={() => setForm({ ...form, type: 'lost' })}
            >
              <Search size={15} /> I lost something
            </button>
            <button
              type="button"
              className={form.type === 'found' ? 'selected' : ''}
              onClick={() => setForm({ ...form, type: 'found' })}
            >
              <HeartHandshake size={15} /> I found something
            </button>
          </div>
          <FormField label="Short title">
            <input
              required
              minLength="4"
              maxLength="90"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="e.g. Navy blue water bottle"
            />
          </FormField>
          <div className="form-row">
            <FormField label="Category">
              <select
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
              >
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </FormField>
            <FormField label="Date">
              <input
                required
                type="date"
                value={form.occurredAt}
                onChange={(event) => setForm({ ...form, occurredAt: event.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Where on campus?">
            <input
              required
              minLength="2"
              maxLength="100"
              value={form.location}
              onChange={(event) => setForm({ ...form, location: event.target.value })}
              placeholder="e.g. Library, second floor"
            />
          </FormField>
          <FormField label="Public description">
            <textarea
              required
              minLength="10"
              maxLength="700"
              rows="3"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Color, shape, or anything that helps someone recognize it"
            />
          </FormField>
          <FormField
            label="Private verification detail"
            hint="Only you can see this. Use it to assess responses; a receipt is not required."
          >
            <textarea
              maxLength="500"
              rows="2"
              value={form.verificationDetails || ''}
              onChange={(event) => setForm({ ...form, verificationDetails: event.target.value })}
              placeholder="A unique mark, contents, or other detail you can check"
            />
          </FormField>
          {error && <div className="form-error">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="button-outline" onClick={onClose}>
              Cancel
            </button>
            <button className="button-primary" disabled={busy}>
              {busy ? 'Saving...' : item ? 'Save changes' : 'Publish post'}{' '}
              <ArrowUpRight size={15} />
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

export function ClaimModal({ item, onClose, onSubmit }) {
  const [details, setDetails] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSubmit(details);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <ModalShell onClose={onClose} compact>
      <div className="modal-main claim-main">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <div className="modal-eyebrow">PRIVATE RESPONSE</div>
        <h2>Tell them what you know.</h2>
        <div className="claim-modal-item">
          <span className={`type-pill ${item.type === 'lost' ? 'lost-pill' : 'found-pill'}`}>
            <i /> {item.type}
          </span>
          <strong>{item.title}</strong>
          <small>
            <MapPin size={13} /> {item.location} · {formatDate(item.occurredAt)}
          </small>
        </div>
        <p className="modal-subtitle">
          Share details that help the poster check the match. No receipt is needed. If you aren’t
          sure, you can suggest meeting in person after they review your response.
        </p>
        <form className="form-stack" onSubmit={submit}>
          <FormField label="Your response">
            <textarea
              required
              minLength="12"
              maxLength="700"
              rows="5"
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              placeholder="Describe the item or explain how you can verify the match..."
            />
          </FormField>
          {error && <div className="form-error">{error}</div>}
          <div className="modal-actions">
            <button type="button" className="button-outline" onClick={onClose}>
              Cancel
            </button>
            <button className="button-primary" disabled={busy}>
              {busy ? 'Sending...' : 'Send private response'} <ArrowUpRight size={15} />
            </button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

function ModalShell({ children, onClose, compact = false }) {
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className={`modal-card ${compact ? 'modal-compact' : ''}`}
        role="dialog"
        aria-modal="true"
      >
        {children}
      </div>
    </div>
  );
}

function FormField({ label, hint, children }) {
  return (
    <label className="form-field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

import {
  ArrowDownRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Compass,
  FileQuestion,
  HeartHandshake,
  Inbox,
  KeyRound,
  LogIn,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { initials } from '../lib/presentation.js';
import { CircleAlertIcon } from './BoardCards.jsx';

export function Sidebar({
  view,
  session,
  openClaims,
  mobileOpen,
  onSelectView,
  onSignOut,
  onOpenAuth,
  onCloseMobile,
}) {
  return (
    <>
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <a className="brand" href="#top" onClick={(event) => event.preventDefault()}>
          <span className="brand-mark">
            <HeartHandshake size={22} strokeWidth={2.4} />
          </span>
          <span>
            foundry<span className="brand-period">.</span>
            <small>Campus community</small>
          </span>
        </a>
        <div className="campus-switcher">
          <div className="campus-avatar">N</div>
          <span>
            <strong>Northbridge</strong>
            <small>University campus</small>
          </span>
          <ChevronDown size={15} />
        </div>
        <div className="side-label">YOUR SPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          <button
            className={view === 'browse' ? 'active' : ''}
            onClick={() => onSelectView('browse')}
          >
            <Compass size={18} /> Browse board
          </button>
          <button className={view === 'mine' ? 'active' : ''} onClick={() => onSelectView('mine')}>
            <FileQuestion size={18} /> My posts
          </button>
          {session && (
            <button
              className={view === 'received' ? 'active' : ''}
              onClick={() => onSelectView('received')}
            >
              <Inbox size={18} /> Claim review{' '}
              {openClaims > 0 && <span className="nav-count">{openClaims}</span>}
            </button>
          )}
          {session && (
            <button
              className={view === 'sent' ? 'active' : ''}
              onClick={() => onSelectView('sent')}
            >
              <Clock3 size={18} /> My responses
            </button>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="safety-card">
            <ShieldCheck size={18} />
            <strong>Meet safely</strong>
            <p>Use a public campus spot when arranging a handoff.</p>
          </div>
          {session ? (
            <button className="account-row" onClick={onSignOut}>
              <span className="user-avatar">{initials(session.user.name)}</span>
              <span>
                <strong>{session.user.name}</strong>
                <small>Sign out</small>
              </span>
              <LogOut size={16} />
            </button>
          ) : (
            <button className="account-row" onClick={onOpenAuth}>
              <span className="user-avatar guest-avatar">
                <UserRound size={16} />
              </span>
              <span>
                <strong>Guest view</strong>
                <small>Sign in to post</small>
              </span>
              <LogIn size={16} />
            </button>
          )}
        </div>
      </aside>
      {mobileOpen && (
        <button className="mobile-scrim" aria-label="Close navigation" onClick={onCloseMobile} />
      )}
    </>
  );
}

export function Topbar({ view, session, onSignOut, onOpenAuth, onOpenMobile }) {
  const titles = {
    browse: 'Lost & found',
    mine: 'My posts',
    received: 'Claim review',
    sent: 'My responses',
  };
  return (
    <header className="topbar">
      <button
        className="mobile-menu icon-button"
        aria-label="Open navigation"
        onClick={onOpenMobile}
      >
        <Menu size={19} />
      </button>
      <div className="breadcrumbs">
        <span>Northbridge</span>
        <span className="crumb-slash">/</span>
        <strong>{titles[view]}</strong>
      </div>
      <div className="top-actions">
        <span className="campus-status">
          <i /> Campus board live
        </span>
        <button
          className="top-avatar"
          onClick={session ? onSignOut : onOpenAuth}
          aria-label={session ? 'Sign out' : 'Sign in'}
        >
          {session ? initials(session.user.name) : <UserRound size={17} />}
        </button>
      </div>
    </header>
  );
}

export function WelcomePanel({ items, onCreatePost }) {
  return (
    <>
      <section className="welcome-row">
        <div>
          <div className="eyebrow">
            <Sparkles size={14} /> A little help goes a long way
          </div>
          <h1>
            Good things find
            <br className="desktop-break" /> their way <em>back.</em>
          </h1>
          <p className="welcome-copy">
            Lost something around campus? Found something that matters to someone? Let’s reconnect
            it.
          </p>
          <div className="hero-actions">
            <button className="button-primary" onClick={onCreatePost}>
              <Plus size={17} /> Create a post
            </button>
            <button
              className="button-quiet"
              onClick={() =>
                document.querySelector('#board')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              Browse the board <ArrowDownRight size={16} />
            </button>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-one" />
          <div className="orbit orbit-two" />
          <div className="hero-sun" />
          <div className="hero-note">
            <span className="note-icon">
              <KeyRound size={19} />
            </span>
            <span>
              <strong>One small detail</strong>
              <small>can make a big difference.</small>
            </span>
            <CheckCircle2 className="note-check" size={17} />
          </div>
          <div className="hero-label">
            <span>
              <HeartHandshake size={15} />
            </span>
            <span>Community first</span>
          </div>
          <div className="hero-sticker">
            FOUND
            <br />
            WITH CARE
          </div>
        </div>
      </section>
      <section className="quick-stats" aria-label="Board overview">
        <div>
          <span className="stat-icon stat-mint">
            <Search size={17} />
          </span>
          <span>
            <strong>{items.length}</strong>
            <small>open posts</small>
          </span>
        </div>
        <div>
          <span className="stat-icon stat-peach">
            <HeartHandshake size={17} />
          </span>
          <span>
            <strong>{items.filter((item) => item.type === 'found').length}</strong>
            <small>items found</small>
          </span>
        </div>
        <div>
          <span className="stat-icon stat-blue">
            <CalendarDays size={17} />
          </span>
          <span>
            <strong>Today</strong>
            <small>new starts here</small>
          </span>
        </div>
        <div className="stats-note">
          <ShieldCheck size={17} />
          <span>Private responses keep the details that matter between you and the poster.</span>
        </div>
      </section>
    </>
  );
}

export function PageFooter() {
  return (
    <footer className="page-footer">
      <span>Made for the little things that bring us together.</span>
      <span>
        <ShieldCheck size={14} /> Keep personal details private
      </span>
    </footer>
  );
}

export function Toast({ notice, onDismiss }) {
  return (
    <div className={`toast ${notice.kind}`} role="status">
      <span>{notice.kind === 'success' ? <CheckCircle2 size={18} /> : <CircleAlertIcon />}</span>
      {notice.text}
      <button aria-label="Dismiss notification" onClick={onDismiss}>
        <X size={15} />
      </button>
    </div>
  );
}

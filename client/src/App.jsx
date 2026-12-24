import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Compass,
  CreditCard,
  Eye,
  FileQuestion,
  Filter,
  HeartHandshake,
  Inbox,
  KeyRound,
  Laptop,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  UserRound,
  WalletCards,
  X,
} from 'lucide-react';
import { api } from './api.js';

const categories = ['Electronics', 'Bags', 'Keys', 'Clothing', 'Cards', 'Books', 'Other'];
const emptyPost = {
  type: 'lost',
  title: '',
  category: 'Electronics',
  description: '',
  location: '',
  occurredAt: new Date().toISOString().slice(0, 10),
  verificationDetails: '',
};

function formatDate(value) {
  if (!value) return 'Date not added';
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(value));
}

function relativeDate(value) {
  if (!value) return 'Recently';
  const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86400000));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(value);
}

function initials(name = 'Campus member') {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

const categoryIcon = {
  Electronics: Laptop,
  Bags: BriefcaseBusiness,
  Keys: KeyRound,
  Clothing: WalletCards,
  Cards: CreditCard,
  Books: BookOpen,
  Other: Sparkles,
};

function App() {
  const [session, setSession] = useState(null);
  const [view, setView] = useState('browse');
  const [items, setItems] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [busyClaimId, setBusyClaimId] = useState(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [browsePage, setBrowsePage] = useState(1);
  const [pageInfo, setPageInfo] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    let active = true;
    localStorage.removeItem('foundry-session');
    api('/auth/me')
      .then(({ user }) => {
        if (active) setSession(user ? { user } : null);
      })
      .catch((error) => {
        if (active && error.status !== 401) setPageError(error.message);
      });
    return () => {
      active = false;
    };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const filters = new URLSearchParams();
      if (query.trim()) filters.set('q', query.trim());
      if (typeFilter !== 'all') filters.set('type', typeFilter);
      if (categoryFilter !== 'all') filters.set('category', categoryFilter);
      filters.set('page', String(browsePage));
      const publicResult = await api(`/items?${filters.toString()}`);
      setItems(publicResult.items);
      setPageInfo({
        page: publicResult.page,
        totalPages: publicResult.totalPages,
        total: publicResult.total,
      });
      if (session) {
        const [mineResult, receivedResult, sentResult] = await Promise.all([
          api('/items/mine'),
          api('/claims/received'),
          api('/claims/sent'),
        ]);
        setMyItems(mineResult.items);
        setReceived(receivedResult.claims);
        setSent(sentResult.claims);
      } else {
        setMyItems([]);
        setReceived([]);
        setSent([]);
      }
    } catch (error) {
      if (error.status === 401 && session) {
        setSession(null);
        setPageError('Your session expired. Please sign in again.');
      } else {
        setPageError(error.message);
      }
    } finally {
      setLoading(false);
    }
  }, [query, typeFilter, categoryFilter, browsePage, session]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 3800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const displayItems = useMemo(() => (view === 'mine' ? myItems : items), [view, myItems, items]);
  const openClaims = received.filter((claim) =>
    ['pending', 'meetup'].includes(claim.status),
  ).length;

  function signOut() {
    setSession(null);
    setView('browse');
    api('/auth/logout', { method: 'POST' }).catch(() => {});
    setNotice({ kind: 'success', text: 'You’re signed out.' });
  }

  function selectView(nextView) {
    setView(nextView);
    setMobileOpen(false);
  }

  function openNewPost() {
    if (!session) return setModal({ kind: 'auth' });
    setModal({ kind: 'post', item: null });
  }

  async function runAction(action, successMessage, { rethrow = false } = {}) {
    try {
      await action();
      setModal(null);
      setNotice({ kind: 'success', text: successMessage });
      await loadData();
    } catch (error) {
      if (error.status === 401) signOut();
      setNotice({ kind: 'error', text: error.message });
      if (rethrow) throw error;
      return null;
    }
  }

  function handleAuthSuccess(nextSession) {
    const value = { user: nextSession.user };
    setSession(value);
    setView('browse');
    setModal(null);
    setNotice({ kind: 'success', text: `Welcome, ${nextSession.user.name.split(' ')[0]}.` });
  }

  return (
    <div className="app-shell">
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
            onClick={() => selectView('browse')}
          >
            <Compass size={18} /> Browse board
          </button>
          <button className={view === 'mine' ? 'active' : ''} onClick={() => selectView('mine')}>
            <FileQuestion size={18} /> My posts
          </button>
          {session && (
            <button
              className={view === 'received' ? 'active' : ''}
              onClick={() => selectView('received')}
            >
              <Inbox size={18} /> Claim review{' '}
              {openClaims > 0 && <span className="nav-count">{openClaims}</span>}
            </button>
          )}
          {session && (
            <button className={view === 'sent' ? 'active' : ''} onClick={() => selectView('sent')}>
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
            <button className="account-row" onClick={signOut}>
              <span className="user-avatar">{initials(session.user.name)}</span>
              <span>
                <strong>{session.user.name}</strong>
                <small>Sign out</small>
              </span>
              <LogOut size={16} />
            </button>
          ) : (
            <button className="account-row" onClick={() => setModal({ kind: 'auth' })}>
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
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <main className="main-area" id="top">
        <header className="topbar">
          <button
            className="mobile-menu icon-button"
            aria-label="Open navigation"
            onClick={() => setMobileOpen(true)}
          >
            <Menu size={19} />
          </button>
          <div className="breadcrumbs">
            <span>Northbridge</span>
            <span className="crumb-slash">/</span>
            <strong>
              {view === 'browse'
                ? 'Lost & found'
                : view === 'mine'
                  ? 'My posts'
                  : view === 'received'
                    ? 'Claim review'
                    : 'My responses'}
            </strong>
          </div>
          <div className="top-actions">
            <span className="campus-status">
              <i /> Campus board live
            </span>
            <button
              className="top-avatar"
              onClick={() => (session ? signOut() : setModal({ kind: 'auth' }))}
              aria-label={session ? 'Sign out' : 'Sign in'}
            >
              {session ? initials(session.user.name) : <UserRound size={17} />}
            </button>
          </div>
        </header>

        <div className="content-wrap">
          {view === 'browse' && (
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
                    Lost something around campus? Found something that matters to someone? Let’s
                    reconnect it.
                  </p>
                  <div className="hero-actions">
                    <button className="button-primary" onClick={openNewPost}>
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
                  <span>
                    Private responses keep the details that matter between you and the poster.
                  </span>
                </div>
              </section>
            </>
          )}

          <section className="board-section" id="board">
            <div className="section-heading">
              <div>
                <div className="section-kicker">THE COMMUNITY BOARD</div>
                <h2>
                  {view === 'browse'
                    ? 'Recently posted'
                    : view === 'mine'
                      ? 'Your posts'
                      : view === 'received'
                        ? 'Responses to your posts'
                        : 'Responses you sent'}
                </h2>
                <p>
                  {view === 'browse'
                    ? 'A few things are looking for their people.'
                    : view === 'mine'
                      ? 'Manage what you’ve shared with campus.'
                      : view === 'received'
                        ? 'Review a response or ask to meet in person.'
                        : 'Follow the status of your responses.'}
                </p>
              </div>
              {(view === 'browse' || view === 'mine') && (
                <button className="button-outline create-small" onClick={openNewPost}>
                  <Plus size={16} /> New post
                </button>
              )}
            </div>

            {view === 'browse' && (
              <div className="filter-toolbar">
                <label className="search-box">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setBrowsePage(1);
                    }}
                    placeholder="Search items, places..."
                    aria-label="Search lost and found posts"
                  />
                  {query && (
                    <button
                      aria-label="Clear search"
                      onClick={() => {
                        setQuery('');
                        setBrowsePage(1);
                      }}
                    >
                      <X size={15} />
                    </button>
                  )}
                </label>
                <div className="filter-selects">
                  <label className="select-wrap">
                    <Filter size={15} />
                    <select
                      value={typeFilter}
                      onChange={(event) => {
                        setTypeFilter(event.target.value);
                        setBrowsePage(1);
                      }}
                      aria-label="Filter by lost or found"
                    >
                      <option value="all">All posts</option>
                      <option value="lost">Lost</option>
                      <option value="found">Found</option>
                    </select>
                    <ChevronDown size={14} />
                  </label>
                  <label className="select-wrap">
                    <select
                      value={categoryFilter}
                      onChange={(event) => {
                        setCategoryFilter(event.target.value);
                        setBrowsePage(1);
                      }}
                      aria-label="Filter by category"
                    >
                      <option value="all">All categories</option>
                      {categories.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </select>
                    <ChevronDown size={14} />
                  </label>
                </div>
              </div>
            )}

            {pageError && (
              <div className="error-banner">
                <CircleAlertIcon /> <span>{pageError}</span>
                <button onClick={loadData}>Try again</button>
              </div>
            )}
            {view === 'received' ? (
              <ClaimList
                claims={received}
                direction="received"
                busyClaimId={busyClaimId}
                onDecide={async (claim, status) => {
                  setBusyClaimId(claim._id);
                  try {
                    await runAction(
                      () =>
                        api(`/claims/${claim._id}`, {
                          method: 'PATCH',
                          body: { status },
                        }),
                      status === 'meetup'
                        ? 'In-person check requested.'
                        : status === 'approved'
                          ? 'Response approved. The post is marked returned.'
                          : 'Response declined.',
                    );
                  } finally {
                    setBusyClaimId(null);
                  }
                }}
              />
            ) : null}
            {view === 'sent' ? <ClaimList claims={sent} direction="sent" /> : null}
            {(view === 'browse' || view === 'mine') && (
              <>
                {loading ? (
                  <div className="card-grid">
                    {[1, 2, 3, 4, 5, 6].map((number) => (
                      <div className="item-skeleton" key={number}>
                        <span />
                        <span />
                        <span />
                        <span />
                      </div>
                    ))}
                  </div>
                ) : displayItems.length ? (
                  <div className="card-grid">
                    {displayItems.map((item) => (
                      <ItemCard
                        key={item._id || item.id}
                        item={item}
                        isOwner={view === 'mine'}
                        session={session}
                        onRespond={() =>
                          session ? setModal({ kind: 'claim', item }) : setModal({ kind: 'auth' })
                        }
                        onEdit={() => setModal({ kind: 'post', item })}
                        onClose={() =>
                          runAction(
                            () =>
                              api(`/items/${item._id || item.id}`, {
                                method: 'DELETE',
                              }),
                            'Post closed. It remains in your post history.',
                          )
                        }
                      />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    view={view}
                    onCreate={openNewPost}
                    onBrowse={() => {
                      setQuery('');
                      setTypeFilter('all');
                      setCategoryFilter('all');
                      setBrowsePage(1);
                      selectView('browse');
                    }}
                  />
                )}
                {view === 'browse' && pageInfo.totalPages > 1 && !loading && (
                  <nav className="pagination" aria-label="Browse results pages">
                    <span>
                      {pageInfo.total} posts · Page {pageInfo.page} of {pageInfo.totalPages}
                    </span>
                    <div>
                      <button
                        className="button-outline"
                        disabled={browsePage <= 1}
                        onClick={() => setBrowsePage((page) => Math.max(1, page - 1))}
                      >
                        Previous
                      </button>
                      <button
                        className="button-outline"
                        disabled={browsePage >= pageInfo.totalPages}
                        onClick={() =>
                          setBrowsePage((page) => Math.min(pageInfo.totalPages, page + 1))
                        }
                      >
                        Next
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </section>

          <footer className="page-footer">
            <span>Made for the little things that bring us together.</span>
            <span>
              <ShieldCheck size={14} /> Keep personal details private
            </span>
          </footer>
        </div>
      </main>

      {modal?.kind === 'auth' && (
        <AuthModal onClose={() => setModal(null)} onSuccess={handleAuthSuccess} />
      )}
      {modal?.kind === 'post' && (
        <PostModal
          item={modal.item}
          onClose={() => setModal(null)}
          onSubmit={(body) =>
            runAction(
              async () => {
                if (modal.item)
                  await api(`/items/${modal.item._id || modal.item.id}`, {
                    method: 'PATCH',
                    body,
                  });
                else await api('/items', { method: 'POST', body });
              },
              modal.item ? 'Post updated.' : 'Your post is on the board.',
              { rethrow: true },
            )
          }
        />
      )}
      {modal?.kind === 'claim' && (
        <ClaimModal
          item={modal.item}
          onClose={() => setModal(null)}
          onSubmit={(responseDetails) =>
            runAction(
              () =>
                api(`/items/${modal.item._id || modal.item.id}/claims`, {
                  method: 'POST',
                  body: { responseDetails },
                }),
              'Your private response was sent.',
              { rethrow: true },
            )
          }
        />
      )}
      {notice && (
        <div className={`toast ${notice.kind}`} role="status">
          <span>
            {notice.kind === 'success' ? <CheckCircle2 size={18} /> : <CircleAlertIcon />}
          </span>
          {notice.text}
          <button aria-label="Dismiss notification" onClick={() => setNotice(null)}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

function ItemCard({ item, isOwner, session, onRespond, onEdit, onClose }) {
  const Icon = categoryIcon[item.category] || Sparkles;
  const isLost = item.type === 'lost';
  return (
    <article className={`item-card ${isOwner ? 'own-card' : ''}`}>
      <div className="card-topline">
        <span className={`type-pill ${isLost ? 'lost-pill' : 'found-pill'}`}>
          <i /> {isLost ? 'LOST' : 'FOUND'}
        </span>
        <span className="posted-time">{relativeDate(item.createdAt)}</span>
      </div>
      <div className={`item-illustration ${item.category.toLowerCase()}`}>
        <span className="illustration-shape">
          <Icon size={27} strokeWidth={1.65} />
        </span>
        <span className="category-label">{item.category}</span>
        <span className="illustration-spark">✳</span>
      </div>
      <h3>{item.title}</h3>
      <p className="item-description">{item.description}</p>
      <div className="item-meta">
        <span>
          <MapPin size={14} /> {item.location}
        </span>
        <span>
          <CalendarDays size={14} /> {formatDate(item.occurredAt)}
        </span>
      </div>
      <div className="item-card-bottom">
        {isOwner ? (
          <>
            <span className={`owner-status ${item.status !== 'open' ? 'done' : ''}`}>
              <i />{' '}
              {item.status === 'returned'
                ? 'Returned'
                : item.status === 'closed'
                  ? 'Closed'
                  : 'Open'}
            </span>
            <div className="owner-controls">
              <button aria-label="Edit post" onClick={onEdit}>
                <Eye size={16} />
              </button>
              {item.status === 'open' && (
                <button aria-label="Close post" title="Close post" onClick={onClose}>
                  <CheckCircle2 size={16} />
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <span className="posted-by">
              <span className="mini-avatar">{initials(item.owner?.name)}</span>{' '}
              {item.owner?.name || 'Campus member'}
            </span>
            <button className="respond-button" onClick={onRespond}>
              {session ? 'Respond' : 'Sign in to respond'} <ArrowUpRight size={14} />
            </button>
          </>
        )}
      </div>
      {isOwner && item.verificationDetails && (
        <div className="private-note">
          <ShieldCheck size={14} />
          <span>Private verification detail saved</span>
        </div>
      )}
    </article>
  );
}

function ClaimList({ claims, direction, onDecide, busyClaimId }) {
  if (!claims.length) return <EmptyState view={direction === 'received' ? 'received' : 'sent'} />;
  return (
    <div className="claim-list">
      {claims.map((claim) => {
        const otherPerson =
          direction === 'received' ? claim.claimant?.name : claim.item?.owner?.name;
        const isBusy = busyClaimId === claim._id;
        return (
          <article className="claim-card" key={claim._id}>
            <div className="claim-card-head">
              <span
                className={`type-pill ${claim.item?.type === 'lost' ? 'lost-pill' : 'found-pill'}`}
              >
                <i /> {claim.item?.type || 'ITEM'}
              </span>
              <span className={`claim-status status-${claim.status}`}>
                {claim.status === 'meetup' ? 'In-person check' : claim.status}
              </span>
            </div>
            <div className="claim-title-row">
              <div>
                <div className="claim-item-name">
                  {claim.item?.title || 'Post no longer available'}
                </div>
                <div className="claim-meta">
                  <MapPin size={13} /> {claim.item?.location || 'Campus'} <span>·</span>{' '}
                  {formatDate(claim.createdAt)}
                </div>
              </div>
              <span className="claim-avatar">{initials(otherPerson || 'Campus member')}</span>
            </div>
            <div className="claim-response">
              <div className="response-label">
                {direction === 'received'
                  ? `RESPONSE FROM ${otherPerson || 'CAMPUS MEMBER'}`
                  : 'YOUR PRIVATE RESPONSE'}
              </div>
              <p>{claim.responseDetails}</p>
            </div>
            {direction === 'received' && claim.item?.verificationDetails && (
              <div className="claim-check">
                <ShieldCheck size={15} />
                <span>
                  <strong>Your private check:</strong> {claim.item.verificationDetails}
                </span>
              </div>
            )}
            {direction === 'sent' && claim.status === 'meetup' && (
              <div className="meetup-hint">
                <MapPin size={15} /> The poster would like to verify this in person. Arrange a
                public campus meeting.
              </div>
            )}
            {direction === 'received' && ['pending', 'meetup'].includes(claim.status) && (
              <div className="claim-actions">
                {claim.status === 'pending' && (
                  <button
                    className="button-soft"
                    disabled={isBusy}
                    onClick={() => onDecide(claim, 'meetup')}
                  >
                    <MapPin size={15} /> Ask to meet
                  </button>
                )}
                <button
                  className="button-danger-quiet"
                  disabled={isBusy}
                  onClick={() => onDecide(claim, 'declined')}
                >
                  Decline
                </button>
                <button
                  className="button-primary button-approve"
                  disabled={isBusy}
                  onClick={() => onDecide(claim, 'approved')}
                >
                  <Check size={15} /> {isBusy ? 'Saving…' : 'Approve & mark returned'}
                </button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}

function EmptyState({ view, onCreate, onBrowse }) {
  const text =
    view === 'mine'
      ? [
          'Nothing posted yet',
          'When you lose or find something, create a post and help it find its way back.',
        ]
      : view === 'received'
        ? ['No responses yet', 'When someone responds to one of your posts, you’ll review it here.']
        : view === 'sent'
          ? ['No responses sent', 'Find a post that matches your item and send a private response.']
          : ['No matches this time', 'Try a different search or clear one of the filters.'];
  return (
    <div className="empty-state">
      <span className="empty-icon">
        {view === 'mine' ? (
          <FileQuestion size={23} />
        ) : view === 'received' || view === 'sent' ? (
          <Inbox size={23} />
        ) : (
          <Search size={23} />
        )}
      </span>
      <h3>{text[0]}</h3>
      <p>{text[1]}</p>
      {view === 'mine' && onCreate && (
        <button className="button-primary" onClick={onCreate}>
          <Plus size={16} /> Create a post
        </button>
      )}
      {view !== 'mine' && view !== 'received' && view !== 'sent' && onBrowse && (
        <button className="button-outline" onClick={onBrowse}>
          Clear filters
        </button>
      )}
    </div>
  );
}

function AuthModal({ onClose, onSuccess }) {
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
        body: form,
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

function PostModal({ item, onClose, onSubmit }) {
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
        ...form,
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

function ClaimModal({ item, onClose, onSubmit }) {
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

function CircleAlertIcon() {
  return <span className="alert-glyph">!</span>;
}

export default App;

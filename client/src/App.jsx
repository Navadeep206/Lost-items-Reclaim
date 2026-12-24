import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { BoardSection } from './components/BoardSection.jsx';
import { AuthModal, ClaimModal, PostModal } from './components/Modals.jsx';
import { PageFooter, Sidebar, Toast, Topbar, WelcomePanel } from './components/AppChrome.jsx';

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
    api('/auth/me')
      .then(({ user }) => {
        if (active) setSession(user ? { user } : null);
      })
      .catch((error) => {
        if (active) setPageError(error.message);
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
      <Sidebar
        view={view}
        session={session}
        openClaims={openClaims}
        mobileOpen={mobileOpen}
        onSelectView={selectView}
        onSignOut={signOut}
        onOpenAuth={() => setModal({ kind: 'auth' })}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <main className="main-area" id="top">
        <Topbar
          view={view}
          session={session}
          onSignOut={signOut}
          onOpenAuth={() => setModal({ kind: 'auth' })}
          onOpenMobile={() => setMobileOpen(true)}
        />
        <div className="content-wrap">
          {view === 'browse' && <WelcomePanel items={items} onCreatePost={openNewPost} />}

          <BoardSection
            view={view}
            openNewPost={openNewPost}
            query={query}
            setQuery={setQuery}
            browsePage={browsePage}
            setBrowsePage={setBrowsePage}
            typeFilter={typeFilter}
            setTypeFilter={setTypeFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            pageError={pageError}
            loadData={loadData}
            received={received}
            busyClaimId={busyClaimId}
            setBusyClaimId={setBusyClaimId}
            runAction={runAction}
            sent={sent}
            loading={loading}
            displayItems={displayItems}
            session={session}
            setModal={setModal}
            api={api}
            selectView={selectView}
            pageInfo={pageInfo}
          />
          <PageFooter />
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
      {notice && <Toast notice={notice} onDismiss={() => setNotice(null)} />}
    </div>
  );
}

export default App;

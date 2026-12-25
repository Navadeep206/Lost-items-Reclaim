import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { BoardSection } from './components/BoardSection.jsx';
import { AuthModal, ClaimModal, PostModal } from './components/Modals.jsx';
import { PageFooter, Sidebar, Toast, Topbar, WelcomePanel } from './components/AppChrome.jsx';
import { useBoard } from './hooks/useBoard.js';

function App() {
  const [session, setSession] = useState(null);
  const [view, setView] = useState('browse');
  const [notice, setNotice] = useState(null);
  const [modal, setModal] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const sessionRevision = useRef(0);

  useEffect(() => {
    let active = true;
    const revisionAtRequest = sessionRevision.current;
    api('/auth/me')
      .then(({ user }) => {
        if (active && revisionAtRequest === sessionRevision.current) {
          setSession(user ? { user } : null);
        }
      })
      .catch((error) => {
        if (active && revisionAtRequest === sessionRevision.current) {
          setNotice({ kind: 'error', text: error.message });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSessionExpired = useCallback(() => {
    setSession(null);
    setView('browse');
  }, []);
  const board = useBoard({ session, onSessionExpired: handleSessionExpired, onNotice: setNotice });
  const { state, actions } = board;

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 3800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const openClaims = state.received.filter((claim) =>
    ['pending', 'meetup'].includes(claim.status),
  ).length;

  function signOut() {
    sessionRevision.current += 1;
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

  function handleAuthSuccess(nextSession) {
    sessionRevision.current += 1;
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
          {view === 'browse' && <WelcomePanel items={state.items} onCreatePost={openNewPost} />}

          <BoardSection
            view={view}
            board={board}
            ui={{
              session,
              openNewPost,
              onRespond: (item) =>
                session ? setModal({ kind: 'claim', item }) : setModal({ kind: 'auth' }),
              onEdit: (item) => setModal({ kind: 'post', item }),
              onBrowse: () => selectView('browse'),
            }}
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
          onSubmit={async (body) => {
            await actions.saveItem(modal.item, body);
            setModal(null);
          }}
        />
      )}
      {modal?.kind === 'claim' && (
        <ClaimModal
          item={modal.item}
          onClose={() => setModal(null)}
          onSubmit={async (responseDetails) => {
            await actions.sendClaim(modal.item, responseDetails);
            setModal(null);
          }}
        />
      )}
      {notice && <Toast notice={notice} onDismiss={() => setNotice(null)} />}
    </div>
  );
}

export default App;

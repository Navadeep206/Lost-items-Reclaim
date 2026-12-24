import { ChevronDown, Filter, Plus, Search, X } from 'lucide-react';
import { api } from '../api.js';
import { categories } from '../lib/presentation.js';
import { ClaimList, CircleAlertIcon, EmptyState, ItemCard } from './BoardCards.jsx';

export function BoardSection({
  view,
  openNewPost,
  query,
  setQuery,
  browsePage,
  setBrowsePage,
  typeFilter,
  setTypeFilter,
  categoryFilter,
  setCategoryFilter,
  pageError,
  loadData,
  received,
  busyClaimId,
  setBusyClaimId,
  runAction,
  sent,
  loading,
  displayItems,
  session,
  setModal,
  selectView,
  pageInfo,
}) {
  return (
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
                  onClick={() => setBrowsePage((page) => Math.min(pageInfo.totalPages, page + 1))}
                >
                  Next
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </section>
  );
}

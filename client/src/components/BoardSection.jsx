import { ChevronDown, Filter, Plus, Search, X } from 'lucide-react';
import { categories } from '../lib/presentation.js';
import { ClaimList, CircleAlertIcon, EmptyState, ItemCard } from './BoardCards.jsx';

export function BoardSection({ view, board, ui }) {
  const { state, actions } = board;
  const { filters } = state;
  const displayItems = view === 'mine' ? state.myItems : state.items;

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
          <button className="button-outline create-small" onClick={ui.openNewPost}>
            <Plus size={16} /> New post
          </button>
        )}
      </div>

      {view === 'browse' && (
        <div className="filter-toolbar">
          <label className="search-box">
            <Search size={17} />
            <input
              value={filters.query}
              onChange={(event) => actions.setQuery(event.target.value)}
              placeholder="Search items, places..."
              aria-label="Search lost and found posts"
            />
            {filters.query && (
              <button aria-label="Clear search" onClick={() => actions.setQuery('')}>
                <X size={15} />
              </button>
            )}
          </label>
          <div className="filter-selects">
            <label className="select-wrap">
              <Filter size={15} />
              <select
                value={filters.type}
                onChange={(event) => actions.setTypeFilter(event.target.value)}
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
                value={filters.category}
                onChange={(event) => actions.setCategoryFilter(event.target.value)}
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

      {state.error && (
        <div className="error-banner">
          <CircleAlertIcon /> <span>{state.error}</span>
          <button onClick={actions.reload}>Try again</button>
        </div>
      )}
      {view === 'received' && (
        <ClaimList
          claims={state.received}
          direction="received"
          busyClaimId={state.busyClaimId}
          onDecide={actions.decideClaim}
        />
      )}
      {view === 'sent' && <ClaimList claims={state.sent} direction="sent" />}
      {(view === 'browse' || view === 'mine') && (
        <>
          {state.loading ? (
            <div className="card-grid">
              {[0, 1, 2, 3, 4, 5].map((number) => (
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
                  session={ui.session}
                  onRespond={() => ui.onRespond(item)}
                  onEdit={() => ui.onEdit(item)}
                  onClose={() => actions.closeItem(item)}
                />
              ))}
            </div>
          ) : (
            <EmptyState
              view={view}
              onCreate={ui.openNewPost}
              onBrowse={() => {
                actions.resetFilters();
                ui.onBrowse();
              }}
            />
          )}
          {view === 'browse' && filters.pageInfo.totalPages > 1 && !state.loading && (
            <nav className="pagination" aria-label="Browse results pages">
              <span>
                {filters.pageInfo.total} posts · Page {filters.pageInfo.page} of{' '}
                {filters.pageInfo.totalPages}
              </span>
              <div>
                <button
                  className="button-outline"
                  disabled={filters.page <= 1}
                  onClick={() => actions.setPage((current) => Math.max(1, current - 1))}
                >
                  Previous
                </button>
                <button
                  className="button-outline"
                  disabled={filters.page >= filters.pageInfo.totalPages}
                  onClick={() =>
                    actions.setPage((current) => Math.min(filters.pageInfo.totalPages, current + 1))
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
  );
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';

const initialPageInfo = { page: 1, totalPages: 1, total: 0 };

export function useBoard({ session, onSessionExpired, onNotice }) {
  const [items, setItems] = useState([]);
  const [myItems, setMyItems] = useState([]);
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [busyClaimId, setBusyClaimId] = useState(null);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageInfo, setPageInfo] = useState(initialPageInfo);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError('');
    try {
      const filters = new URLSearchParams();
      if (query.trim()) filters.set('q', query.trim());
      if (typeFilter !== 'all') filters.set('type', typeFilter);
      if (categoryFilter !== 'all') filters.set('category', categoryFilter);
      filters.set('page', String(page));
      const publicResult = await api(`/items?${filters.toString()}`);
      const privateResults = session
        ? await Promise.all([api('/items/mine'), api('/claims/received'), api('/claims/sent')])
        : null;
      if (currentRequest !== requestId.current) return;

      setItems(publicResult.items);
      setPageInfo({
        page: publicResult.page,
        totalPages: publicResult.totalPages,
        total: publicResult.total,
      });
      setMyItems(privateResults?.[0].items ?? []);
      setReceived(privateResults?.[1].claims ?? []);
      setSent(privateResults?.[2].claims ?? []);
    } catch (requestError) {
      if (currentRequest !== requestId.current) return;
      if (requestError.status === 401 && session) {
        onSessionExpired();
        setError('Your session expired. Please sign in again.');
      } else {
        setError(requestError.message);
      }
    } finally {
      if (currentRequest === requestId.current) setLoading(false);
    }
  }, [categoryFilter, onSessionExpired, page, query, session, typeFilter]);

  useEffect(() => {
    load();
    return () => {
      requestId.current += 1;
    };
  }, [load]);

  const runAction = useCallback(
    async (action, successMessage, { rethrow = false } = {}) => {
      try {
        await action();
        onNotice({ kind: 'success', text: successMessage });
        await load();
      } catch (actionError) {
        if (actionError.status === 401) onSessionExpired();
        onNotice({ kind: 'error', text: actionError.message });
        if (rethrow) throw actionError;
        return null;
      }
    },
    [load, onNotice, onSessionExpired],
  );

  const saveItem = useCallback(
    (item, body) =>
      runAction(
        () =>
          api(item ? `/items/${item._id || item.id}` : '/items', {
            method: item ? 'PATCH' : 'POST',
            body,
          }),
        item ? 'Post updated.' : 'Your post is on the board.',
        { rethrow: true },
      ),
    [runAction],
  );

  const sendClaim = useCallback(
    (item, responseDetails) =>
      runAction(
        () =>
          api(`/items/${item._id || item.id}/claims`, {
            method: 'POST',
            body: { responseDetails },
          }),
        'Your private response was sent.',
        { rethrow: true },
      ),
    [runAction],
  );

  const closeItem = useCallback(
    (item) =>
      runAction(
        () => api(`/items/${item._id || item.id}`, { method: 'DELETE' }),
        'Post closed. It remains in your post history.',
      ),
    [runAction],
  );

  const decideClaim = useCallback(
    async (claim, status) => {
      setBusyClaimId(claim._id);
      const message =
        status === 'meetup'
          ? 'In-person check requested.'
          : status === 'approved'
            ? 'Response approved. The post is marked returned.'
            : 'Response declined.';
      try {
        await runAction(
          () => api(`/claims/${claim._id}`, { method: 'PATCH', body: { status } }),
          message,
        );
      } finally {
        setBusyClaimId(null);
      }
    },
    [runAction],
  );

  const setFilter = useCallback((setter, value) => {
    setter(value);
    setPage(1);
  }, []);
  const resetFilters = useCallback(() => {
    setQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setPage(1);
  }, []);

  const state = useMemo(
    () => ({
      items,
      myItems,
      received,
      sent,
      busyClaimId,
      filters: { query, type: typeFilter, category: categoryFilter, page, pageInfo },
      loading,
      error,
    }),
    [
      busyClaimId,
      categoryFilter,
      error,
      items,
      loading,
      myItems,
      page,
      pageInfo,
      query,
      received,
      sent,
      typeFilter,
    ],
  );
  const actions = useMemo(
    () => ({
      reload: load,
      saveItem,
      sendClaim,
      closeItem,
      decideClaim,
      setQuery: (value) => setFilter(setQuery, value),
      setTypeFilter: (value) => setFilter(setTypeFilter, value),
      setCategoryFilter: (value) => setFilter(setCategoryFilter, value),
      setPage,
      resetFilters,
    }),
    [closeItem, decideClaim, load, resetFilters, saveItem, sendClaim, setFilter],
  );

  return { state, actions };
}

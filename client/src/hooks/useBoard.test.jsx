import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import { useBoard } from './useBoard.js';

vi.mock('../api.js', () => ({ api: vi.fn() }));

const publicResult = {
  items: [{ _id: 'item-1', title: 'Blue bottle' }],
  page: 1,
  totalPages: 2,
  total: 12,
};
const session = { user: { id: 'user-1' } };

describe('useBoard', () => {
  const onNotice = vi.fn();
  const onSessionExpired = vi.fn();

  beforeEach(() => {
    api.mockImplementation(async (path) => {
      if (path.startsWith('/items?')) return publicResult;
      if (path === '/items/mine') return { items: [{ _id: 'mine-1' }] };
      if (path === '/claims/received') return { claims: [{ _id: 'received-1' }] };
      if (path === '/claims/sent') return { claims: [{ _id: 'sent-1' }] };
      return {};
    });
  });

  it('loads public and signed-in board data and applies filters from the hook', async () => {
    const { result } = renderHook(() => useBoard({ session, onNotice, onSessionExpired }));

    await waitFor(() => expect(result.current.state.loading).toBe(false));
    expect(result.current.state.items).toEqual(publicResult.items);
    expect(result.current.state.myItems).toHaveLength(1);
    expect(result.current.state.received).toHaveLength(1);
    expect(result.current.state.sent).toHaveLength(1);
    expect(result.current.state.filters.pageInfo.total).toBe(12);

    act(() => {
      result.current.actions.setQuery('  bottle  ');
      result.current.actions.setTypeFilter('found');
      result.current.actions.setCategoryFilter('Electronics');
    });
    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/items?q=bottle&type=found&category=Electronics&page=1'),
    );
    expect(result.current.state.filters.page).toBe(1);
  });

  it('routes claim decisions through the hook and refreshes board data', async () => {
    const { result } = renderHook(() => useBoard({ session, onNotice, onSessionExpired }));
    await waitFor(() => expect(result.current.state.loading).toBe(false));

    await act(async () => {
      await result.current.actions.decideClaim({ _id: 'claim-1' }, 'approved');
    });

    expect(api).toHaveBeenCalledWith('/claims/claim-1', {
      method: 'PATCH',
      body: { status: 'approved' },
    });
    expect(onNotice).toHaveBeenCalledWith({
      kind: 'success',
      text: 'Response approved. The post is marked returned.',
    });
    expect(result.current.state.busyClaimId).toBeNull();
  });
});

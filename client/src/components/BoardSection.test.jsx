import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BoardSection } from './BoardSection.jsx';

const item = {
  _id: 'item-1',
  title: 'Blue water bottle',
  type: 'found',
  category: 'Accessories',
  description: 'Found near the library entrance.',
  location: 'Library',
  occurredAt: '2026-12-20T12:00:00.000Z',
  createdAt: '2026-12-20T12:00:00.000Z',
  status: 'open',
  owner: { name: 'Asha Rao' },
};

function makeBoard(overrides = {}) {
  const actions = {
    reload: vi.fn(),
    saveItem: vi.fn(),
    sendClaim: vi.fn(),
    closeItem: vi.fn(),
    decideClaim: vi.fn(),
    setQuery: vi.fn(),
    setTypeFilter: vi.fn(),
    setCategoryFilter: vi.fn(),
    setPage: vi.fn(),
    resetFilters: vi.fn(),
  };
  const board = {
    state: {
      items: [item],
      myItems: [item],
      received: [],
      sent: [],
      busyClaimId: null,
      filters: {
        query: '',
        type: 'all',
        category: 'all',
        page: 1,
        pageInfo: { page: 1, totalPages: 1, total: 1 },
      },
      loading: false,
      error: '',
    },
    actions,
  };
  return { board: { ...board, ...overrides }, actions };
}

const ui = {
  session: { user: { name: 'Navadeep' } },
  openNewPost: vi.fn(),
  onRespond: vi.fn(),
  onEdit: vi.fn(),
  onBrowse: vi.fn(),
};

describe('BoardSection', () => {
  it('renders browse controls and delegates search and response actions', () => {
    const { board, actions } = makeBoard();
    render(<BoardSection view="browse" board={board} ui={ui} />);

    expect(screen.getByRole('heading', { name: 'Recently posted' })).toBeTruthy();
    expect(screen.getByText('Blue water bottle')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search lost and found posts' }), {
      target: { value: 'bottle' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Respond/ }));

    expect(actions.setQuery).toHaveBeenCalledWith('bottle');
    expect(ui.onRespond).toHaveBeenCalledWith(item);
  });

  it('delegates owner post actions and claim decisions without calling the API itself', () => {
    const { board, actions } = makeBoard();
    render(<BoardSection view="mine" board={board} ui={ui} />);
    fireEvent.click(screen.getByRole('button', { name: 'Close post' }));
    expect(actions.closeItem).toHaveBeenCalledWith(item);

    const claim = {
      _id: 'claim-1',
      status: 'pending',
      responseDetails: 'It has a small white sticker.',
      createdAt: '2026-12-20T12:00:00.000Z',
      claimant: { name: 'Sam Lee' },
      item: { title: 'Blue water bottle', type: 'found', location: 'Library' },
    };
    const claimBoard = makeBoard({
      state: { ...board.state, received: [claim] },
    }).board;
    render(<BoardSection view="received" board={claimBoard} ui={ui} />);
    fireEvent.click(screen.getByRole('button', { name: /Approve & mark returned/ }));
    expect(claimBoard.actions.decideClaim).toHaveBeenCalledWith(claim, 'approved');
  });
});

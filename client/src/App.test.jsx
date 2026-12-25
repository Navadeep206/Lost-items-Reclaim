import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from './api.js';
import App from './App.jsx';

vi.mock('./api.js', () => ({ api: vi.fn() }));

vi.mock('./hooks/useBoard.js', () => ({
  useBoard: () => ({
    state: { items: [], received: [] },
    actions: {},
  }),
}));

vi.mock('./components/BoardSection.jsx', () => ({ BoardSection: () => null }));

vi.mock('./components/AppChrome.jsx', () => ({
  Sidebar: ({ session, onOpenAuth, onSignOut }) => (
    <div>
      <span>{session?.user.name || 'signed out'}</span>
      <button onClick={onOpenAuth}>Open auth</button>
      <button onClick={onSignOut}>Sign out</button>
    </div>
  ),
  PageFooter: () => null,
  Toast: () => null,
  Topbar: () => null,
  WelcomePanel: () => null,
}));

vi.mock('./components/Modals.jsx', () => ({
  AuthModal: ({ onSuccess }) => (
    <button onClick={() => onSuccess({ user: { name: 'Casey Demo' } })}>Complete sign in</button>
  ),
  ClaimModal: () => null,
  PostModal: () => null,
}));

describe('App session initialization', () => {
  beforeEach(() => api.mockReset());

  it('does not let a late startup session response overwrite a completed sign-in', async () => {
    let finishInitialSession;
    api.mockReturnValueOnce(
      new Promise((resolve) => {
        finishInitialSession = resolve;
      }),
    );
    api.mockResolvedValue(null);

    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Open auth' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete sign in' }));
    expect(screen.getByText('Casey Demo')).toBeTruthy();

    finishInitialSession({ user: null });
    await waitFor(() => expect(screen.getByText('Casey Demo')).toBeTruthy());
  });
});

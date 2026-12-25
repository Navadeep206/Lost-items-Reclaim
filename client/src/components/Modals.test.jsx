import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../api.js';
import { AuthModal, PostModal } from './Modals.jsx';

vi.mock('../api.js', () => ({ api: vi.fn() }));

describe('modal request payloads', () => {
  beforeEach(() => {
    api.mockResolvedValue({ user: { name: 'Casey Demo' } });
  });

  it('sends only the strict login fields', async () => {
    render(<AuthModal onClose={vi.fn()} onSuccess={vi.fn()} />);
    fireEvent.change(screen.getByLabelText('Campus email'), {
      target: { value: 'casey@example.test' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'campus-password-123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() =>
      expect(api).toHaveBeenCalledWith('/auth/login', {
        method: 'POST',
        body: { email: 'casey@example.test', password: 'campus-password-123' },
      }),
    );
  });

  it('omits post display and ownership fields from an edit request', async () => {
    const item = {
      _id: 'item-1',
      type: 'found',
      title: 'Blue bottle',
      category: 'Other',
      description: 'Found near the library entrance.',
      location: 'Library',
      occurredAt: '2026-12-24T12:00:00.000Z',
      verificationDetails: 'Silver star sticker',
      status: 'open',
      owner: { name: 'Casey Demo' },
      createdAt: '2026-12-24T12:00:00.000Z',
    };
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<PostModal item={item} onClose={vi.fn()} onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText('Short title'), {
      target: { value: 'Blue bottle updated' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledOnce());
    const [body] = onSubmit.mock.calls[0];
    expect(body).toMatchObject({
      type: 'found',
      title: 'Blue bottle updated',
      category: 'Other',
      location: 'Library',
      verificationDetails: 'Silver star sticker',
    });
    expect(body).not.toHaveProperty('_id');
    expect(body).not.toHaveProperty('owner');
    expect(body).not.toHaveProperty('status');
    expect(body).not.toHaveProperty('createdAt');
  });
});

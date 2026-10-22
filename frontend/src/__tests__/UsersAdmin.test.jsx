import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Users from '../pages/Users';
import { renderWithProviders } from '../test/test-utils';

const mocks = vi.hoisted(() => ({
  api: { get: vi.fn(), patch: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

vi.mock('../api/client', () => ({
  default: mocks.api,
  setUnauthorizedHandler: mocks.setUnauthorizedHandler,
}));

describe('Usuarios admin', () => {
  it('lista usuarios y permite cambiar estado de un usuario no actual', async () => {
    const user = userEvent.setup();
    localStorage.setItem('user', JSON.stringify({ id: 'admin-1', name: 'Admin', email: 'admin@test.com', role: 'admin' }));
    mocks.api.get.mockImplementation((url) => {
      if (url === '/auth/users') return Promise.resolve({ data: [
        { id: 'admin-1', name: 'Admin', email: 'admin@test.com', role: 'admin', active: 1, created_at: '2026-01-01' },
        { id: 'user-1', name: 'Cliente Uno', email: 'cliente@test.com', role: 'customer', active: 1, created_at: '2026-01-02' },
      ] });
      return Promise.reject(new Error(`GET no mockeado: ${url}`));
    });
    mocks.api.patch.mockResolvedValueOnce({ data: { success: true, active: false } });

    renderWithProviders(<Users />);

    // Rendered twice: mobile card + desktop table.
    expect((await screen.findAllByText('Cliente Uno')).length).toBeGreaterThan(0);
    await user.click(screen.getAllByRole('button', { name: /desactivar/i }).at(-1));
    const dialog = await screen.findByRole('alertdialog');
    await user.click(within(dialog).getByRole('button', { name: /^desactivar$/i }));

    await waitFor(() => expect(mocks.api.patch).toHaveBeenCalledWith('/auth/users/user-1/toggle'));
  });
});

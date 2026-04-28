import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from '../context/AuthContext';

const mocks = vi.hoisted(() => ({
  api: { post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

vi.mock('../api/client', () => ({
  default: mocks.api,
  setUnauthorizedHandler: mocks.setUnauthorizedHandler,
}));

function AuthHarness() {
  const auth = useAuth();
  return (
    <div>
      <p data-testid="user">{auth.user?.email || 'sin usuario'}</p>
      <p data-testid="role">{auth.isAdmin ? 'admin' : 'no-admin'}</p>
      <p data-testid="message">{auth.sessionMessage}</p>
      <button type="button" onClick={() => auth.login(' USER@MAIL.COM ', 'secret')}>login</button>
      <button type="button" onClick={auth.logout}>logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  it('normaliza credenciales, guarda sesión y permite logout', async () => {
    const user = userEvent.setup();
    mocks.api.post.mockResolvedValueOnce({
      data: {
        token: 'token-123',
        user: { id: 'u1', name: 'Admin', email: 'user@mail.com', role: 'admin' },
      },
    });

    render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    await act(async () => {
      await user.click(screen.getByRole('button', { name: /login/i }));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mocks.api.post).toHaveBeenCalledWith('/auth/login', {
      email: 'user@mail.com',
      password: 'secret',
    });
    expect(await screen.findByTestId('user')).toHaveTextContent('user@mail.com');
    expect(screen.getByTestId('role')).toHaveTextContent('admin');
    expect(localStorage.getItem('token')).toBe('token-123');

    await act(async () => {
      await user.click(screen.getByRole('button', { name: /logout/i }));
    });
    expect(screen.getByTestId('user')).toHaveTextContent('sin usuario');
    expect(localStorage.getItem('token')).toBeNull();
  });

  it('limpia sesión cuando el interceptor informa 401', async () => {
    localStorage.setItem('token', 'old-token');
    localStorage.setItem('user', JSON.stringify({ id: 'u1', email: 'admin@mail.com', role: 'admin' }));

    render(
      <AuthProvider>
        <AuthHarness />
      </AuthProvider>
    );

    await waitFor(() => expect(mocks.setUnauthorizedHandler).toHaveBeenCalled());
    const handlerFactory = mocks.setUnauthorizedHandler.mock.calls.at(-1)[0];
    act(() => handlerFactory());

    expect(screen.getByTestId('user')).toHaveTextContent('sin usuario');
    expect(screen.getByTestId('message')).toHaveTextContent('Tu sesión expiró');
  });
});

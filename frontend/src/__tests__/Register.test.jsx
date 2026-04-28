import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Register from '../store/Register';
import { renderWithProviders } from '../test/test-utils';

const mocks = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

vi.mock('../api/client', () => ({
  default: mocks.api,
  setUnauthorizedHandler: mocks.setUnauthorizedHandler,
}));

describe('Registro cliente', () => {
  it('valida contraseña fuerte antes de enviar', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Register />);

    await user.type(screen.getByPlaceholderText(/tu nombre/i), 'Cliente Test');
    await user.type(screen.getByPlaceholderText(/tu@email/i), 'cliente@test.com');
    await user.type(screen.getByPlaceholderText(/mínimo 8/i), '12345678');
    await user.type(screen.getByPlaceholderText(/repetí/i), '12345678');
    await user.click(screen.getByRole('button', { name: /crear cuenta/i }));

    expect(await screen.findByText(/letra y un número/i)).toBeInTheDocument();
    expect(mocks.api.post).not.toHaveBeenCalled();
  });
});

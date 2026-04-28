import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Catalog from '../store/Catalog';
import StoreLayout from '../store/Layout';
import { renderWithProviders, productFixture } from '../test/test-utils';

const mocks = vi.hoisted(() => ({
  api: { get: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

vi.mock('../api/client', () => ({
  default: mocks.api,
  setUnauthorizedHandler: mocks.setUnauthorizedHandler,
}));

describe('Catalog + carrito', () => {
  it('carga catálogo, permite agregar producto y abrir carrito', async () => {
    const user = userEvent.setup();
    mocks.api.get.mockImplementation((url) => {
      if (url === '/products/categories') return Promise.resolve({ data: [{ id: 'c1', name: 'Bebidas' }] });
      if (url === '/products') return Promise.resolve({ data: { products: [productFixture] } });
      return Promise.reject(new Error(`GET no mockeado: ${url}`));
    });

    renderWithProviders(
      <StoreLayout>
        <Catalog />
      </StoreLayout>
    );

    expect((await screen.findAllByText('Coca Cola 500ml')).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /agregar/i }));

    expect(screen.getByText(/1 productos en carrito/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /abrir carrito/i }));

    expect(screen.getByRole('dialog', { name: /carrito/i })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText('Coca Cola 500ml').length).toBeGreaterThan(0));
  });
});

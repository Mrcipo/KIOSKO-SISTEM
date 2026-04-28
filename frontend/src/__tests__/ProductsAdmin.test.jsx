import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Products from '../pages/Products';
import { renderWithProviders, productFixture } from '../test/test-utils';

const mocks = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

vi.mock('../api/client', () => ({
  default: mocks.api,
}));

describe('Productos admin', () => {
  it('lista productos y permite crear uno desde el modal', async () => {
    const user = userEvent.setup();
    mocks.api.get.mockImplementation((url) => {
      if (url === '/products/categories') return Promise.resolve({ data: [{ id: 'c1', name: 'Bebidas' }] });
      if (url === '/products') return Promise.resolve({ data: { products: [productFixture] } });
      return Promise.reject(new Error(`GET no mockeado: ${url}`));
    });
    mocks.api.post.mockResolvedValueOnce({ data: { id: 'p2' } });

    renderWithProviders(<Products />, { auth: false });

    expect((await screen.findAllByText('Coca Cola 500ml')).length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: /nuevo producto/i }));

    const dialog = screen.getByRole('dialog', { name: /nuevo producto/i });
    await user.type(within(dialog).getByLabelText(/^nombre/i), 'Agua mineral');
    await user.type(within(dialog).getByLabelText(/precio/i), '900');
    await user.selectOptions(within(dialog).getByLabelText(/categoría/i), 'c1');
    await user.type(within(dialog).getByLabelText(/^stock$/i), '12');
    await user.clear(within(dialog).getByLabelText(/stock mínimo/i));
    await user.type(within(dialog).getByLabelText(/stock mínimo/i), '3');
    await act(async () => {
      await user.click(within(dialog).getByRole('button', { name: /guardar producto/i }));
      await Promise.resolve();
      await Promise.resolve();
    });

    await waitFor(() => expect(mocks.api.post).toHaveBeenCalledWith('/products', expect.objectContaining({
      name: 'Agua mineral',
      price: 900,
      stock: 12,
      min_stock: 3,
      category_id: 'c1',
    })));
  });
});

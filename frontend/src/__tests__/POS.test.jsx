import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import POS from '../pages/POS';
import { renderWithProviders, productFixture } from '../test/test-utils';

const mocks = vi.hoisted(() => ({
  api: { get: vi.fn(), post: vi.fn() },
}));

vi.mock('../api/client', () => ({
  default: mocks.api,
}));

describe('POS', () => {
  it('agrega producto, abre resumen y confirma venta', async () => {
    const user = userEvent.setup();
    mocks.api.get.mockImplementation((url) => {
      if (url === '/products/categories') return Promise.resolve({ data: [{ id: 'c1', name: 'Bebidas' }] });
      if (url === '/products') return Promise.resolve({ data: { products: [productFixture] } });
      return Promise.reject(new Error(`GET no mockeado: ${url}`));
    });
    mocks.api.post.mockResolvedValueOnce({
      data: {
        id: 'order-1',
        total: productFixture.price,
        payment_method: 'cash',
        items: [{ id: 'i1', product_name: productFixture.name, quantity: 1, subtotal: productFixture.price }],
      },
    });

    renderWithProviders(<POS />, { auth: false, cart: false });

    await user.click(await screen.findByRole('button', { name: /agregar coca cola 500ml/i }));
    expect(screen.getByText(/1 unidades/i)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/descuento manual/i), '100');

    await user.click(screen.getByRole('button', { name: /cobrar venta/i }));
    expect(screen.getByRole('dialog', { name: /confirmación de cobro/i })).toBeInTheDocument();

    await act(async () => {
      await user.click(screen.getByRole('button', { name: /confirmar venta/i }));
      await Promise.resolve();
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(() => expect(mocks.api.post).toHaveBeenCalledWith('/orders', expect.objectContaining({
      items: [{ product_id: 'p1', quantity: 1 }],
      customer_name: 'Cliente',
      payment_method: 'cash',
      discount_amount: 100,
    })));
    expect(await screen.findByText(/venta realizada/i)).toBeInTheDocument();
  });
});

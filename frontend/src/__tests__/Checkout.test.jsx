import { useEffect } from 'react';
import { Route, Routes } from 'react-router-dom';
import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import Checkout from '../store/Checkout';
import { useCart } from '../context/CartContext';
import { renderWithProviders, productFixture } from '../test/test-utils';

const mocks = vi.hoisted(() => ({
  api: { post: vi.fn() },
  setUnauthorizedHandler: vi.fn(),
}));

vi.mock('../api/client', () => ({
  default: mocks.api,
  setUnauthorizedHandler: mocks.setUnauthorizedHandler,
}));

function SeededCheckout() {
  const cart = useCart();
  useEffect(() => {
    cart.add(productFixture);
  }, []);
  return <Checkout />;
}

describe('Checkout', () => {
  it('confirma pedido con items del carrito y navega a mis pedidos', async () => {
    const user = userEvent.setup();
    localStorage.setItem('user', JSON.stringify({ id: 'u1', name: 'Cliente Test', email: 'cliente@mail.com', role: 'customer' }));
    mocks.api.post.mockResolvedValueOnce({ data: { id: 'o1' } });

    renderWithProviders(
      <Routes>
        <Route path="/checkout" element={<SeededCheckout />} />
        <Route path="/mis-pedidos" element={<p>Mis pedidos cargado</p>} />
      </Routes>,
      { route: '/checkout' }
    );

    expect(await screen.findByText('Coca Cola 500ml')).toBeInTheDocument();
    await act(async () => {
      await user.click(screen.getByRole('button', { name: /confirmar pedido/i }));
      await Promise.resolve();
      await Promise.resolve();
    });

    await waitFor(() => expect(mocks.api.post).toHaveBeenCalledWith('/orders', expect.objectContaining({
      items: [{ product_id: 'p1', quantity: 1 }],
      customer_name: 'Cliente Test',
      payment_method: 'cash',
    })));
    expect(await screen.findByText('Mis pedidos cargado')).toBeInTheDocument();
  });
});

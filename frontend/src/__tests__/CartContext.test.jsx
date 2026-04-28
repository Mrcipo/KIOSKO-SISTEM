import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CartProvider, useCart } from '../context/CartContext';

const product = { id: 'p1', name: 'Alfajor', price: 500, stock: 2, category_name: 'Dulces' };

function CartHarness() {
  const cart = useCart();
  return (
    <div>
      <p data-testid="count">{cart.count}</p>
      <p data-testid="total">{cart.total}</p>
      <p data-testid="qty">{cart.items[0]?.quantity || 0}</p>
      <button type="button" onClick={() => cart.add(product)}>add</button>
      <button type="button" onClick={() => cart.updateQty('p1', 1)}>plus</button>
      <button type="button" onClick={() => cart.updateQty('p1', -1)}>minus</button>
      <button type="button" onClick={() => cart.remove('p1')}>remove</button>
      <button type="button" onClick={cart.clear}>clear</button>
    </div>
  );
}

describe('CartContext', () => {
  it('agrega productos, respeta stock, calcula total y limpia carrito', async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>
    );

    await user.click(screen.getByRole('button', { name: 'add' }));
    await user.click(screen.getByRole('button', { name: 'add' }));
    await user.click(screen.getByRole('button', { name: 'add' }));

    expect(screen.getByTestId('qty')).toHaveTextContent('2');
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(screen.getByTestId('total')).toHaveTextContent('1000');

    await user.click(screen.getByRole('button', { name: 'minus' }));
    expect(screen.getByTestId('qty')).toHaveTextContent('1');

    await user.click(screen.getByRole('button', { name: 'remove' }));
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });
});

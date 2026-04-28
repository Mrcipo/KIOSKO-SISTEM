import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import { AppConfigProvider } from '../context/AppConfigContext';

export function renderWithProviders(ui, { route = '/', auth = true, cart = true, toast = true } = {}) {
  let tree = (
    <MemoryRouter
      initialEntries={[route]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      {ui}
    </MemoryRouter>
  );
  if (auth) tree = <AuthProvider>{tree}</AuthProvider>;
  tree = <AppConfigProvider>{tree}</AppConfigProvider>;
  if (cart) tree = <CartProvider>{tree}</CartProvider>;
  if (toast) tree = <ToastProvider>{tree}</ToastProvider>;
  return render(tree);
}

export const productFixture = {
  id: 'p1',
  name: 'Coca Cola 500ml',
  description: 'Bebida fría',
  price: 1200,
  stock: 8,
  min_stock: 2,
  category_id: 'c1',
  category_name: 'Bebidas',
  image_url: '',
  active: 1,
};

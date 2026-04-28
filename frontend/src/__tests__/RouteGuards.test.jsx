import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AdminGuard, CustomerGuard, StoreLoginGuard } from '../App';

function LocationProbe() {
  const location = useLocation();
  return <p data-testid="location">{location.pathname}</p>;
}

function renderRoutes(initialPath, guardedElement) {
  return render(
    <MemoryRouter
      initialEntries={[initialPath]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <AuthProvider>
        <Routes>
          <Route path={initialPath} element={guardedElement} />
          <Route path="/admin/login" element={<LocationProbe />} />
          <Route path="/login" element={<LocationProbe />} />
          <Route path="/" element={<LocationProbe />} />
          <Route path="/admin/dashboard" element={<LocationProbe />} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('route guards', () => {
  it('redirige admin sin sesión al login admin', () => {
    renderRoutes('/admin/products', <AdminGuard><p>privado</p></AdminGuard>);
    expect(screen.getByTestId('location')).toHaveTextContent('/admin/login');
  });

  it('redirige cliente sin sesión al login cliente', () => {
    renderRoutes('/checkout', <CustomerGuard><p>checkout</p></CustomerGuard>);
    expect(screen.getByTestId('location')).toHaveTextContent('/login');
  });

  it('redirige admin logueado fuera del login de tienda', () => {
    localStorage.setItem('user', JSON.stringify({ id: 'a1', role: 'admin', email: 'admin@mail.com' }));
    renderRoutes('/login', <StoreLoginGuard><p>login cliente</p></StoreLoginGuard>);
    expect(screen.getByTestId('location')).toHaveTextContent('/admin/dashboard');
  });
});

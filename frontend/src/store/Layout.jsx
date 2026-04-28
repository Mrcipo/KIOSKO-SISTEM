import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  ClipboardList,
  LogOut,
  Minus,
  Package,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useAppConfig } from '../context/AppConfigContext';
import { fmt } from '../lib/fmt';
import { EmptyState } from '../components/ui';
import { useFocusTrap } from '../hooks/useFocusTrap';

function CartItemMedia({ item }) {
  if (item.image_url) {
    return <img src={item.image_url} alt="" className="h-full w-full object-cover" />;
  }
  return (
    <div className="flex h-full w-full items-center justify-center bg-slate-100">
      <Package size={16} className="text-slate-400" />
    </div>
  );
}

function CartDrawer({ open, onClose }) {
  const drawerRef = useRef(null);
  const { items, updateQty, remove, total, clear, count } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  useFocusTrap(drawerRef, { active: open, onEscape: onClose });

  const handleCheckout = () => {
    onClose();
    navigate(user ? '/checkout' : '/login');
  };

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm" onClick={onClose} />}
      {open && (
        <aside
          ref={drawerRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="cart-drawer-title"
          tabIndex={-1}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <ShoppingCart size={19} className="text-blue-600" />
              <h2 id="cart-drawer-title" className="text-lg font-black text-slate-950">Carrito</h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{count} unidades seleccionadas</p>
          </div>
            <button type="button" onClick={onClose} className="btn-ghost p-2" aria-label="Cerrar carrito"><X size={18} /></button>
          </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <EmptyState icon={ShoppingCart} title="Carrito vacío" desc="Agregá productos desde el catálogo para continuar." className="h-full" />
          ) : (
            <div className="space-y-3 p-4">
              {items.map((item) => (
                <div key={item.product_id} className="rounded-2xl border border-slate-200 bg-white p-3 shadow-card">
                  <div className="flex gap-3">
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-100">
                      <CartItemMedia item={item} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-sm font-bold leading-tight text-slate-900">{item.name}</p>
                      <p className="mt-1 text-xs text-slate-400">{fmt(item.price)} c/u · Stock {item.stock}</p>
                      {item.category_name && <span className="mt-2 inline-flex badge-gray">{item.category_name}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => remove(item.product_id)}
                      className="h-8 w-8 shrink-0 rounded-lg text-slate-300 hover:bg-red-50 hover:text-red-500"
                      aria-label={`Quitar ${item.name}`}
                    >
                      <Trash2 size={15} className="mx-auto" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <div className="grid grid-cols-[36px_42px_36px] overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                      <button type="button" onClick={() => updateQty(item.product_id, -1)} className="flex h-9 items-center justify-center hover:bg-white" aria-label={`Restar ${item.name}`}>
                        <Minus size={13} />
                      </button>
                      <span className="flex h-9 items-center justify-center text-sm font-black text-slate-900">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.product_id, 1)}
                        disabled={item.quantity >= item.stock}
                        className="flex h-9 items-center justify-center hover:bg-white disabled:opacity-40"
                        aria-label={`Sumar ${item.name}`}
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <p className="text-base font-black text-slate-950">{fmt(item.price * item.quantity)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-100 bg-white p-4">
            <div className="rounded-2xl bg-slate-950 p-4 text-white">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-300">Total</span>
                <span className="text-2xl font-black">{fmt(total)}</span>
              </div>
            </div>
            <button type="button" onClick={handleCheckout} className="btn-primary mt-3 w-full py-3 text-base font-bold">
              {user ? 'Ir a pagar' : 'Iniciar sesión para pagar'}
            </button>
            <button type="button" onClick={clear} className="btn-ghost mt-2 w-full text-sm text-slate-500">
              Vaciar carrito
            </button>
          </div>
        )}
        </aside>
      )}
    </>
  );
}

export default function StoreLayout({ children }) {
  const { user, logout } = useAuth();
  const { businessName } = useAppConfig();
  const { count, total } = useCart();
  const navigate = useNavigate();
  const [cartOpen, setCartOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  useEffect(() => {
    const openCart = () => setCartOpen(true);
    window.addEventListener('kiosko:open-cart', openCart);
    return () => window.removeEventListener('kiosko:open-cart', openCart);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-5">
          <Link to="/" className="flex min-w-0 items-center gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
              <Store size={19} />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-black leading-tight text-slate-950">{businessName}</p>
              <p className="hidden text-xs leading-tight text-slate-400 sm:block">Tienda online</p>
            </div>
          </Link>

          <div className="ml-auto flex items-center gap-2">
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((open) => !open)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                    <User size={16} />
                  </span>
                  <span className="hidden max-w-[120px] truncate sm:block">{user.name.split(' ')[0]}</span>
                  <ChevronDown size={14} className="text-slate-400" />
                </button>

                {menuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                    <div className="absolute right-0 top-12 z-20 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1 text-sm shadow-dropdown" role="menu">
                      <div className="border-b border-slate-100 px-3 py-3">
                        <p className="truncate font-bold text-slate-950">{user.name}</p>
                        <p className="truncate text-xs text-slate-400">{user.email}</p>
                      </div>
                      <Link
                        to="/mis-pedidos"
                        onClick={() => setMenuOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 px-3 py-2.5 font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <ClipboardList size={15} /> Mis pedidos
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        role="menuitem"
                        className="flex w-full items-center gap-2.5 px-3 py-2.5 font-medium text-red-500 hover:bg-red-50"
                      >
                        <LogOut size={15} /> Cerrar sesión
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link to="/login" className="btn-secondary hidden sm:inline-flex">Ingresar</Link>
            )}

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Abrir carrito, ${count} productos, total ${fmt(total)}`}
              className="relative flex items-center gap-2 rounded-2xl bg-slate-950 px-3 py-2 text-white shadow-sm hover:bg-slate-800"
            >
              <ShoppingCart size={18} />
              <span className="hidden text-sm font-bold sm:block">{count ? fmt(total) : 'Carrito'}</span>
              {count > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-black text-white">
                  {count > 99 ? '99+' : count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-5 sm:py-7">
        {children}
      </main>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </div>
  );
}

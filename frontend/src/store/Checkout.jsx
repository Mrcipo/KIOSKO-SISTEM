import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Banknote, Building2, CheckCircle, CreditCard, Package, ShieldCheck, ShoppingCart, UserRound } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import api from '../api/client';
import { fmt } from '../lib/fmt';
import { Alert, EmptyState } from '../components/ui';
import Spinner from '../components/Spinner';
import { useMutation } from '../hooks/useMutation';
import { useToast } from '../context/ToastContext';

const PAYMENT_OPTIONS = [
  { value: 'cash', label: 'Efectivo', desc: 'Pagás al retirar', Icon: Banknote },
  { value: 'card', label: 'Tarjeta', desc: 'Débito o crédito', Icon: CreditCard },
  { value: 'transfer', label: 'Transferencia', desc: 'Pago bancario', Icon: Building2 },
];

function ItemThumb({ item }) {
  if (item.image_url) return <img src={item.image_url} alt="" className="h-full w-full object-cover" />;
  return (
    <div className="flex h-full w-full items-center justify-center bg-slate-100">
      <Package size={16} className="text-slate-400" />
    </div>
  );
}

export default function Checkout() {
  const toast = useToast();
  const { items, total, clear, count } = useCart();
  const { user } = useAuth();
  const { ivaRate } = useAppConfig();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const { mutate: submitOrder, loading } = useMutation((payload) => api.post('/orders', payload), {
    onSuccess: () => toast.success('Pedido confirmado.'),
    onError: (err) => toast.error(err.response?.data?.error || 'No pudimos procesar el pedido.'),
  });

  if (!items.length) {
    return (
      <div className="py-24">
        <EmptyState icon={ShoppingCart} title="Tu carrito está vacío" desc="Agregá productos antes de pagar.">
          <Link to="/" className="btn-primary mt-5">Volver a la tienda</Link>
        </EmptyState>
      </div>
    );
  }

  const tax = Math.round(total * ivaRate);
  const finalTotal = total + tax;

  const handleConfirm = async () => {
    if (loading) return;
    setError('');
    try {
      await submitOrder({
        items: items.map((item) => ({ product_id: item.product_id, quantity: item.quantity })),
        customer_name: user?.name,
        customer_email: user?.email,
        user_id: user?.id,
        payment_method: paymentMethod,
        notes: notes.trim() || undefined,
      });
      clear();
      navigate('/mis-pedidos', { state: { success: true } });
    } catch (err) {
      setError(err.response?.data?.error || 'No pudimos procesar el pedido.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-24 lg:pb-0">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/" className="btn-ghost gap-1.5 text-slate-500">
            <ArrowLeft size={16} /> Tienda
          </Link>
          <div>
            <h1 className="text-xl font-black text-slate-950">Finalizar pedido</h1>
            <p className="text-xs text-slate-400">{count} unidades seleccionadas</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5">
          <section className="card space-y-4">
            <div className="flex items-center gap-2">
              <UserRound size={18} className="text-blue-600" />
              <h2 className="section-title mb-0">Datos del comprador</h2>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="font-bold text-slate-950">{user?.name}</p>
              <p className="text-sm text-slate-400">{user?.email}</p>
            </div>
          </section>

          <section className="card space-y-4">
            <div className="flex items-center gap-2">
              <CreditCard size={18} className="text-blue-600" />
              <h2 className="section-title mb-0">Método de pago</h2>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {PAYMENT_OPTIONS.map(({ value, label, desc, Icon }) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => setPaymentMethod(value)}
                  className={`rounded-2xl border-2 p-4 text-left transition-all ${
                    paymentMethod === value
                      ? 'border-blue-500 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                  }`}
                >
                  <Icon size={22} />
                  <p className="mt-3 text-sm font-black">{label}</p>
                  <p className="mt-0.5 text-xs opacity-70">{desc}</p>
                </button>
              ))}
            </div>

            <div>
              <label className="label-normal" htmlFor="checkout-notes">Notas <span className="font-normal text-slate-400">(opcional)</span></label>
              <textarea
                id="checkout-notes"
                className="input h-24 resize-none rounded-2xl"
                placeholder="Ej: retirar a las 18:00, preparar en bolsa separada..."
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </section>

          {error && <Alert variant="error">{error}</Alert>}
        </div>

        <aside className="card h-fit space-y-4 lg:sticky lg:top-24">
          <div className="flex items-center justify-between">
            <h2 className="section-title mb-0">Resumen</h2>
            <span className="badge-blue">{count} unidades</span>
          </div>

          <div className="max-h-[360px] space-y-3 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.product_id} className="flex gap-3 rounded-2xl border border-slate-100 bg-slate-50 p-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-100">
                  <ItemThumb item={item} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-bold leading-tight text-slate-900">{item.name}</p>
                  <p className="mt-1 text-xs text-slate-400">{fmt(item.price)} x {item.quantity}</p>
                </div>
                <p className="shrink-0 text-sm font-black text-slate-950">{fmt(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>Subtotal</span>
              <span>{fmt(total)}</span>
            </div>
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>IVA</span>
              <span>{fmt(tax)}</span>
            </div>
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>Entrega</span>
              <span>Retiro en el kiosko</span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="font-bold text-slate-800">Total a pagar</span>
              <span className="text-2xl font-black text-slate-950">{fmt(finalTotal)}</span>
            </div>
          </div>

          <button type="button" onClick={handleConfirm} disabled={loading} className="btn-success w-full py-3 text-base font-bold">
            {loading ? <Spinner size="sm" /> : <CheckCircle size={18} />}
            {loading ? 'Procesando...' : 'Confirmar pedido'}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-center text-xs text-slate-400">
            <ShieldCheck size={14} /> Revisamos stock antes de confirmar.
          </p>
        </aside>
      </div>
    </div>
  );
}

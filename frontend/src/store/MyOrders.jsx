import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle,
  ChevronDown,
  ChevronUp,
  Clock3,
  Package,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import api from '../api/client';
import { fmt, fmtDate, fmtOrderId } from '../lib/fmt';
import { STATUS, PAYMENT } from '../lib/constants';
import { Alert, EmptyState } from '../components/ui';
import Spinner from '../components/Spinner';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';

const FLOW = [
  { value: 'pending', label: 'Recibido', Icon: Clock3 },
  { value: 'confirmed', label: 'Confirmado', Icon: CalendarClock },
  { value: 'completed', label: 'Completado', Icon: CheckCircle },
];

function OrderProgress({ status }) {
  if (status === 'cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-red-700">
        <XCircle size={16} /> Pedido cancelado
      </div>
    );
  }

  const activeIndex = Math.max(0, FLOW.findIndex((item) => item.value === status));

  return (
    <div className="grid grid-cols-3 gap-2">
      {FLOW.map(({ value, label, Icon }, index) => {
        const active = index <= activeIndex;
        return (
          <div key={value} className={`rounded-xl border p-2 text-center ${
            active ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-400'
          }`}>
            <Icon size={16} className="mx-auto" />
            <p className="mt-1 text-[11px] font-bold">{label}</p>
          </div>
        );
      })}
    </div>
  );
}

function OrderDetail({ orderId, paymentMethod }) {
  const toast = useToast();
  const [data, setData] = useState(null);

  const { loading, error, retry } = useAsync(async () => {
    const { data } = await api.get(`/orders/${orderId}`);
    setData(data);
  }, [orderId], {
    onError: () => toast.error('No se pudo cargar el detalle del pedido.'),
  });

  if (error) {
    return (
      <div className="border-t border-slate-100 p-4">
        <Alert variant="error">
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>No se pudo cargar el detalle.</span>
            <button type="button" onClick={() => retry().catch(() => {})} className="btn-secondary w-fit">Reintentar</button>
          </div>
        </Alert>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div className="flex justify-center border-t border-slate-100 py-5">
        <Spinner size="sm" className="text-slate-300" />
      </div>
    );
  }

  return (
    <div className="space-y-4 border-t border-slate-100 px-4 pb-4 pt-3">
      <OrderProgress status={data.status} />

      <div className="space-y-2">
        {data.items?.map((item) => (
          <div key={item.id} className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white">
              <Package size={15} className="text-slate-400" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-800">{item.product_name}</p>
              <p className="text-xs text-slate-400">{fmt(item.unit_price)} x {item.quantity}</p>
            </div>
            <span className="text-sm font-black text-slate-950">{fmt(item.subtotal)}</span>
          </div>
        ))}
      </div>

      {data.notes && (
        <div className="rounded-xl bg-blue-50 p-3 text-sm text-blue-800">
          <p className="font-bold">Notas</p>
          <p className="mt-1">{data.notes}</p>
        </div>
      )}

      <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
        <span>Pago: {PAYMENT[paymentMethod] || paymentMethod}</span>
        <span className="font-mono">#{fmtOrderId(orderId)}</span>
      </div>
    </div>
  );
}

export default function MyOrders() {
  const toast = useToast();
  const [orders, setOrders] = useState([]);
  const [expanded, setExpanded] = useState(null);
  const { state } = useLocation();

  const { loading, error, retry } = useAsync(async () => {
    const { data } = await api.get('/orders/my');
    setOrders(data);
  }, [], {
    onError: () => toast.error('No se pudieron cargar tus pedidos.'),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10">
      <div className="flex items-center gap-3">
        <Link to="/" className="btn-ghost gap-1.5 text-slate-500">
          <ArrowLeft size={16} /> Tienda
        </Link>
        <div>
          <h1 className="text-xl font-black text-slate-950">Mis pedidos</h1>
          <p className="text-xs text-slate-400">Historial y estado de tus compras</p>
        </div>
      </div>

      {state?.success && (
        <Alert variant="success" icon={CheckCircle}>
          <div>
            <p className="font-semibold">Pedido realizado con éxito</p>
            <p className="mt-0.5 text-sm opacity-80">Ya lo recibimos. Podés seguir el estado desde esta pantalla.</p>
          </div>
        </Alert>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" className="text-slate-300" /></div>
      ) : error ? (
        <Alert variant="error">
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>No se pudieron cargar tus pedidos.</span>
            <button type="button" onClick={() => retry().catch(() => {})} className="btn-secondary w-fit">Reintentar</button>
          </div>
        </Alert>
      ) : orders.length === 0 ? (
        <EmptyState icon={ShoppingBag} title="Todavía no tenés pedidos" desc="Cuando compres en la tienda, tus pedidos aparecerán acá." className="rounded-3xl bg-white py-24">
          <Link to="/" className="btn-primary mt-5">Ir a comprar</Link>
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isOpen = expanded === order.id;
            return (
              <article key={order.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : order.id)}
                  className="flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50">
                    <ShoppingBag size={18} className="text-blue-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-black text-slate-950">{fmt(order.total)}</p>
                      <span className={STATUS[order.status]?.cls ?? 'badge-gray'}>
                        {STATUS[order.status]?.label ?? order.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {fmtDate(order.created_at)}
                    </p>
                  </div>
                  {isOpen
                    ? <ChevronUp size={18} className="shrink-0 text-slate-400" />
                    : <ChevronDown size={18} className="shrink-0 text-slate-400" />}
                </button>

                {isOpen && <OrderDetail orderId={order.id} paymentMethod={order.payment_method} />}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

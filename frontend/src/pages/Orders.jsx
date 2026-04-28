import { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  CheckCircle,
  Clock3,
  CreditCard,
  Download,
  Eye,
  Search,
  UserRound,
  XCircle,
} from 'lucide-react';
import api from '../api/client';
import { fmt, fmtDateTime, fmtOrderId } from '../lib/fmt';
import { STATUS, PAYMENT } from '../lib/constants';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { Alert, ConfirmDialog, DataTable, EmptyState, Input, Modal, PageHeader, Pagination, Select, Tabs } from '../components/ui';
import Spinner from '../components/Spinner';

const FILTER_TABS = [
  { value: '', label: 'Todos' },
  { value: 'pending', label: 'Pendientes' },
  { value: 'confirmed', label: 'Confirmados' },
  { value: 'completed', label: 'Completados' },
  { value: 'cancelled', label: 'Cancelados' },
];

const COLUMNS = ['ID', 'Cliente', 'Total', 'Pago', 'Estado', 'Fecha', ''];
const PAGE_SIZE = 100;
const VALID_NEXT = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const STATUS_FLOW = [
  { value: 'pending', label: 'Pendiente', Icon: Clock3 },
  { value: 'confirmed', label: 'Confirmado', Icon: CalendarClock },
  { value: 'completed', label: 'Completado', Icon: CheckCircle },
  { value: 'cancelled', label: 'Cancelado', Icon: XCircle },
];

function statusIndex(status) {
  if (status === 'cancelled') return STATUS_FLOW.findIndex((item) => item.value === 'cancelled');
  return STATUS_FLOW.findIndex((item) => item.value === status);
}

function OrderTimeline({ status }) {
  const current = statusIndex(status);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {STATUS_FLOW.map(({ value, label, Icon }, index) => {
        const isCancelled = status === 'cancelled';
        const active = isCancelled ? value === 'cancelled' : index <= current && value !== 'cancelled';
        const cls = active
          ? value === 'cancelled' ? 'border-red-200 bg-red-50 text-red-700' : 'border-blue-200 bg-blue-50 text-blue-700'
          : 'border-slate-200 bg-white text-slate-400';

        return (
          <div key={value} className={`rounded-xl border p-3 text-center ${cls}`}>
            <Icon size={18} className="mx-auto" />
            <p className="mt-1 text-xs font-bold">{label}</p>
          </div>
        );
      })}
    </div>
  );
}

function DetailModal({ order, onClose, onAskStatusChange }) {
  const toast = useToast();
  const [detail, setDetail] = useState(null);

  const { loading: detailLoading, error: detailError, retry } = useAsync(async () => {
    const { data } = await api.get(`/orders/${order.id}`);
    setDetail(data);
  }, [order.id], {
    onError: () => toast.error('No se pudo cargar el detalle del pedido.'),
  });

  const current = detail || order;

  return (
    <Modal
      title={`Pedido #${fmtOrderId(order.id)}`}
      subtitle={fmtDateTime(order.created_at)}
      maxWidth="max-w-3xl"
      onClose={onClose}
    >
      <div className="space-y-5">
        <OrderTimeline status={current.status} />

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <UserRound size={14} /> Cliente
            </div>
            <p className="mt-2 font-bold text-slate-900">{current.customer_name || 'Cliente'}</p>
            <p className="text-xs text-slate-400">{current.customer_email || 'Sin email'}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              <CreditCard size={14} /> Pago
            </div>
            <p className="mt-2 font-bold text-slate-900">{PAYMENT[current.payment_method] || current.payment_method}</p>
            <span className={STATUS[current.status]?.cls}>{STATUS[current.status]?.label}</span>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-500">Total</p>
            <p className="mt-2 text-2xl font-black text-blue-700">{fmt(current.total)}</p>
          </div>
        </div>

        {current.notes && (
          <Alert variant="info">
            <div>
              <p className="font-semibold">Notas del pedido</p>
              <p className="mt-1">{current.notes}</p>
            </div>
          </Alert>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <div className="grid min-w-[520px] grid-cols-[1fr_70px_110px_110px] bg-slate-50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-slate-400">
            <span>Producto</span>
            <span className="text-center">Cant.</span>
            <span className="text-right">Unitario</span>
            <span className="text-right">Subtotal</span>
          </div>
          {detailLoading ? (
            <div className="flex justify-center py-8"><Spinner size="sm" className="text-slate-300" /></div>
          ) : detailError ? (
            <div className="p-4">
              <Alert variant="error">
                <div>
                  <p className="font-semibold">No se pudo cargar el detalle</p>
                  <button onClick={() => retry().catch(() => {})} className="mt-2 text-xs font-bold underline">Reintentar</button>
                </div>
              </Alert>
            </div>
          ) : (
            <div className="min-w-[520px] divide-y divide-slate-100">
              {current.items?.map((item) => (
                <div key={item.id} className="grid grid-cols-[1fr_70px_110px_110px] items-center px-3 py-2 text-sm">
                  <span className="truncate font-medium text-slate-800">{item.product_name}</span>
                  <span className="text-center font-semibold text-slate-700">{item.quantity}</span>
                  <span className="text-right text-slate-500">{fmt(item.unit_price)}</span>
                  <span className="text-right font-bold text-slate-900">{fmt(item.subtotal)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="label mb-2">Acciones de estado</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {['confirmed', 'completed', 'cancelled'].map((status) => (
              <button
                type="button"
                key={status}
                disabled={!VALID_NEXT[current.status]?.includes(status)}
                onClick={() => onAskStatusChange(current, status)}
                className={`btn text-xs ${
                  status === 'completed' ? 'btn-success' : status === 'cancelled' ? 'btn-danger' : 'btn-secondary'
                }`}
              >
                {STATUS[status].label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function OrderMobileCard({ order, onOpen, onConfirm }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-xs font-bold text-slate-400">#{fmtOrderId(order.id)}</p>
          <p className="mt-1 truncate text-sm font-black text-slate-950">{order.customer_name || 'Cliente'}</p>
          <p className="truncate text-xs text-slate-400">{order.customer_email || 'Sin email'}</p>
        </div>
        <span className={STATUS[order.status]?.cls}>{STATUS[order.status]?.label}</span>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-blue-50 p-2">
          <p className="text-[11px] font-semibold text-blue-500">Total</p>
          <p className="mt-0.5 text-base font-black text-blue-700">{fmt(order.total)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-2">
          <p className="text-[11px] font-semibold text-slate-400">Pago</p>
          <p className="mt-0.5 truncate text-sm font-bold text-slate-700">{PAYMENT[order.payment_method] || order.payment_method}</p>
        </div>
      </div>

      <p className="mt-3 text-xs text-slate-400">{fmtDateTime(order.created_at)}</p>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onOpen} className="btn-secondary py-2 text-xs">
          <Eye size={13} /> Ver
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={!VALID_NEXT[order.status]?.includes('confirmed')}
          className="btn-primary py-2 text-xs"
        >
          Confirmar
        </button>
      </div>
    </article>
  );
}

export default function Orders() {
  const toast = useToast();

  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [detail, setDetail] = useState(null);
  const [confirmStatus, setConfirmStatus] = useState(null);
  const [changingStatus, setChangingStatus] = useState(false);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);

  const { loading, error, retry } = useAsync(async () => {
    const { data } = await api.get('/orders', {
      params: {
        status: statusFilter || undefined,
        payment_method: paymentFilter || undefined,
        search: search.trim() || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        limit: PAGE_SIZE,
      },
    });
    setOrders(data.orders);
    setPages(data.pages || 1);
    setTotal(data.total || 0);
  }, [statusFilter, paymentFilter, search, from, to, page], {
    onError: () => toast.error('No se pudieron cargar los pedidos.'),
  });

  const filteredOrders = orders;

  const totalVisible = filteredOrders.reduce((sum, order) => sum + order.total, 0);
  const pendingCount = orders.filter((order) => order.status === 'pending').length;

  const exportCsv = async () => {
    const { data } = await api.get('/orders/export.csv', {
      params: {
        status: statusFilter || undefined,
        payment_method: paymentFilter || undefined,
        search: search.trim() || undefined,
        from: from || undefined,
        to: to || undefined,
      },
      responseType: 'blob',
    });
    const url = URL.createObjectURL(data);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pedidos.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const askStatusChange = (order, status) => {
    if (!VALID_NEXT[order.status]?.includes(status)) {
      toast.error('Ese cambio de estado no está permitido.');
      return;
    }
    if (status === 'completed' || status === 'cancelled') {
      setConfirmStatus({ order, status });
      return;
    }
    changeStatus(order, status);
  };

  const changeStatus = async (order, status) => {
    setChangingStatus(true);
    try {
      await api.patch(`/orders/${order.id}/status`, { status });
      toast.success(`Estado cambiado a ${STATUS[status]?.label ?? status}`);
      setConfirmStatus(null);
      setDetail((current) => current?.id === order.id ? { ...current, status } : current);
      retry();
    } catch {
      toast.error('No pudimos cambiar el estado del pedido.');
    } finally {
      setChangingStatus(false);
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <EmptyState icon={AlertCircle} title="No pudimos cargar los pedidos" desc="Revisá la conexión e intentá nuevamente.">
          <button onClick={() => retry().catch(() => {})} className="btn-secondary mt-4">Reintentar</button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Pedidos"
        subtitle={`${total} pedidos · ${pendingCount} pendientes · ${fmt(totalVisible)} en pantalla`}
        action={<button type="button" onClick={exportCsv} className="btn-secondary w-full sm:w-auto"><Download size={15} /> Exportar CSV</button>}
      />

      <Tabs
        tabs={FILTER_TABS}
        value={statusFilter}
        onChange={(value) => setStatusFilter(value)}
        variant="pills"
      />

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card lg:grid-cols-[minmax(260px,1fr)_170px_160px_160px]">
        <Input
          icon={Search}
          aria-label="Buscar pedido por cliente, email o ID"
          placeholder="Buscar cliente, email o ID..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select value={paymentFilter} onChange={(event) => setPaymentFilter(event.target.value)} aria-label="Filtrar por método de pago">
          <option value="">Todos los pagos</option>
          {Object.entries(PAYMENT).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </Select>
        <input className="input" type="date" value={from} onChange={(event) => setFrom(event.target.value)} aria-label="Fecha desde" />
        <input className="input" type="date" value={to} onChange={(event) => setTo(event.target.value)} aria-label="Fecha hasta" />
      </div>

      <DataTable
        columns={COLUMNS}
        rows={filteredOrders}
        loading={loading}
        emptyIcon={AlertCircle}
        emptyTitle="Sin pedidos"
        emptyDesc="No hay pedidos con estos filtros."
        renderCard={(order) => (
          <OrderMobileCard
            key={order.id}
            order={order}
            onOpen={() => setDetail(order)}
            onConfirm={() => askStatusChange(order, 'confirmed')}
          />
        )}
        renderRow={(order) => (
          <tr
            key={order.id}
            className="table-tr cursor-pointer"
            onClick={() => setDetail(order)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                setDetail(order);
              }
            }}
            tabIndex={0}
            aria-label={`Ver detalle del pedido ${fmtOrderId(order.id)}`}
          >
            <td className="table-td font-mono text-xs text-slate-400">{fmtOrderId(order.id)}</td>
            <td className="table-td">
              <p className="font-semibold text-slate-900">{order.customer_name || 'Cliente'}</p>
              <p className="text-xs text-slate-400">{order.customer_email || 'Sin email'}</p>
            </td>
            <td className="table-td font-semibold text-blue-600">{fmt(order.total)}</td>
            <td className="table-td text-slate-500">{PAYMENT[order.payment_method] || order.payment_method}</td>
            <td className="table-td">
              <span className={STATUS[order.status]?.cls}>{STATUS[order.status]?.label}</span>
            </td>
            <td className="table-td text-xs text-slate-400">{fmtDateTime(order.created_at)}</td>
            <td className="table-td" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => setDetail(order)} className="btn-ghost px-2 py-1 text-xs gap-1.5">
                  <Eye size={13} /> Ver
                </button>
                <button
                  type="button"
                  onClick={() => askStatusChange(order, 'confirmed')}
                  disabled={!VALID_NEXT[order.status]?.includes('confirmed')}
                  className="btn-secondary px-2 py-1 text-xs"
                >
                  Confirmar
                </button>
              </div>
            </td>
          </tr>
        )}
      />

      <Pagination page={page} pages={pages} onChange={setPage} />

      {detail && (
        <DetailModal
          order={detail}
          onClose={() => setDetail(null)}
          onAskStatusChange={askStatusChange}
        />
      )}

      {confirmStatus && (
        <ConfirmDialog
          title={`${STATUS[confirmStatus.status].label} pedido`}
          message={`¿Querés cambiar el pedido #${fmtOrderId(confirmStatus.order.id)} a "${STATUS[confirmStatus.status].label}"? Esta acción impacta la gestión operativa del pedido.`}
          confirmLabel={STATUS[confirmStatus.status].label}
          variant={confirmStatus.status === 'cancelled' ? 'danger' : 'primary'}
          loading={changingStatus}
          onConfirm={() => changeStatus(confirmStatus.order, confirmStatus.status)}
          onCancel={() => setConfirmStatus(null)}
        />
      )}
    </div>
  );
}

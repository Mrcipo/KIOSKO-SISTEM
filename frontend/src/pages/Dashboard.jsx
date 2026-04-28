import { Suspense, lazy, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Clock3,
  Package,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import api from '../api/client';
import { fmt } from '../lib/fmt';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { Alert, EmptyState, PageHeader, SkeletonChart, SkeletonStat, Tabs } from '../components/ui';

const RevenueChart = lazy(() => import('recharts').then((charts) => ({
  default: function RevenueChartComponent({ data, formatMoney, formatDate }) {
    const {
      LineChart,
      Line,
      XAxis,
      YAxis,
      CartesianGrid,
      Tooltip,
      ResponsiveContainer,
    } = charts;

    return (
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={formatDate} />
          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`} width={44} />
          <Tooltip
            contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 10px 30px rgba(15,23,42,0.10)' }}
            labelStyle={{ fontWeight: 700, color: '#0f172a' }}
            formatter={(value) => [formatMoney(value), 'Ingresos']}
            labelFormatter={(value) => `Fecha: ${formatDate(value, true)}`}
          />
          <Line type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={3} dot={false} activeDot={{ r: 5 }} />
        </LineChart>
      </ResponsiveContainer>
    );
  },
})));

const OrdersChart = lazy(() => import('recharts').then((charts) => ({
  default: function OrdersChartComponent({ data, formatDate }) {
    const {
      BarChart,
      Bar,
      XAxis,
      YAxis,
      CartesianGrid,
      Tooltip,
      ResponsiveContainer,
    } = charts;

    return (
      <ResponsiveContainer width="100%" height={210}>
        <BarChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" />
          <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={formatDate} />
          <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} width={32} />
          <Tooltip
            contentStyle={{ borderRadius: 10, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 10px 30px rgba(15,23,42,0.10)' }}
            labelStyle={{ fontWeight: 700, color: '#0f172a' }}
            formatter={(value) => [value, 'Pedidos']}
            labelFormatter={(value) => `Fecha: ${formatDate(value, true)}`}
          />
          <Bar dataKey="orders" fill="#4f46e5" radius={[5, 5, 0, 0]} maxBarSize={34} />
        </BarChart>
      </ResponsiveContainer>
    );
  },
})));

const PERIOD_TABS = [
  { value: '7d', label: '7 días' },
  { value: '30d', label: '30 días' },
  { value: '90d', label: '90 días' },
];

const PERIOD_DAYS = { '7d': 7, '30d': 30, '90d': 90 };

function formatCompactMoney(value) {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value || 0);
}

function formatDate(value, long = false) {
  const date = new Date(`${value}T00:00:00`);
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: long ? 'short' : '2-digit',
  }).format(date);
}

function percentLabel(value) {
  if (!Number.isFinite(value)) return 'Sin base';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(0)}%`;
}

function ExecutiveKpi({ icon: Icon, label, value, helper, trend, tone = 'blue' }) {
  const tones = {
    blue: { icon: 'bg-blue-50 text-blue-600', chip: 'bg-blue-50 text-blue-700 border-blue-200' },
    green: { icon: 'bg-emerald-50 text-emerald-600', chip: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
    amber: { icon: 'bg-amber-50 text-amber-600', chip: 'bg-amber-50 text-amber-700 border-amber-200' },
    red: { icon: 'bg-red-50 text-red-600', chip: 'bg-red-50 text-red-700 border-red-200' },
    slate: { icon: 'bg-slate-100 text-slate-500', chip: 'bg-slate-100 text-slate-600 border-slate-200' },
  };
  const trendUp = trend?.direction === 'up';
  const TrendIcon = trendUp ? ArrowUpRight : ArrowDownRight;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone].icon}`}>
          <Icon size={19} />
        </div>
        {trend && (
          <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-bold ${tones[trend.tone || tone].chip}`}>
            <TrendIcon size={13} /> {trend.label}
          </span>
        )}
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-black leading-none text-slate-950">{value}</p>
      {helper && <p className="mt-2 text-xs text-slate-400">{helper}</p>}
    </div>
  );
}

function ChartCard({ title, subtitle, loading, empty, children }) {
  return (
    <div className="card">
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
      </div>
      {loading ? (
        <SkeletonChart height={240} />
      ) : empty ? (
        <EmptyState icon={BarChart3} title="Sin datos para mostrar" desc="Todavía no hay ventas en este período." />
      ) : children}
    </div>
  );
}

export default function Dashboard() {
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [chart, setChart] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [period, setPeriod] = useState('7d');

  const { loading, error, retry } = useAsync(async () => {
    const [sRes, cRes, tRes, lowRes] = await Promise.all([
      api.get('/metrics/dashboard'),
      api.get('/metrics/sales-chart', { params: { period } }),
      api.get('/metrics/top-products', { params: { limit: 6 } }),
      api.get('/products/low-stock'),
    ]);
    setStats(sRes.data);
    setChart(cRes.data);
    setTopProducts(tRes.data);
    setLowStock(lowRes.data);
  }, [period], {
    onError: () => toast.error('No se pudo cargar el dashboard.'),
  });

  const insights = useMemo(() => {
    const days = PERIOD_DAYS[period] || 7;
    const revenue = chart.reduce((sum, item) => sum + item.revenue, 0);
    const orders = chart.reduce((sum, item) => sum + item.orders, 0);
    const activeDays = Math.max(chart.length, 1);
    const avgRevenue = revenue / activeDays;
    const avgOrders = orders / activeDays;
    const todayRevenue = stats?.revenue.today || 0;
    const todayOrders = stats?.orders.today || 0;
    const revenueVsAvg = avgRevenue ? ((todayRevenue - avgRevenue) / avgRevenue) * 100 : null;
    const ordersVsAvg = avgOrders ? ((todayOrders - avgOrders) / avgOrders) * 100 : null;

    return {
      days,
      revenue,
      orders,
      avgRevenue,
      avgOrders,
      revenueVsAvg,
      ordersVsAvg,
    };
  }, [chart, period, stats]);

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <EmptyState icon={AlertCircle} title="No pudimos cargar el dashboard" desc="Revisá la conexión con el servidor de métricas.">
          <button onClick={() => retry().catch(() => {})} className="btn-secondary mt-4">Reintentar</button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Dashboard"
        subtitle={`Panel ejecutivo - últimos ${insights.days} días`}
        action={<Tabs tabs={PERIOD_TABS} value={period} onChange={setPeriod} variant="pills" />}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {loading || !stats ? (
          Array.from({ length: 6 }, (_, index) => <SkeletonStat key={index} />)
        ) : (
          <>
            <ExecutiveKpi
              icon={TrendingUp}
              label="Ingresos hoy"
              value={fmt(stats.revenue.today)}
              helper={`Prom. período: ${formatCompactMoney(insights.avgRevenue)}/día`}
              tone="green"
              trend={{
                label: percentLabel(insights.revenueVsAvg),
                direction: insights.revenueVsAvg >= 0 ? 'up' : 'down',
                tone: insights.revenueVsAvg >= 0 ? 'green' : 'amber',
              }}
            />
            <ExecutiveKpi
              icon={Receipt}
              label="Ventas período"
              value={formatCompactMoney(insights.revenue)}
              helper={`Total histórico: ${formatCompactMoney(stats.revenue.total)}`}
              tone="blue"
            />
            <ExecutiveKpi
              icon={ShoppingBag}
              label="Pedidos hoy"
              value={stats.orders.today}
              helper={`Prom. período: ${insights.avgOrders.toFixed(1)}/día`}
              tone="blue"
              trend={{
                label: percentLabel(insights.ordersVsAvg),
                direction: insights.ordersVsAvg >= 0 ? 'up' : 'down',
                tone: insights.ordersVsAvg >= 0 ? 'green' : 'amber',
              }}
            />
            <ExecutiveKpi
              icon={Clock3}
              label="Pendientes"
              value={stats.orders.pending}
              helper={`${stats.orders.total} pedidos totales`}
              tone={stats.orders.pending > 0 ? 'amber' : 'slate'}
            />
            <ExecutiveKpi
              icon={Package}
              label="Productos"
              value={stats.products.total}
              helper={`${stats.products.lowStock} con stock bajo`}
              tone={stats.products.lowStock > 0 ? 'amber' : 'green'}
            />
            <ExecutiveKpi
              icon={Users}
              label="Clientes"
              value={stats.customers.total}
              helper="Cuentas registradas"
              tone="slate"
            />
          </>
        )}
      </div>

      {!loading && stats?.products.lowStock > 0 && (
        <Alert variant="warning" icon={AlertTriangle}>
          <div className="min-w-0">
            <p className="font-semibold">
              {stats.products.lowStock} producto{stats.products.lowStock > 1 ? 's' : ''} requieren reposición.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lowStock.slice(0, 8).map((product) => (
                <span key={product.id} className={product.stock <= 0 ? 'badge-red' : 'badge-orange'}>
                  {product.name}: {product.stock} u.
                </span>
              ))}
              {lowStock.length > 8 && <span className="badge-gray">+{lowStock.length - 8} más</span>}
            </div>
          </div>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)]">
        <ChartCard
          title="Ingresos por día"
          subtitle={`Ventas acumuladas del período: ${formatCompactMoney(insights.revenue)}`}
          loading={loading}
          empty={chart.length === 0}
        >
          <Suspense fallback={<SkeletonChart height={250} />}>
            <RevenueChart data={chart} formatMoney={fmt} formatDate={formatDate} />
          </Suspense>
        </ChartCard>

        <div className="card">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Top productos</h2>
              <p className="mt-0.5 text-xs text-slate-400">Unidades vendidas y facturación</p>
            </div>
            <Boxes size={18} className="text-slate-300" />
          </div>

          {loading ? (
            <SkeletonChart height={260} />
          ) : topProducts.length === 0 ? (
            <EmptyState icon={Boxes} title="Sin productos vendidos" desc="Cuando haya ventas, aparecerá el ranking." />
          ) : (
            <ol className="space-y-3">
              {topProducts.map((product, index) => {
                const maxUnits = topProducts[0]?.units_sold || 1;
                return (
                  <li key={product.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-black text-slate-400">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-800">{product.name}</p>
                        <p className="text-xs text-slate-400">{product.units_sold} unidades - {fmt(product.revenue)}</p>
                      </div>
                    </div>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${(product.units_sold / maxUnits) * 100}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(320px,0.6fr)]">
        <ChartCard
          title="Pedidos por día"
          subtitle={`${insights.orders} pedidos en el período seleccionado`}
          loading={loading}
          empty={chart.length === 0}
        >
          <Suspense fallback={<SkeletonChart height={210} />}>
            <OrdersChart data={chart} formatDate={formatDate} />
          </Suspense>
        </ChartCard>

        <div className="card">
          <h2 className="text-base font-bold text-slate-900">Lectura rápida</h2>
          {loading || !stats ? (
            <SkeletonChart height={190} />
          ) : (
            <div className="mt-4 space-y-3">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Ticket promedio período</p>
                <p className="mt-1 text-xl font-black text-emerald-800">
                  {insights.orders ? fmt(insights.revenue / insights.orders) : fmt(0)}
                </p>
              </div>
              <div className="rounded-xl bg-blue-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Promedio diario de ingresos</p>
                <p className="mt-1 text-xl font-black text-blue-800">{fmt(insights.avgRevenue)}</p>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Estado operativo</p>
                <p className="mt-1 text-sm font-semibold text-slate-700">
                  {stats.orders.pending > 0
                    ? `${stats.orders.pending} pedidos pendientes de gestión.`
                    : 'Sin pedidos pendientes.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownCircle,
  ArrowUpCircle,
  CheckCircle,
  PackageSearch,
  RotateCcw,
  Search,
} from 'lucide-react';
import api from '../api/client';
import { fmtDateTime } from '../lib/fmt';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { Alert, Card, ConfirmDialog, DataTable, EmptyState, Input, Pagination, Select, Tabs } from '../components/ui';
import Spinner from '../components/Spinner';

const TYPES = {
  in: { label: 'Entrada', cls: 'badge-green', Icon: ArrowUpCircle },
  out: { label: 'Salida', cls: 'badge-red', Icon: ArrowDownCircle },
  sale: { label: 'Venta', cls: 'badge-blue', Icon: ArrowDownCircle },
  cancel_restore: { label: 'Cancelación', cls: 'badge-yellow', Icon: RotateCcw },
  adjustment: { label: 'Ajuste', cls: 'badge-gray', Icon: RotateCcw },
};

const TYPE_BTNS = [
  { value: 'in', label: 'Entrada', desc: 'Suma al stock actual', active: 'bg-emerald-600 text-white border-emerald-600' },
  { value: 'out', label: 'Salida', desc: 'Resta del stock actual', active: 'bg-red-600 text-white border-red-600' },
  { value: 'adjustment', label: 'Ajuste', desc: 'Fija el stock exacto', active: 'bg-slate-700 text-white border-slate-700' },
];

const STOCK_TABS = [
  { value: 'adjust', label: 'Ajustar stock' },
  { value: 'low', label: 'Stock bajo' },
  { value: 'movements', label: 'Movimientos' },
];

const STOCK_COLS = [
  'Producto',
  { label: 'Stock', align: 'right' },
  { label: 'Mínimo', align: 'right' },
  { label: 'Criticidad', align: 'right' },
];

const MOVEMENT_COLS = ['Producto', 'Tipo', 'Cantidad', 'Motivo', 'Usuario', 'Fecha'];

function stockStatus(product) {
  if (!product) return { label: 'Sin producto', cls: 'badge-gray', tone: 'neutral' };
  if (product.stock <= 0) return { label: 'Agotado', cls: 'badge-red', tone: 'danger' };
  if (product.stock <= product.min_stock) return { label: 'Crítico', cls: 'badge-orange', tone: 'warning' };
  if (product.stock <= product.min_stock * 2) return { label: 'Atención', cls: 'badge-yellow', tone: 'watch' };
  return { label: 'OK', cls: 'badge-green', tone: 'ok' };
}

function resultingStock(product, form) {
  if (!product || form.quantity === '') return null;
  const quantity = Number(form.quantity);
  if (!Number.isFinite(quantity)) return null;
  if (form.type === 'in') return product.stock + quantity;
  if (form.type === 'out') return product.stock - quantity;
  return quantity;
}

function MovementTypeButton({ config, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex min-h-[76px] flex-col items-center justify-center gap-1 rounded-xl border-2 p-2.5 text-xs transition-all ${
        active ? config.active : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
      }`}
    >
      <span className="font-bold">{config.label}</span>
      <span className={`text-center leading-tight ${active ? 'opacity-85' : 'text-slate-400'}`}>{config.desc}</span>
    </button>
  );
}

function StockPreview({ product, form, nextStock }) {
  if (!product) {
    return (
      <Card flat className="space-y-2 bg-slate-50">
        <p className="text-sm font-semibold text-slate-700">Preview del movimiento</p>
        <p className="text-sm text-slate-400">Seleccioná un producto para ver el impacto antes de aplicar.</p>
      </Card>
    );
  }

  const current = stockStatus(product);
  const next = nextStock === null
    ? null
    : stockStatus({ ...product, stock: nextStock });

  return (
    <Card flat className="space-y-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Producto seleccionado</p>
        <p className="mt-1 truncate text-base font-bold text-slate-900">{product.name}</p>
        <p className="text-xs text-slate-400">{product.category_name || 'Sin categoría'}</p>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-400">Actual</p>
          <p className="text-xl font-black text-slate-900">{product.stock}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-400">Mínimo</p>
          <p className="text-xl font-black text-slate-900">{product.min_stock}</p>
        </div>
        <div className="rounded-xl bg-blue-50 p-3">
          <p className="text-xs text-blue-500">Resultado</p>
          <p className={`text-xl font-black ${nextStock !== null && nextStock < 0 ? 'text-red-600' : 'text-blue-700'}`}>
            {nextStock ?? '-'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className={current.cls}>Actual: {current.label}</span>
        {next && <span className={next.cls}>Luego: {next.label}</span>}
      </div>

      {nextStock !== null && nextStock < 0 && (
        <Alert variant="error" icon={AlertTriangle}>El stock resultante no puede ser negativo.</Alert>
      )}
      {nextStock !== null && nextStock >= 0 && nextStock <= product.min_stock && (
        <Alert variant="warning" icon={AlertTriangle}>El movimiento dejará este producto en zona crítica.</Alert>
      )}
    </Card>
  );
}

function StockTable({ products, loading }) {
  return (
    <DataTable
      columns={STOCK_COLS}
      rows={products}
      loading={loading}
      emptyIcon={PackageSearch}
      emptyTitle="Sin productos"
      emptyDesc="No hay productos que coincidan con la búsqueda."
      renderCard={(product) => {
        const status = stockStatus(product);
        return (
          <article key={product.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="line-clamp-2 text-sm font-bold text-slate-900">{product.name}</p>
                <p className="mt-1 text-xs text-slate-400">{product.category_name || 'Sin categoría'}</p>
              </div>
              <span className={status.cls}>{status.label}</span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Stock</p>
                <p className="mt-1 text-xl font-black text-slate-900">{product.stock}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-400">Mínimo</p>
                <p className="mt-1 text-xl font-black text-slate-900">{product.min_stock}</p>
              </div>
            </div>
          </article>
        );
      }}
      renderRow={(product) => {
        const status = stockStatus(product);
        return (
          <tr key={product.id} className="table-tr">
            <td className="table-td">
              <p className="font-semibold text-slate-800">{product.name}</p>
              <p className="text-xs text-slate-400">{product.category_name || 'Sin categoría'}</p>
            </td>
            <td className="table-td text-right font-bold text-slate-800">{product.stock}</td>
            <td className="table-td text-right text-slate-400">{product.min_stock}</td>
            <td className="table-td text-right">
              <span className={status.cls}>{status.label}</span>
            </td>
          </tr>
        );
      }}
    />
  );
}

export default function Stock() {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [lowStock, setLowStock] = useState([]);
  const [movements, setMovements] = useState([]);
  const [form, setForm] = useState({ product_id: '', quantity: '', type: 'in', reason: '' });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [tab, setTab] = useState('adjust');
  const [productSearch, setProductSearch] = useState('');
  const [movementSearch, setMovementSearch] = useState('');
  const [movementType, setMovementType] = useState('all');
  const [movementPage, setMovementPage] = useState(1);
  const [movementPages, setMovementPages] = useState(1);
  const [confirmRisk, setConfirmRisk] = useState(null);

  const { loading, error, retry } = useAsync(async () => {
    const [pRes, lRes, mRes] = await Promise.all([
      api.get('/products', { params: { limit: 500 } }),
      api.get('/products/low-stock'),
      api.get('/stock/movements', { params: { limit: 25, page: movementPage, type: movementType, search: movementSearch || undefined } }),
    ]);
    setProducts(pRes.data.products);
    setLowStock(lRes.data);
    setMovements(mRes.data.movements || mRes.data);
    setMovementPages(mRes.data.pages || 1);
  }, [movementPage, movementType, movementSearch], {
    onError: () => toast.error('No se pudo cargar el inventario.'),
  });

  const selectedProduct = products.find((product) => product.id === form.product_id);
  const nextStock = resultingStock(selectedProduct, form);

  const filteredProducts = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) => (
      product.name.toLowerCase().includes(query)
      || product.category_name?.toLowerCase().includes(query)
    ));
  }, [productSearch, products]);

  const lowStockFiltered = useMemo(() => {
    const query = productSearch.trim().toLowerCase();
    const sorted = [...lowStock].sort((a, b) => a.stock - b.stock);
    if (!query) return sorted;
    return sorted.filter((product) => (
      product.name.toLowerCase().includes(query)
      || product.category_name?.toLowerCase().includes(query)
    ));
  }, [lowStock, productSearch]);

  const filteredMovements = movements;

  const criticalCount = products.filter((product) => product.stock <= 0).length;
  const lowCount = products.filter((product) => product.stock > 0 && product.stock <= product.min_stock).length;

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setFormError('');
  };

  const validateMovement = () => {
    const quantity = Number(form.quantity);
    if (!form.product_id) return 'Seleccioná un producto.';
    if (form.quantity === '' || !Number.isInteger(quantity) || quantity < 0) return 'La cantidad debe ser un número entero igual o mayor a 0.';
    if (form.type !== 'adjustment' && quantity <= 0) return 'Entradas y salidas deben tener cantidad mayor a 0.';
    if (nextStock === null) return 'No se pudo calcular el stock resultante.';
    if (nextStock < 0) return 'El stock resultante no puede ser negativo.';
    return '';
  };

  const isRiskyMovement = () => {
    if (!selectedProduct || nextStock === null) return false;
    const reduction = selectedProduct.stock - nextStock;
    const largeReduction = reduction >= Math.max(10, selectedProduct.stock * 0.5);
    return form.type === 'out' && largeReduction
      || form.type === 'adjustment' && nextStock < selectedProduct.stock && largeReduction
      || nextStock <= selectedProduct.min_stock;
  };

  const submitMovement = async () => {
    setSaving(true);
    setFormError('');
    try {
      await api.post('/stock/adjust', { ...form, quantity: Number(form.quantity) });
      setForm((current) => ({ ...current, quantity: '', reason: '' }));
      setConfirmRisk(null);
      toast.success('Movimiento de stock aplicado');
      retry();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos ajustar el stock.');
    } finally {
      setSaving(false);
    }
  };

  const handleAdjust = async () => {
    const validationError = validateMovement();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    if (isRiskyMovement()) {
      setConfirmRisk({
        product: selectedProduct,
        from: selectedProduct.stock,
        to: nextStock,
      });
      return;
    }

    submitMovement();
  };

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <EmptyState icon={AlertCircle} title="No pudimos cargar el inventario" desc="Revisá la conexión e intentá nuevamente.">
          <button onClick={() => retry().catch(() => {})} className="btn-secondary mt-4">Reintentar</button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-4 sm:px-6 sm:py-6">
      <div className="page-header">
        <div>
          <h1 className="page-title">Inventario</h1>
          <p className="mt-0.5 text-xs text-slate-400">Control operativo de stock, alertas y movimientos</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <span className="badge-red">{criticalCount} agotados</span>
          <span className="badge-orange">{lowCount} críticos</span>
          <span className="badge-green">{products.length - criticalCount - lowCount} OK</span>
        </div>
      </div>

      <Tabs tabs={STOCK_TABS} value={tab} onChange={setTab} variant="pills" />

      {loading ? (
        <div className="flex justify-center py-16"><Spinner size="lg" className="text-slate-300" /></div>
      ) : tab === 'adjust' ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
          <div className="space-y-5">
            <Card className="space-y-4">
              <div>
                <h2 className="section-title mb-1">Registrar movimiento</h2>
                <p className="text-xs text-slate-400">Validá el stock resultante antes de aplicar el cambio.</p>
              </div>

              <div>
                <label className="label">Buscar producto</label>
                <Input icon={Search} placeholder="Nombre o categoría..." value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
              </div>

              <div>
                <label className="label">Producto</label>
                <Select value={form.product_id} onChange={set('product_id')} aria-label="Producto para ajustar stock">
                  <option value="">Seleccionar...</option>
                  {filteredProducts.map((product) => (
                    <option key={product.id} value={product.id}>{product.name} - {product.stock} en stock</option>
                  ))}
                </Select>
              </div>

              <div>
                <label className="label">Tipo de movimiento</label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {TYPE_BTNS.map((config) => (
                    <MovementTypeButton
                      key={config.value}
                      config={config}
                      active={form.type === config.value}
                      onClick={() => setForm((current) => ({ ...current, type: config.value }))}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">{form.type === 'adjustment' ? 'Stock final' : 'Cantidad'}</label>
                  <input type="number" className="input" min="0" step="1" placeholder="0" value={form.quantity} onChange={set('quantity')} aria-label={form.type === 'adjustment' ? 'Stock final' : 'Cantidad'} />
                </div>
                <div>
                  <label className="label">Stock resultante</label>
                  <div className={`input flex items-center font-bold ${nextStock !== null && nextStock < 0 ? 'text-red-600' : 'text-slate-900'}`}>
                    {nextStock ?? '-'}
                  </div>
                </div>
              </div>

              <div>
                <label className="label">Motivo</label>
                <input className="input" placeholder="Compra, merma, conteo, corrección..." value={form.reason} onChange={set('reason')} aria-label="Motivo del movimiento" />
              </div>

              {formError && <Alert variant="error" className="text-xs">{formError}</Alert>}

              <button type="button" onClick={handleAdjust} disabled={saving} className="btn-primary w-full">
                {saving && <Spinner size="sm" />}
                {saving ? 'Aplicando...' : 'Aplicar movimiento'}
              </button>
            </Card>

            <StockPreview product={selectedProduct} form={form} nextStock={nextStock} />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="section-title mb-0">Stock actual</h2>
              <p className="text-xs text-slate-400">{filteredProducts.length} productos</p>
            </div>
            <StockTable products={filteredProducts} loading={false} />
          </div>
        </div>
      ) : tab === 'low' ? (
        <div className="space-y-4">
          <Alert variant={lowStock.length ? 'warning' : 'success'} icon={lowStock.length ? AlertTriangle : CheckCircle}>
            {lowStock.length
              ? `Hay ${lowStock.length} producto${lowStock.length > 1 ? 's' : ''} en zona crítica.`
              : 'No hay productos con stock bajo.'}
          </Alert>

          <div className="max-w-sm">
            <Input icon={Search} placeholder="Buscar producto crítico..." value={productSearch} onChange={(event) => setProductSearch(event.target.value)} />
          </div>

          <StockTable products={lowStockFiltered} loading={false} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card md:grid-cols-[minmax(240px,1fr)_220px]">
            <Input icon={Search} placeholder="Buscar movimiento..." value={movementSearch} onChange={(event) => setMovementSearch(event.target.value)} />
            <Select value={movementType} onChange={(event) => setMovementType(event.target.value)}>
              <option value="all">Todos los tipos</option>
              {Object.entries(TYPES).map(([value, config]) => (
                <option key={value} value={value}>{config.label}</option>
              ))}
            </Select>
          </div>

          <DataTable
            columns={MOVEMENT_COLS}
            rows={filteredMovements}
            loading={false}
            emptyIcon={PackageSearch}
            emptyTitle="Sin movimientos"
            emptyDesc="No hay movimientos que coincidan con los filtros."
            renderCard={(movement) => {
              const type = TYPES[movement.type];
              const Icon = type?.Icon;
              return (
                <article key={movement.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="line-clamp-2 text-sm font-bold text-slate-900">{movement.product_name}</p>
                      <p className="mt-1 text-xs text-slate-400">{fmtDateTime(movement.created_at)}</p>
                    </div>
                    <span className={type?.cls ?? 'badge-gray'}>
                      {Icon && <Icon size={12} />} {type?.label ?? movement.type}
                    </span>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-slate-50 p-2">
                      <p className="text-[11px] font-semibold text-slate-400">Cantidad</p>
                      <p className="mt-0.5 text-base font-black text-slate-900">{movement.quantity}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2">
                      <p className="text-[11px] font-semibold text-slate-400">Usuario</p>
                      <p className="mt-0.5 truncate text-sm font-bold text-slate-700">{movement.user_name || 'Sistema'}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">{movement.reason || 'Sin motivo'}</p>
                </article>
              );
            }}
            renderRow={(movement) => {
              const type = TYPES[movement.type];
              const Icon = type?.Icon;
              return (
                <tr key={movement.id} className="table-tr">
                  <td className="table-td font-medium text-slate-800">{movement.product_name}</td>
                  <td className="table-td">
                    <span className={type?.cls ?? 'badge-gray'}>
                      {Icon && <Icon size={12} />} {type?.label ?? movement.type}
                    </span>
                  </td>
                  <td className="table-td font-semibold text-slate-700">{movement.quantity}</td>
                  <td className="table-td text-xs text-slate-400">{movement.reason || <span className="text-slate-300">Sin motivo</span>}</td>
                  <td className="table-td text-xs text-slate-400">{movement.user_name || 'Sistema'}</td>
                  <td className="table-td text-xs text-slate-400">{fmtDateTime(movement.created_at)}</td>
                </tr>
              );
            }}
          />
          <Pagination page={movementPage} pages={movementPages} onChange={setMovementPage} />
        </div>
      )}

      {confirmRisk && (
        <ConfirmDialog
          title="Confirmar movimiento sensible"
          message={`"${confirmRisk.product.name}" pasará de ${confirmRisk.from} a ${confirmRisk.to} unidades. Este cambio puede dejar el producto en estado crítico.`}
          confirmLabel="Aplicar igual"
          variant="danger"
          loading={saving}
          onConfirm={submitMovement}
          onCancel={() => setConfirmRisk(null)}
        />
      )}
    </div>
  );
}

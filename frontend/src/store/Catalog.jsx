import { useMemo, useState } from 'react';
import { Check, Coffee, Cookie, Package, Search, ShoppingCart, Sparkles, Tag } from 'lucide-react';
import api from '../api/client';
import { fmt } from '../lib/fmt';
import { useAsync } from '../hooks/useAsync';
import { useCart } from '../context/CartContext';
import { Alert, EmptyState, SkeletonCard } from '../components/ui';
import { useToast } from '../context/ToastContext';

const CATEGORY_ICONS = {
  Bebidas: Coffee,
  Snacks: Cookie,
  Dulces: Sparkles,
  Artículos: Package,
};

function CategoryIcon({ name, className = 'text-slate-400' }) {
  const Icon = CATEGORY_ICONS[name] || Package;
  return <Icon size={18} className={className} />;
}

function ProductMedia({ product }) {
  if (product.image_url) {
    return <img src={product.image_url} alt="" className="h-full w-full object-cover" />;
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50">
      <CategoryIcon name={product.category_name} className="text-blue-500" />
    </div>
  );
}

function ProductCard({ product, quantity, onAdd, onQty }) {
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= product.min_stock;
  const maxReached = quantity >= product.stock;

  return (
    <article className={`flex min-h-[300px] flex-col overflow-hidden rounded-2xl border bg-white shadow-card transition-all ${
      outOfStock ? 'border-slate-100 opacity-70' : 'border-slate-200 hover:border-blue-300 hover:shadow-lg'
    }`}>
      <div className="relative aspect-[4/3] overflow-hidden">
        <ProductMedia product={product} />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1.5">
          {product.category_name && (
            <span className="inline-flex items-center gap-1 rounded-full border border-white/70 bg-white/90 px-2 py-1 text-[11px] font-bold text-slate-700 shadow-sm backdrop-blur">
              <CategoryIcon name={product.category_name} className="text-slate-500" /> {product.category_name}
            </span>
          )}
        </div>
        <div className="absolute right-2 top-2">
          {outOfStock ? (
            <span className="badge-red">Agotado</span>
          ) : lowStock ? (
            <span className="badge-orange">Quedan {product.stock}</span>
          ) : (
            <span className="badge-green">{product.stock} disp.</span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-3">
        <h2 className="line-clamp-2 min-h-[40px] text-sm font-bold leading-tight text-slate-900">{product.name}</h2>
        {product.description ? (
          <p className="mt-1 line-clamp-2 text-xs text-slate-400">{product.description}</p>
        ) : (
          <p className="mt-1 text-xs text-slate-300">Producto disponible en tienda</p>
        )}

        <div className="mt-auto pt-3">
          <div className="flex items-end justify-between gap-2">
            <p className="text-lg font-black text-slate-950">{fmt(product.price)}</p>
            {quantity > 0 && <span className="badge-blue">En carrito: {quantity}</span>}
          </div>

          {quantity > 0 ? (
            <div className="mt-3 grid grid-cols-[40px_1fr_40px] overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => onQty(product.id, -1)}
                className="flex h-10 items-center justify-center text-lg font-bold text-slate-600 hover:bg-white"
                aria-label={`Restar ${product.name}`}
              >
                -
              </button>
              <div className="flex h-10 items-center justify-center text-sm font-black text-slate-900">{quantity}</div>
              <button
                type="button"
                onClick={() => onQty(product.id, 1)}
                disabled={maxReached}
                className="flex h-10 items-center justify-center text-lg font-bold text-slate-600 hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={`Sumar ${product.name}`}
              >
                +
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(product)}
              disabled={outOfStock}
              className={`mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-bold transition-all ${
                outOfStock
                  ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                  : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.98]'
              }`}
            >
              {outOfStock ? <Package size={15} /> : <ShoppingCart size={15} />}
              {outOfStock ? 'Sin stock' : 'Agregar'}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Catalog() {
  const toast = useToast();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [stockFilter, setStockFilter] = useState('available');
  const { add, updateQty, items, count, total } = useCart();

  const { loading, error, retry } = useAsync(async () => {
    const [pRes, cRes] = await Promise.all([
      api.get('/products', { params: { limit: 200 } }),
      api.get('/products/categories'),
    ]);
    setProducts(pRes.data.products);
    setCategories(cRes.data);
  }, [], {
    onError: () => toast.error('No se pudo cargar el catálogo. Revisá tu conexión.'),
  });

  const cartQty = useMemo(() => {
    return items.reduce((acc, item) => {
      acc[item.product_id] = item.quantity;
      return acc;
    }, {});
  }, [items]);

  const handleAdd = (product) => {
    add(product);
  };

  const filtered = products.filter((product) => {
    const query = search.trim().toLowerCase();
    const matchCat = !selectedCat || product.category_id === selectedCat;
    const matchSearch = !query
      || product.name.toLowerCase().includes(query)
      || product.description?.toLowerCase().includes(query)
      || product.category_name?.toLowerCase().includes(query);
    const matchStock = stockFilter === 'all' || product.stock > 0;
    return matchCat && matchSearch && matchStock;
  });

  return (
    <div className="space-y-5 pb-24 lg:pb-0">
      <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
              <Tag size={13} /> Tienda abierta
            </p>
            <h1 className="mt-3 text-2xl font-black tracking-tight text-slate-950">Elegí tus productos</h1>
            <p className="mt-1 text-sm text-slate-400">
              {loading ? 'Cargando catálogo...' : `${filtered.length} productos visibles`}
            </p>
          </div>

          <div className="w-full lg:max-w-md">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                className="input h-12 rounded-2xl pl-10 text-base"
                aria-label="Buscar productos"
                placeholder="Buscar bebidas, snacks, dulces..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>
        </div>
      </section>

      {!loading && (
        <div className="sticky top-14 z-20 -mx-4 border-y border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5 lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCat('')}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                !selectedCat ? 'bg-slate-950 text-white' : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              Todos
            </button>
            {categories.map((category) => (
              <button
                type="button"
                key={category.id}
                onClick={() => setSelectedCat(category.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                  selectedCat === category.id ? 'bg-slate-950 text-white' : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                <CategoryIcon name={category.name} className={selectedCat === category.id ? 'text-white' : 'text-slate-400'} />
                {category.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setStockFilter((value) => value === 'available' ? 'all' : 'available')}
              className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                stockFilter === 'available' ? 'border border-blue-200 bg-blue-50 text-blue-700' : 'border border-slate-200 bg-white text-slate-600'
              }`}
            >
              {stockFilter === 'available' ? 'Sólo disponibles' : 'Incluye agotados'}
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, index) => <SkeletonCard key={index} />)}
        </div>
      ) : error ? (
        <Alert variant="error">
          <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span>No se pudo cargar el catálogo.</span>
            <button type="button" onClick={() => retry().catch(() => {})} className="btn-secondary w-fit">Reintentar</button>
          </div>
        </Alert>
      ) : filtered.length === 0 ? (
        <EmptyState icon={Search} title="Sin resultados" desc="Probá con otra búsqueda, categoría o filtro de stock." className="rounded-3xl bg-white py-24" />
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              quantity={cartQty[product.id] || 0}
              onAdd={handleAdd}
              onQty={updateQty}
            />
          ))}
        </div>
      )}

      {count > 0 && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event('kiosko:open-cart'))}
          className="fixed inset-x-3 bottom-3 z-30 rounded-2xl border border-slate-200 bg-white p-3 text-left shadow-2xl lg:hidden"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-400">{count} productos en carrito</p>
              <p className="text-lg font-black text-slate-950">{fmt(total)}</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700">
              <Check size={16} /> Listo
            </div>
          </div>
        </button>
      )}
    </div>
  );
}

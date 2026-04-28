import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import Spinner from '../components/Spinner';
import { Alert } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useAppConfig } from '../context/AppConfigContext';
import { fmt, fmtDateTime, fmtOrderId } from '../lib/fmt';

const PAYMENT_LABELS = {
  cash: 'Efectivo',
  card: 'Tarjeta',
  transfer: 'Transferencia',
};

const CATEGORY_BADGES = {
  Bebidas: 'BEB',
  Snacks: 'SNK',
  Dulces: 'DUL',
  Artículos: 'ART',
};

function getProductCode(product) {
  return String(product.barcode || product.code || product.sku || product.id);
}

function ProductTile({ product, quantityInCart, onAdd }) {
  const outOfStock = product.stock <= 0;
  const remaining = product.stock - quantityInCart;
  const maxReached = quantityInCart >= product.stock;
  const lowStock = product.stock <= product.min_stock;
  const categoryCode = CATEGORY_BADGES[product.category_name] || 'PRO';

  return (
    <button
      type="button"
      onClick={() => onAdd(product)}
      disabled={outOfStock || maxReached}
      aria-label={`Agregar ${product.name}. ${outOfStock ? 'Sin stock' : `${remaining} disponibles`}. Precio ${fmt(product.price)}`}
      className={`group min-h-[112px] rounded-lg border p-3 text-left transition-all focus:outline-none focus:ring-2 focus:ring-blue-500 ${
        outOfStock || maxReached
          ? 'border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed'
          : 'border-gray-200 bg-white hover:border-blue-400 hover:shadow-sm active:scale-[0.99]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`rounded-md px-2 py-1 text-[10px] font-bold tracking-wide ${
          lowStock ? 'bg-orange-100 text-orange-700' : 'bg-blue-50 text-blue-700'
        }`}>
          {categoryCode}
        </span>
        <span className="text-right text-[11px] font-medium text-gray-400">
          {outOfStock ? 'Sin stock' : maxReached ? 'Máximo' : `${remaining} disp.`}
        </span>
      </div>

      <p className="mt-3 line-clamp-2 min-h-[36px] text-sm font-semibold leading-tight text-gray-800">
        {product.name}
      </p>

      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="text-lg font-bold text-blue-700">{fmt(product.price)}</span>
        {quantityInCart > 0 && (
          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-700">
            x{quantityInCart}
          </span>
        )}
      </div>
    </button>
  );
}

function CartLine({ item, onQty, onRemove }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-white p-3 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gray-800">{item.name}</p>
          <p className="mt-0.5 text-xs text-gray-400">{fmt(item.price)} c/u · Stock {item.stock}</p>
        </div>
        <button
          type="button"
          onClick={() => onRemove(item.product_id)}
          className="rounded-md px-2 py-1 text-xs font-semibold text-red-500 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-300"
        >
          Quitar
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="flex items-center rounded-lg border border-gray-200 bg-gray-50">
          <button
            type="button"
            onClick={() => onQty(item.product_id, -1)}
            className="h-9 w-9 rounded-l-lg text-lg font-bold text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-400"
            aria-label={`Restar ${item.name}`}
          >
            -
          </button>
          <span className="w-10 text-center text-sm font-bold text-gray-800">{item.quantity}</span>
          <button
            type="button"
            onClick={() => onQty(item.product_id, 1)}
            disabled={item.quantity >= item.stock}
            className="h-9 w-9 rounded-r-lg text-lg font-bold text-gray-600 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label={`Sumar ${item.name}`}
          >
            +
          </button>
        </div>
        <p className="text-base font-bold text-gray-900">{fmt(item.price * item.quantity)}</p>
      </div>
    </div>
  );
}

function SaleSummaryModal({ cart, subtotal, discount, tax, total, itemCount, customerName, paymentMethod, placing, onClose, onConfirm }) {
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef, { active: !placing, onEscape: onClose });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pos-sale-summary-title"
        tabIndex={-1}
        className="max-h-[calc(100vh-1.5rem)] w-full max-w-xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="border-b border-gray-100 px-5 py-4">
          <p className="text-xs font-bold uppercase tracking-wide text-blue-600">Revisar venta</p>
          <h3 id="pos-sale-summary-title" className="mt-1 text-xl font-black text-gray-900">Confirmación de cobro</h3>
        </div>

        <div className="max-h-[62vh] overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-semibold text-gray-400">Cliente</p>
              <p className="mt-1 truncate text-sm font-bold text-gray-800">{customerName.trim() || 'Cliente'}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-semibold text-gray-400">Pago</p>
              <p className="mt-1 text-sm font-bold text-gray-800">{PAYMENT_LABELS[paymentMethod]}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs font-semibold text-gray-400">Unidades</p>
              <p className="mt-1 text-sm font-bold text-gray-800">{itemCount}</p>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-xl border border-gray-100">
            <div className="grid min-w-[420px] grid-cols-[1fr_64px_92px] bg-gray-50 px-3 py-2 text-xs font-bold uppercase tracking-wide text-gray-400">
              <span>Producto</span>
              <span className="text-center">Cant.</span>
              <span className="text-right">Subtotal</span>
            </div>
            <div className="min-w-[420px] divide-y divide-gray-100">
              {cart.map((item) => (
                <div key={item.product_id} className="grid grid-cols-[1fr_64px_92px] items-center px-3 py-2 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-gray-800">{item.name}</p>
                    <p className="text-xs text-gray-400">{fmt(item.price)} c/u</p>
                  </div>
                  <span className="text-center font-bold text-gray-700">{item.quantity}</span>
                  <span className="text-right font-bold text-gray-900">{fmt(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-gray-900 p-4 text-white">
            <div className="space-y-1 text-sm text-gray-300">
              <div className="flex items-center justify-between"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
              {discount > 0 && <div className="flex items-center justify-between"><span>Descuento</span><span>-{fmt(discount)}</span></div>}
              <div className="flex items-center justify-between"><span>IVA</span><span>{fmt(tax)}</span></div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-sm font-semibold text-gray-300">Total final</span>
              <span className="text-2xl font-black sm:text-3xl">{fmt(total)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 border-t border-gray-100 p-4 sm:grid-cols-2 sm:p-5">
          <button
            type="button"
            onClick={onClose}
            disabled={placing}
            className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Volver a editar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={placing}
            className="flex items-center justify-center rounded-xl bg-green-600 px-4 py-3 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50"
          >
            {placing ? <Spinner size="sm" /> : 'Confirmar venta'}
          </button>
        </div>
      </div>
    </div>
  );
}

function ReceiptModal({ receipt, businessName, onNewSale, onViewOrder, onPrint }) {
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef, { active: Boolean(receipt), onEscape: onNewSale });

  if (!receipt) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pos-receipt-title"
        tabIndex={-1}
        className="max-h-[calc(100vh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        <div className="px-5 py-4">
          <div className="rounded-xl bg-green-50 px-4 py-3 text-green-800">
            <p className="text-xs font-bold uppercase tracking-wide">Venta realizada</p>
            <p id="pos-receipt-title" className="mt-1 text-sm font-semibold">Pedido #{fmtOrderId(receipt.id)}</p>
          </div>
        </div>

        <div className="px-5 pb-4">
          <div className="print-receipt rounded-xl border border-gray-200 bg-white p-4">
            <div className="text-center">
              <h3 className="text-lg font-black text-gray-900">{businessName}</h3>
              <p className="text-xs text-gray-500">Comprobante de venta</p>
            </div>

            <div className="mt-4 space-y-1 border-y border-dashed border-gray-300 py-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Pedido</span>
                <span className="font-bold text-gray-900">#{fmtOrderId(receipt.id)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Fecha</span>
                <span className="font-medium text-gray-800">{fmtDateTime(receipt.created_at)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Cliente</span>
                <span className="font-medium text-gray-800">{receipt.customer_name || 'Cliente'}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-gray-500">Pago</span>
                <span className="font-medium text-gray-800">{PAYMENT_LABELS[receipt.payment_method] || receipt.payment_method}</span>
              </div>
            </div>

            <div className="mt-3 space-y-2">
              {receipt.items.map((item) => (
                <div key={item.id || item.product_id} className="grid grid-cols-[1fr_42px_82px] gap-2 text-sm">
                  <span className="min-w-0 truncate text-gray-800">{item.product_name || item.name}</span>
                  <span className="text-center font-semibold text-gray-700">x{item.quantity}</span>
                  <span className="text-right font-semibold text-gray-900">{fmt(item.subtotal || item.price * item.quantity)}</span>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-dashed border-gray-300 pt-3">
              <div className="mb-2 space-y-1 text-sm text-gray-500">
                <div className="flex justify-between"><span>Subtotal</span><span>{fmt(receipt.subtotal || 0)}</span></div>
                {receipt.discount_amount > 0 && <div className="flex justify-between"><span>Descuento</span><span>-{fmt(receipt.discount_amount)}</span></div>}
                <div className="flex justify-between"><span>IVA</span><span>{fmt(receipt.tax_amount || 0)}</span></div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-base font-black text-gray-900">Total</span>
                <span className="text-2xl font-black text-gray-900">{fmt(receipt.total)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 border-t border-gray-100 p-5 sm:grid-cols-3">
          <button
            type="button"
            onClick={onNewSale}
            className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            Nueva venta
          </button>
          <button
            type="button"
            onClick={onViewOrder}
            className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50"
          >
            Ver pedido
          </button>
          <button
            type="button"
            onClick={onPrint}
            className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50"
          >
            Imprimir comprobante
          </button>
        </div>
      </div>
    </div>
  );
}

export default function POS() {
  const navigate = useNavigate();
  const toast = useToast();
  const { businessName, ivaRate } = useAppConfig();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [code, setCode] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [placing, setPlacing] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [discount, setDiscount] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const searchRef = useRef(null);
  const codeRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  const { loading, error: loadError, retry } = useAsync(async () => {
    const [prodRes, catRes] = await Promise.all([
      api.get('/products', { params: { limit: 200 } }),
      api.get('/products/categories'),
    ]);
    setProducts(prodRes.data.products);
    setCategories(catRes.data);
  }, [], {
    onError: () => toast.error('No se pudieron cargar los productos del POS.'),
  });

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(feedbackTimerRef.current);
  }, []);

  const cartQtyByProduct = useMemo(() => {
    return cart.reduce((acc, item) => {
      acc[item.product_id] = item.quantity;
      return acc;
    }, {});
  }, [cart]);

  const filtered = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchCat = !selectedCat || product.category_id === selectedCat;
      const codeValue = getProductCode(product).toLowerCase();
      const matchSearch = !normalizedSearch
        || product.name.toLowerCase().includes(normalizedSearch)
        || codeValue.includes(normalizedSearch);
      return matchCat && matchSearch;
    });
  }, [products, search, selectedCat]);

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountAmount = Math.max(0, Math.min(Number(discount) || 0, Math.max(subtotal - 1, 0)));
  const tax = Math.round(Math.max(subtotal - discountAmount, 0) * ivaRate);
  const total = Math.max(subtotal - discountAmount, 0) + tax;
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const showFeedback = useCallback((type, text) => {
    setFeedback({ type, text });
    if (type === 'success') toast.success(text, 2200);
    if (type === 'error') toast.error(text);
    window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 3200);
  }, []);

  const addToCart = useCallback((product) => {
    if (!product || product.stock <= 0) {
      showFeedback('error', 'Producto sin stock disponible');
      return;
    }

    const existing = cart.find((item) => item.product_id === product.id);
    if (existing?.quantity >= product.stock) {
      showFeedback('error', 'Ya alcanzaste el stock disponible');
      return;
    }

    setCart((prev) => {
      const current = prev.find((item) => item.product_id === product.id);
      if (current) {
        return prev.map((item) => (
          item.product_id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        ));
      }

      return [...prev, {
        product_id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        stock: product.stock,
      }];
    });

    showFeedback('success', `${product.name} agregado`);
  }, [cart, showFeedback]);

  const updateQty = (productId, delta) => {
    setCart((prev) => prev
      .map((item) => {
        if (item.product_id !== productId) return item;
        return { ...item, quantity: Math.max(1, Math.min(item.stock, item.quantity + delta)) };
      }));
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setConfirming(false);
    setReceipt(null);
    setDiscount('');
    showFeedback('success', 'Carrito limpiado');
  };

  const handleCodeSubmit = (event) => {
    event.preventDefault();
    const normalized = code.trim().toLowerCase();
    if (!normalized) return;

    const match = products.find((product) => (
      getProductCode(product).toLowerCase() === normalized
      || product.id.toLowerCase() === normalized
    ));

    if (!match) {
      showFeedback('error', `No se encontró código ${code}`);
      return;
    }

    addToCart(match);
    setCode('');
    codeRef.current?.focus();
  };

  const placeOrder = async () => {
    if (!cart.length || placing) return;
    setPlacing(true);
    setFeedback(null);
    const saleItems = cart.map((item) => ({ ...item, subtotal: item.price * item.quantity }));
    const saleTotal = total;
    const saleCustomerName = customerName.trim() || 'Cliente';
    const salePaymentMethod = paymentMethod;

    try {
      const { data } = await api.post('/orders', {
        items: cart.map((item) => ({ product_id: item.product_id, quantity: item.quantity })),
        customer_name: saleCustomerName,
        payment_method: salePaymentMethod,
        discount_amount: discountAmount,
      });
      setReceipt({
        id: data.id,
        created_at: data.created_at || new Date().toISOString(),
        customer_name: data.customer_name || saleCustomerName,
        payment_method: data.payment_method || salePaymentMethod,
        subtotal: data.subtotal ?? subtotal,
        discount_amount: data.discount_amount ?? discountAmount,
        tax_amount: data.tax_amount ?? tax,
        total: data.total ?? saleTotal,
        items: data.items?.length ? data.items : saleItems,
      });
      setCart([]);
      setCustomerName('');
      setDiscount('');
      setConfirming(false);
      showFeedback('success', `Venta confirmada por ${fmt(saleTotal)}`);
      await retry().catch(() => {});
      searchRef.current?.focus();
    } catch (err) {
      showFeedback('error', err.response?.data?.error || 'No pudimos procesar la venta.');
    } finally {
      setPlacing(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target;
      const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);

      if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (event.key === 'F2') {
        event.preventDefault();
        codeRef.current?.focus();
      }

      if (event.key === 'F9') {
        event.preventDefault();
        if (receipt) window.print();
        else if (confirming) placeOrder();
        else if (cart.length) setConfirming(true);
      }

      if (event.key === 'Escape') {
        if (receipt) setReceipt(null);
        else if (confirming) setConfirming(false);
        else if (search) setSearch('');
      }

      if (event.key === 'Enter' && !isTyping && filtered.length > 0) {
        event.preventDefault();
        addToCart(filtered[0]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addToCart, cart.length, confirming, filtered, receipt, search]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 lg:h-screen">
      <header className="shrink-0 border-b border-gray-200 bg-white px-3 py-3 shadow-sm sm:px-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div>
              <h2 className="text-lg font-bold text-gray-900 sm:text-xl">{businessName} · Punto de Venta</h2>
              <p className="text-xs text-gray-400">Atajos: / buscar · F2 código · F9 cobrar · Esc limpiar</p>
            </div>
          </div>

          <div className="grid flex-1 grid-cols-1 gap-2 md:grid-cols-[minmax(280px,1fr)_260px] xl:max-w-3xl">
            <div className="relative">
              <input
                ref={searchRef}
                className="h-11 w-full rounded-lg border border-gray-300 bg-gray-50 px-4 pr-20 text-sm font-medium focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-200"
                aria-label="Buscar producto por nombre o código"
                placeholder="Buscar producto por nombre o código..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && filtered.length > 0) {
                    event.preventDefault();
                    addToCart(filtered[0]);
                  }
                }}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md px-2 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-100"
                >
                  Limpiar
                </button>
              )}
            </div>

            <form onSubmit={handleCodeSubmit} className="flex h-11 overflow-hidden rounded-lg border border-gray-300 bg-white focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200">
              <input
                ref={codeRef}
                className="min-w-0 flex-1 px-3 text-sm focus:outline-none"
                aria-label="Escáner o código manual"
                placeholder="Escáner / código"
                value={code}
                onChange={(event) => setCode(event.target.value)}
              />
              <button type="submit" className="bg-gray-900 px-3 text-xs font-bold text-white hover:bg-gray-800">
                Agregar
              </button>
            </form>
          </div>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCat('')}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
              !selectedCat ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Todos
          </button>
          {categories.map((category) => (
            <button
              type="button"
              key={category.id}
              onClick={() => setSelectedCat(category.id)}
              className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                selectedCat === category.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {category.name}
            </button>
          ))}
        </div>
      </header>

      {feedback && (
        <div className={`fixed left-1/2 top-4 z-[60] -translate-x-1/2 rounded-lg px-4 py-2 text-sm font-semibold shadow-lg ${
          feedback.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white'
        }`}>
          {feedback.text}
        </div>
      )}

      <div className="grid flex-1 grid-cols-1 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]">
        <main className="p-3 sm:p-4 lg:min-h-0 lg:overflow-y-auto">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-semibold text-gray-700">
              {filtered.length} productos disponibles
            </p>
            {selectedCat && (
              <button type="button" onClick={() => setSelectedCat('')} className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                Quitar filtro
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex h-full min-h-[420px] items-center justify-center">
              <Spinner size="lg" />
            </div>
          ) : loadError ? (
            <Alert variant="error">
              <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span>No se pudo cargar el listado de productos.</span>
                <button type="button" onClick={() => retry().catch(() => {})} className="btn-secondary w-fit">Reintentar</button>
              </div>
            </Alert>
          ) : filtered.length === 0 ? (
            <div className="flex min-h-[420px] items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white text-center">
              <div>
                <p className="text-lg font-bold text-gray-700">No hay productos para mostrar</p>
                <p className="mt-1 text-sm text-gray-400">Probá con otra búsqueda o categoría.</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 xl:grid-cols-4 2xl:grid-cols-5">
              {filtered.map((product) => (
                <ProductTile
                  key={product.id}
                  product={product}
                  quantityInCart={cartQtyByProduct[product.id] || 0}
                  onAdd={addToCart}
                />
              ))}
            </div>
          )}
        </main>

        <aside className="order-first flex flex-col border-t border-gray-200 bg-gray-50 lg:order-none lg:min-h-0 lg:border-l lg:border-t-0">
          <div className="border-b border-gray-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Venta actual</h3>
                <p className="text-xs text-gray-400">{itemCount} unidades · {cart.length} productos</p>
              </div>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-100"
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 p-3 lg:min-h-0 lg:overflow-y-auto">
            {cart.length === 0 ? (
              <div className="flex h-full min-h-[140px] items-center justify-center rounded-xl border border-dashed border-gray-300 bg-white text-center lg:min-h-[260px]">
                <div>
                  <p className="text-base font-bold text-gray-700">Carrito vacío</p>
                  <p className="mt-1 max-w-[220px] text-sm text-gray-400">Buscá un producto y agregalo con un click o escaneando su código.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {cart.map((item) => (
                  <CartLine
                    key={item.product_id}
                    item={item}
                    onQty={updateQty}
                    onRemove={removeFromCart}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-gray-200 bg-white p-4">
            <div className="mb-3 grid grid-cols-1 gap-2">
              <input
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                aria-label="Cliente opcional"
                placeholder="Cliente opcional"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
              />
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
                  <button
                    type="button"
                    key={value}
                    onClick={() => setPaymentMethod(value)}
                    aria-pressed={paymentMethod === value}
                    className={`rounded-lg border px-2 py-2 text-xs font-bold transition-colors ${
                      paymentMethod === value
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <input
                className="h-10 rounded-lg border border-gray-300 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                aria-label="Descuento manual"
                placeholder="Descuento manual"
                type="number"
                min="0"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
              />
            </div>

            <div className="mb-3 rounded-xl bg-gray-900 p-4 text-white">
              <div className="mb-2 space-y-1 text-xs text-gray-300">
                <div className="flex justify-between"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
                {discountAmount > 0 && <div className="flex justify-between"><span>Descuento</span><span>-{fmt(discountAmount)}</span></div>}
                <div className="flex justify-between"><span>IVA</span><span>{fmt(tax)}</span></div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-300">Total a cobrar</span>
                <span className="text-2xl font-black tracking-tight sm:text-3xl">{fmt(total)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setConfirming(true)}
              disabled={!cart.length || placing}
              className="flex w-full items-center justify-center rounded-xl bg-green-600 px-4 py-3 text-base font-bold text-white transition-colors hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-green-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cobrar venta
            </button>
          </div>
        </aside>
      </div>

      {confirming && cart.length > 0 && (
        <SaleSummaryModal
          cart={cart}
          subtotal={subtotal}
          discount={discountAmount}
          tax={tax}
          total={total}
          itemCount={itemCount}
          customerName={customerName}
          paymentMethod={paymentMethod}
          placing={placing}
          onClose={() => setConfirming(false)}
          onConfirm={placeOrder}
        />
      )}

      <ReceiptModal
        receipt={receipt}
        businessName={businessName}
        onNewSale={() => {
          setReceipt(null);
          setSearch('');
          searchRef.current?.focus();
        }}
        onViewOrder={() => navigate('/admin/orders', { state: { orderId: receipt?.id } })}
        onPrint={() => window.print()}
      />
    </div>
  );
}

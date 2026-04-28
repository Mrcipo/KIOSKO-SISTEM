import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  MoreVertical,
  Pencil,
  Plus,
  Search,
  ToggleLeft,
  Upload,
} from 'lucide-react';
import api from '../api/client';
import { fmt } from '../lib/fmt';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { Modal, PageHeader, Alert, DataTable, Pagination, Input, Select, ConfirmDialog, EmptyState } from '../components/ui';
import Spinner from '../components/Spinner';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  stock: '',
  min_stock: '5',
  category_id: '',
  image_url: '',
};

const PAGE_SIZE = 15;

const STOCK_FILTERS = {
  all: 'Todos',
  ok: 'Stock OK',
  low: 'Stock bajo',
  out: 'Sin stock',
};

const SORT_LABELS = {
  name: 'Nombre',
  category_name: 'Categoría',
  price: 'Precio',
  stock: 'Stock',
  min_stock: 'Mín.',
  active: 'Estado',
};

function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

function normalizeNumber(value, fallback = 0) {
  if (value === '' || value === null || value === undefined) return fallback;
  return Number(value);
}

function SortButton({ field, label, sort, onSort, align = 'left' }) {
  const active = sort.field === field;
  const Icon = active && sort.direction === 'asc' ? ArrowUp : ArrowDown;

  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      aria-label={`Ordenar por ${label}`}
      className={`inline-flex w-full items-center gap-1 text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-900 ${
        align === 'right' ? 'justify-end' : ''
      }`}
    >
      {label}
      <Icon size={12} className={active ? 'text-blue-600' : 'text-slate-300'} />
    </button>
  );
}

function ProductImagePreview({ url, name }) {
  if (!url) {
    return (
      <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-300">
        <ImageIcon size={24} />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
      <img
        src={url}
        alt={name || 'Preview del producto'}
        className="h-24 w-full object-cover"
        onError={(event) => {
          event.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );
}

function ActionsMenu({ product, open, onToggle, onEdit, onDeactivate }) {
  return (
    <div className="relative flex justify-end">
      <button
        type="button"
        onClick={onToggle}
        className="btn-ghost px-2 py-1.5"
        aria-label={`Acciones para ${product.name}`}
      >
        <MoreVertical size={16} />
      </button>

      {open && (
        <div className="absolute right-0 top-9 z-20 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg" role="menu">
          <button
            type="button"
            onClick={onEdit}
            role="menuitem"
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            <Pencil size={14} /> Editar
          </button>
          <button
            type="button"
            onClick={onDeactivate}
            role="menuitem"
            className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm ${product.active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-700 hover:bg-emerald-50'}`}
          >
            <ToggleLeft size={14} /> {product.active ? 'Desactivar' : 'Reactivar'}
          </button>
        </div>
      )}
    </div>
  );
}

function ProductMobileCard({ product, menuOpen, setMenuOpen, openEdit, onToggleActive }) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
      <div className="flex items-start gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
          {product.image_url ? (
            <img src={product.image_url} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon size={17} className="text-slate-300" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-bold leading-tight text-slate-900">{product.name}</p>
          <p className="mt-1 text-xs text-slate-400">{product.category_name || 'Sin categoría'}</p>
        </div>
        <ActionsMenu
          product={product}
          open={menuOpen === product.id}
          onToggle={(event) => {
            event.stopPropagation();
            setMenuOpen((current) => (current === product.id ? null : product.id));
          }}
          onEdit={() => openEdit(product)}
          onDeactivate={() => onToggleActive(product)}
        />
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-lg bg-blue-50 p-2">
          <p className="text-[11px] font-semibold text-blue-500">Precio</p>
          <p className="mt-0.5 text-sm font-black text-blue-700">{fmt(product.price)}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-2">
          <p className="text-[11px] font-semibold text-slate-400">Stock</p>
          <p className="mt-0.5 text-sm font-black text-slate-800">{product.stock}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-2">
          <p className="text-[11px] font-semibold text-slate-400">Mín.</p>
          <p className="mt-0.5 text-sm font-black text-slate-800">{product.min_stock}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <span className={product.stock <= 0 ? 'badge-red' : product.stock <= product.min_stock ? 'badge-orange' : 'badge-green'}>
          {product.stock <= 0 ? 'Sin stock' : product.stock <= product.min_stock ? 'Stock bajo' : 'Stock OK'}
        </span>
        <span className={product.active ? 'badge-green' : 'badge-gray'}>{product.active ? 'Activo' : 'Inactivo'}</span>
      </div>
    </article>
  );
}

export default function Products() {
  const toast = useToast();

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [editingCategory, setEditingCategory] = useState(null);
  const [savingCategory, setSavingCategory] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [page, setPage] = useState(1);
  const [serverPages, setServerPages] = useState(1);
  const [totalProducts, setTotalProducts] = useState(0);
  const [confirmToggle, setConfirmToggle] = useState(null);
  const [menuOpen, setMenuOpen] = useState(null);
  const [sort, setSort] = useState({ field: 'name', direction: 'asc' });

  const debouncedSearch = useDebouncedValue(search);

  const { loading, error, retry } = useAsync(async () => {
    const [pRes, cRes] = await Promise.all([
      api.get('/products', {
        params: {
          search: debouncedSearch || undefined,
          category: categoryFilter || undefined,
          active: statusFilter === 'inactive' ? '0' : statusFilter === 'all' ? 'all' : '1',
          page,
          limit: PAGE_SIZE,
        },
      }),
      api.get('/products/categories', { params: { active: 'all' } }),
    ]);
    setProducts(pRes.data.products);
    setServerPages(pRes.data.pages || 1);
    setTotalProducts(pRes.data.total || pRes.data.products.length);
    setCategories(cRes.data);
  }, [debouncedSearch, categoryFilter, statusFilter, page], {
    onError: () => toast.error('No se pudieron cargar los productos.'),
  });

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryFilter, stockFilter, statusFilter]);

  useEffect(() => {
    const close = () => setMenuOpen(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, []);

  const sortedAndFiltered = useMemo(() => {
    const visible = products.filter((product) => {
      if (stockFilter === 'ok') return product.stock > product.min_stock;
      if (stockFilter === 'low') return product.stock > 0 && product.stock <= product.min_stock;
      if (stockFilter === 'out') return product.stock <= 0;
      return true;
    });

    return [...visible].sort((a, b) => {
      const aValue = a[sort.field] ?? '';
      const bValue = b[sort.field] ?? '';
      const direction = sort.direction === 'asc' ? 1 : -1;

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return (aValue - bValue) * direction;
      }

      return String(aValue).localeCompare(String(bValue), 'es', { sensitivity: 'base' }) * direction;
    });
  }, [products, sort, stockFilter]);

  const pages = stockFilter === 'all' ? serverPages : Math.max(1, Math.ceil(sortedAndFiltered.length / PAGE_SIZE));
  const pagedProducts = stockFilter === 'all' ? sortedAndFiltered : sortedAndFiltered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const lowStockCount = products.filter((product) => product.stock > 0 && product.stock <= product.min_stock).length;
  const outOfStockCount = products.filter((product) => product.stock <= 0).length;

  const columns = [
    {
      label: <SortButton field="name" label="Nombre" sort={sort} onSort={handleSort} />,
    },
    {
      label: <SortButton field="category_name" label="Categoría" sort={sort} onSort={handleSort} />,
    },
    {
      label: <SortButton field="price" label="Precio" sort={sort} onSort={handleSort} align="right" />,
      align: 'right',
    },
    {
      label: <SortButton field="stock" label="Stock" sort={sort} onSort={handleSort} align="center" />,
      align: 'center',
    },
    {
      label: <SortButton field="min_stock" label="Mín." sort={sort} onSort={handleSort} align="center" />,
      align: 'center',
    },
    {
      label: <SortButton field="active" label="Estado" sort={sort} onSort={handleSort} align="center" />,
      align: 'center',
    },
    { label: '', align: 'right' },
  ];

  function handleSort(field) {
    setSort((current) => ({
      field,
      direction: current.field === field && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  }

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setShowModal(true);
  };

  const openEdit = (product) => {
    setEditing(product);
    setForm({
      name: product.name,
      description: product.description || '',
      price: product.price,
      stock: product.stock,
      min_stock: product.min_stock,
      category_id: product.category_id || '',
      image_url: product.image_url || '',
    });
    setFormError('');
    setShowModal(true);
    setMenuOpen(null);
  };

  const set = (field) => (event) => setForm((current) => ({ ...current, [field]: event.target.value }));

  const validateForm = () => {
    const price = normalizeNumber(form.price);
    const stock = normalizeNumber(form.stock);
    const minStock = normalizeNumber(form.min_stock, 5);

    if (!form.name.trim()) return 'El nombre del producto es obligatorio.';
    if (form.price === '' || Number.isNaN(price) || price <= 0) return 'El precio debe ser mayor a 0.';
    if (!Number.isInteger(stock) || stock < 0) return 'El stock debe ser un número entero igual o mayor a 0.';
    if (!Number.isInteger(minStock) || minStock < 0) return 'El stock mínimo debe ser un número entero igual o mayor a 0.';
    if (form.image_url && !/^(https?:\/\/|\/uploads\/).+/i.test(form.image_url.trim())) return 'La imagen debe ser una URL válida o una imagen subida.';
    return '';
  };

  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append('image', file);
    try {
      const { data } = await api.post('/products/upload-image', body);
      setForm((current) => ({ ...current, image_url: data.image_url }));
      toast.success('Imagen subida');
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos subir la imagen.');
    } finally {
      event.target.value = '';
    }
  };

  const handleSave = async () => {
    const validationError = validateForm();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    setFormError('');

    const payload = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim() || null,
      image_url: form.image_url.trim() || null,
      category_id: form.category_id || null,
      price: normalizeNumber(form.price),
      stock: normalizeNumber(form.stock),
      min_stock: normalizeNumber(form.min_stock, 5),
      active: editing?.active ?? 1,
    };

    try {
      if (editing) await api.put(`/products/${editing.id}`, payload);
      else await api.post('/products', payload);
      setShowModal(false);
      toast.success(editing ? 'Producto actualizado' : 'Producto creado');
      retry();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos guardar el producto.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (product) => {
    try {
      await api.delete(`/products/${product.id}`);
      toast.success('Producto desactivado');
      retry();
    } catch {
      toast.error('No pudimos desactivar el producto.');
    }
  };

  const handleReactivate = async (product) => {
    try {
      await api.patch(`/products/${product.id}/reactivate`);
      toast.success('Producto reactivado');
      retry();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos reactivar el producto.');
    }
  };

  const saveCategory = async () => {
    if (!categoryForm.name.trim()) {
      toast.error('Ingresá el nombre de la categoría.');
      return;
    }
    setSavingCategory(true);
    try {
      if (editingCategory) await api.put(`/products/categories/${editingCategory.id}`, categoryForm);
      else await api.post('/products/categories', categoryForm);
      toast.success(editingCategory ? 'Categoría actualizada' : 'Categoría creada');
      setCategoryForm({ name: '', description: '' });
      setEditingCategory(null);
      retry();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos guardar la categoría.');
    } finally {
      setSavingCategory(false);
    }
  };

  const deactivateCategory = async (category) => {
    try {
      await api.delete(`/products/categories/${category.id}`);
      toast.success('Categoría desactivada');
      retry();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos desactivar la categoría.');
    }
  };

  const reactivateCategory = async (category) => {
    try {
      await api.put(`/products/categories/${category.id}`, {
        name: category.name,
        description: category.description || '',
        active: 1,
      });
      toast.success('Categoría reactivada');
      retry();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos reactivar la categoría.');
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <EmptyState icon={AlertCircle} title="No pudimos cargar los productos" desc="Revisá la conexión e intentá nuevamente.">
          <button onClick={() => retry().catch(() => {})} className="btn-secondary mt-4">Reintentar</button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-4 sm:px-6 sm:py-6">
      <PageHeader
        title="Productos"
        subtitle={`${totalProducts} productos · ${sortedAndFiltered.length} visibles · ${lowStockCount} con stock bajo · ${outOfStockCount} sin stock`}
        action={
          <button type="button" onClick={openCreate} className="btn-primary w-full sm:w-auto">
            <Plus size={15} strokeWidth={2.5} /> Nuevo producto
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-card lg:grid-cols-[minmax(260px,1fr)_220px_180px_190px]">
        <Input
          icon={Search}
          placeholder="Buscar por nombre..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <Select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
          <option value="">Todas las categorías</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </Select>

        <Select value={stockFilter} onChange={(event) => setStockFilter(event.target.value)}>
          {Object.entries(STOCK_FILTERS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </Select>

        <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
          <option value="all">Todos</option>
        </Select>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-card lg:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-3">
          <h2 className="section-title mb-0">Categorías</h2>
          <input className="input" placeholder="Nombre de categoría" value={categoryForm.name} onChange={(event) => setCategoryForm((current) => ({ ...current, name: event.target.value }))} />
          <input className="input" placeholder="Descripción opcional" value={categoryForm.description} onChange={(event) => setCategoryForm((current) => ({ ...current, description: event.target.value }))} />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={savingCategory} onClick={saveCategory} className="btn-primary text-xs">
              {savingCategory ? 'Guardando...' : editingCategory ? 'Actualizar' : 'Crear categoría'}
            </button>
            <button type="button" onClick={() => { setEditingCategory(null); setCategoryForm({ name: '', description: '' }); }} className="btn-secondary text-xs">Limpiar</button>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
          {categories.map((category) => (
            <div key={category.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">{category.name}</p>
                  <p className="text-xs text-slate-400">{category.product_count || 0} productos</p>
                </div>
                <span className={category.active ? 'badge-green' : 'badge-gray'}>{category.active ? 'Activa' : 'Inactiva'}</span>
              </div>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => { setEditingCategory(category); setCategoryForm({ name: category.name, description: category.description || '' }); }} className="btn-secondary px-2 py-1 text-xs">Editar</button>
                {category.active ? (
                  <button type="button" onClick={() => deactivateCategory(category)} className="btn-danger px-2 py-1 text-xs">Desactivar</button>
                ) : (
                  <button type="button" onClick={() => reactivateCategory(category)} className="btn-secondary px-2 py-1 text-xs">Reactivar</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={pagedProducts}
        loading={loading}
        emptyIcon={AlertCircle}
        emptyTitle="Sin productos"
        emptyDesc="Ajustá los filtros o creá un nuevo producto."
        renderCard={(product) => (
          <ProductMobileCard
            key={product.id}
            product={product}
            menuOpen={menuOpen}
            setMenuOpen={setMenuOpen}
            openEdit={openEdit}
            onToggleActive={(product) => {
              if (product.active) setConfirmToggle(product);
              else handleReactivate(product);
              setMenuOpen(null);
            }}
          />
        )}
        renderRow={(product) => (
          <tr key={product.id} className="table-tr">
            <td className="table-td">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  {product.image_url ? (
                    <img src={product.image_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImageIcon size={16} className="text-slate-300" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{product.name}</p>
                  {product.description && <p className="truncate text-xs text-slate-400">{product.description}</p>}
                </div>
              </div>
            </td>
            <td className="table-td text-slate-500">{product.category_name || <span className="text-slate-300">Sin categoría</span>}</td>
            <td className="table-td text-right font-semibold text-blue-600">{fmt(product.price)}</td>
            <td className="table-td text-center">
              <span className={product.stock <= 0 ? 'badge-red' : product.stock <= product.min_stock ? 'badge-orange' : 'badge-green'}>
                {product.stock}
              </span>
            </td>
            <td className="table-td text-center text-slate-400">{product.min_stock}</td>
            <td className="table-td text-center">
              <span className={product.active ? 'badge-green' : 'badge-gray'}>{product.active ? 'Activo' : 'Inactivo'}</span>
            </td>
            <td className="table-td" onClick={(event) => event.stopPropagation()}>
              <ActionsMenu
                product={product}
                open={menuOpen === product.id}
                onToggle={(event) => {
                  event.stopPropagation();
                  setMenuOpen((current) => (current === product.id ? null : product.id));
                }}
                onEdit={() => openEdit(product)}
                onDeactivate={() => {
                  if (product.active) setConfirmToggle(product);
                  else handleReactivate(product);
                  setMenuOpen(null);
                }}
              />
            </td>
          </tr>
        )}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-slate-400">
          Orden: {SORT_LABELS[sort.field]} {sort.direction === 'asc' ? 'ascendente' : 'descendente'}
        </p>
        <Pagination page={page} pages={pages} onChange={setPage} />
      </div>

      {showModal && (
        <Modal
          title={editing ? 'Editar producto' : 'Nuevo producto'}
          subtitle={editing ? 'Actualizá la información comercial y de inventario.' : 'Creá un producto activo para vender en tienda y POS.'}
          maxWidth="max-w-2xl"
          onClose={() => setShowModal(false)}
        >
          <div className="grid grid-cols-1 gap-5 md:grid-cols-[minmax(0,1fr)_180px]">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="product-name">Nombre *</label>
                <input id="product-name" className="input" value={form.name} onChange={set('name')} placeholder="Nombre del producto" autoFocus />
              </div>
              <div>
                <label className="label" htmlFor="product-price">Precio CLP *</label>
                <input id="product-price" type="number" className="input" value={form.price} onChange={set('price')} placeholder="0" min="1" step="1" />
              </div>
              <div>
                <label className="label" htmlFor="product-category">Categoría</label>
                <Select id="product-category" value={form.category_id} onChange={set('category_id')}>
                  <option value="">Sin categoría</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </Select>
              </div>
              <div>
                <label className="label" htmlFor="product-stock">Stock</label>
                <input id="product-stock" type="number" className="input" value={form.stock} onChange={set('stock')} placeholder="0" min="0" step="1" />
              </div>
              <div>
                <label className="label" htmlFor="product-min-stock">Stock mínimo</label>
                <input id="product-min-stock" type="number" className="input" value={form.min_stock} onChange={set('min_stock')} placeholder="5" min="0" step="1" />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="product-image-url">URL de imagen</label>
                <input id="product-image-url" className="input" value={form.image_url} onChange={set('image_url')} placeholder="https://..." />
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="product-image-file">Subir imagen</label>
                <label className="btn-secondary w-full cursor-pointer">
                  <Upload size={15} /> Elegir archivo
                  <input id="product-image-file" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={handleImageUpload} />
                </label>
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="product-description">Descripción</label>
                <textarea
                  id="product-description"
                  className="input min-h-[82px] resize-none"
                  value={form.description}
                  onChange={set('description')}
                  placeholder="Descripción breve para tienda o administración"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="label">Preview</label>
                <ProductImagePreview url={form.image_url.trim()} name={form.name} />
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                <p className="font-semibold text-slate-700">Control de stock</p>
                <p className="mt-1">Stock bajo se marca cuando el stock actual es menor o igual al mínimo.</p>
              </div>
            </div>
          </div>

          {formError && <Alert variant="error" className="text-xs">{formError}</Alert>}

          <div className="flex flex-col gap-3 pt-1 sm:flex-row">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancelar</button>
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary flex-1">
              {saving && <Spinner size="sm" />}
              {saving ? 'Guardando...' : 'Guardar producto'}
            </button>
          </div>
        </Modal>
      )}

      {confirmToggle && (
        <ConfirmDialog
          title="Desactivar producto"
          message={`"${confirmToggle.name}" dejará de aparecer en catálogo, POS y tienda. Podrás recuperarlo desde el filtro de inactivos.`}
          confirmLabel="Desactivar"
          variant="danger"
          onConfirm={() => {
            handleDeactivate(confirmToggle);
            setConfirmToggle(null);
          }}
          onCancel={() => setConfirmToggle(null)}
        />
      )}
    </div>
  );
}

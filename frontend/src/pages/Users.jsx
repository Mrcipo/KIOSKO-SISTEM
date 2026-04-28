import { useMemo, useState } from 'react';
import { AlertCircle, ShieldCheck, ToggleLeft, UserRound } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { fmtDateTime } from '../lib/fmt';
import { ConfirmDialog, DataTable, EmptyState, Input, PageHeader } from '../components/ui';
import { useAsync } from '../hooks/useAsync';

const COLUMNS = ['Usuario', 'Email', 'Rol', 'Estado', 'Creado', ''];

export default function Users() {
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [confirmUser, setConfirmUser] = useState(null);

  const { loading, error, retry } = useAsync(async () => {
    const { data } = await api.get('/auth/users');
    setUsers(data);
  }, [], {
    onError: () => toast.error('No se pudieron cargar los usuarios.'),
  });

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return users;
    return users.filter((item) => (
      item.name?.toLowerCase().includes(query)
      || item.email?.toLowerCase().includes(query)
      || item.role?.toLowerCase().includes(query)
    ));
  }, [search, users]);

  const toggleUser = async () => {
    try {
      await api.patch(`/auth/users/${confirmUser.id}/toggle`);
      toast.success(confirmUser.active ? 'Usuario desactivado' : 'Usuario activado');
      setConfirmUser(null);
      retry();
    } catch (err) {
      toast.error(err.response?.data?.error || 'No pudimos cambiar el estado del usuario.');
    }
  };

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 sm:py-6">
        <EmptyState icon={AlertCircle} title="No pudimos cargar los usuarios" desc="Revisá la conexión e intentá nuevamente.">
          <button type="button" onClick={() => retry().catch(() => {})} className="btn-secondary mt-4">Reintentar</button>
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-4 sm:px-6 sm:py-6">
      <PageHeader title="Usuarios" subtitle={`${filtered.length} usuarios visibles`} />

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
        <Input icon={UserRound} placeholder="Buscar por nombre, email o rol..." value={search} onChange={(event) => setSearch(event.target.value)} />
      </div>

      <DataTable
        columns={COLUMNS}
        rows={filtered}
        loading={loading}
        emptyIcon={UserRound}
        emptyTitle="Sin usuarios"
        emptyDesc="No hay usuarios que coincidan con la búsqueda."
        renderCard={(item) => (
          <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold text-slate-900">{item.name}</p>
                <p className="truncate text-xs text-slate-400">{item.email}</p>
              </div>
              <span className={item.active ? 'badge-green' : 'badge-gray'}>{item.active ? 'Activo' : 'Inactivo'}</span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className={item.role === 'admin' ? 'badge-blue' : 'badge-gray'}>{item.role === 'admin' ? 'Admin' : 'Cliente'}</span>
              <button
                type="button"
                disabled={item.id === currentUser?.id}
                onClick={() => setConfirmUser(item)}
                className="btn-secondary px-2 py-1 text-xs"
              >
                <ToggleLeft size={13} /> {item.active ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          </article>
        )}
        renderRow={(item) => (
          <tr key={item.id} className="table-tr">
            <td className="table-td font-semibold text-slate-900">{item.name}</td>
            <td className="table-td text-slate-500">{item.email}</td>
            <td className="table-td"><span className={item.role === 'admin' ? 'badge-blue' : 'badge-gray'}><ShieldCheck size={12} /> {item.role === 'admin' ? 'Admin' : 'Cliente'}</span></td>
            <td className="table-td"><span className={item.active ? 'badge-green' : 'badge-gray'}>{item.active ? 'Activo' : 'Inactivo'}</span></td>
            <td className="table-td text-xs text-slate-400">{fmtDateTime(item.created_at)}</td>
            <td className="table-td text-right">
              <button
                type="button"
                disabled={item.id === currentUser?.id}
                onClick={() => setConfirmUser(item)}
                className="btn-secondary px-2 py-1 text-xs"
              >
                <ToggleLeft size={13} /> {item.active ? 'Desactivar' : 'Activar'}
              </button>
            </td>
          </tr>
        )}
      />

      {confirmUser && (
        <ConfirmDialog
          title={confirmUser.active ? 'Desactivar usuario' : 'Activar usuario'}
          message={`¿Querés ${confirmUser.active ? 'desactivar' : 'activar'} a ${confirmUser.name}?`}
          confirmLabel={confirmUser.active ? 'Desactivar' : 'Activar'}
          variant={confirmUser.active ? 'danger' : 'primary'}
          onConfirm={toggleUser}
          onCancel={() => setConfirmUser(null)}
        />
      )}
    </div>
  );
}

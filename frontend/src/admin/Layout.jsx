import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, ClipboardList, Warehouse, LogOut, ExternalLink, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard',   Icon: LayoutDashboard },
  { to: '/admin/products',  label: 'Productos',    Icon: Package },
  { to: '/admin/orders',    label: 'Pedidos',      Icon: ClipboardList },
  { to: '/admin/stock',     label: 'Inventario',   Icon: Warehouse },
  { to: '/admin/users',     label: 'Usuarios',     Icon: Users },
];

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const { businessName } = useAppConfig();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/admin/login'); };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside className="fixed inset-x-0 bottom-0 z-30 flex h-16 border-t border-slate-800 bg-slate-900 lg:inset-x-auto lg:inset-y-0 lg:left-0 lg:h-auto lg:w-56 lg:flex-col lg:border-t-0">
        {/* Logo */}
        <div className="hidden border-b border-slate-800 px-4 py-5 lg:block">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-0.5">{businessName}</p>
          <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
          <span className="badge-blue text-xs mt-1.5 inline-flex">Admin</span>
        </div>

        {/* Nav */}
        <nav className="grid flex-1 grid-cols-5 gap-1 px-2 py-2 lg:block lg:space-y-0.5 lg:px-3 lg:py-4">
          {NAV.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `${isActive ? 'nav-item-active' : 'nav-item-idle'} flex-col justify-center gap-1 px-1 py-2 text-[11px] lg:flex-row lg:justify-start lg:gap-2.5 lg:px-3 lg:py-2 lg:text-sm`}
            >
              <Icon size={16} strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-14 flex-col items-center justify-center gap-1 border-l border-slate-800 px-1 py-2 text-[11px] font-medium text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
        >
          <LogOut size={16} strokeWidth={2} />
          Salir
        </button>

        {/* Footer */}
        <div className="hidden border-t border-slate-800 px-3 py-4 lg:block lg:space-y-0.5">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="nav-item-idle w-full flex"
          >
            <ExternalLink size={16} strokeWidth={2} />
            Ver tienda
          </a>
          <button onClick={handleLogout} className="nav-item-idle w-full">
            <LogOut size={16} strokeWidth={2} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Content */}
      <main className="min-h-screen flex-1 overflow-auto pb-20 lg:ml-56 lg:pb-0">
        {children}
      </main>
    </div>
  );
}

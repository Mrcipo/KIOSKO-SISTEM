import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, ShieldCheck, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { Alert, Button, Input } from '../components/ui';

function validate({ email, password }) {
  if (!email.trim()) return 'Ingresá el email administrador.';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Ingresá un email válido.';
  if (!password) return 'Ingresá tu contraseña.';
  return '';
}

export default function AdminLogin() {
  const { login, logout, sessionMessage, clearSessionMessage } = useAuth();
  const { businessName } = useAppConfig();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setError('');
    clearSessionMessage();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validation = validate(form);
    if (validation) {
      setError(validation);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const user = await login(form.email, form.password);
      if (user.role !== 'admin') {
        logout();
        setError('Esta cuenta no tiene permisos de administrador.');
        return;
      }
      const target = location.state?.from?.pathname?.startsWith('/admin')
        ? location.state.from.pathname
        : '/admin/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Email o contraseña incorrectos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 px-4 py-8 text-white">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl items-center gap-8 lg:grid-cols-[1fr_420px]">
        <section className="hidden lg:block">
          <div className="inline-flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900 px-3 py-1 text-xs font-bold text-blue-300">
            <ShieldCheck size={14} /> Área segura
          </div>
          <h1 className="mt-5 max-w-xl text-4xl font-black tracking-tight">Administración de {businessName}</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-slate-400">
            Accedé al panel para gestionar ventas, productos, inventario, pedidos y métricas operativas.
          </p>
        </section>

        <section className="w-full rounded-3xl border border-slate-800 bg-slate-900/80 p-6 shadow-2xl backdrop-blur">
          <div className="mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-600">
              <Lock size={22} />
            </div>
            <h2 className="mt-4 text-2xl font-black">Ingresar al panel</h2>
            <p className="mt-1 text-sm text-slate-500">Usá tus credenciales administrativas.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-400">Email</label>
              <Input icon={Mail} dark type="email" placeholder="admin@kiosko.com" value={form.email} onChange={set('email')} autoFocus />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-slate-400">Contraseña</label>
              <Input icon={Lock} dark type="password" placeholder="Tu contraseña" value={form.password} onChange={set('password')} />
            </div>

            {sessionMessage && <Alert variant="warning" className="text-xs">{sessionMessage}</Alert>}
            {error && <Alert variant="error" className="text-xs">{error}</Alert>}

            <Button type="submit" loading={loading} loadingText="Verificando..." className="w-full py-3">
              <ArrowRight size={16} /> Ingresar
            </Button>
          </form>

          <div className="mt-5 border-t border-slate-800 pt-4 text-center">
            <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-300">
              <Store size={14} /> Volver a la tienda
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Lock, Mail, ShieldCheck, Store, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAppConfig } from '../context/AppConfigContext';
import { Alert, Button, Input } from '../components/ui';

function validate({ email, password }) {
  if (!email.trim()) return 'Ingresá tu email.';
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Ingresá un email válido.';
  if (!password) return 'Ingresá tu contraseña.';
  return '';
}

export default function StoreLogin() {
  const { login, sessionMessage, clearSessionMessage } = useAuth();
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
      if (user.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
        return;
      }
      const target = location.state?.from?.pathname || '/';
      navigate(target.startsWith('/admin') ? '/' : target, { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'Email o contraseña incorrectos.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl items-center gap-8 lg:grid-cols-[1fr_420px]">
        <section className="hidden lg:block">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-blue-600 text-white shadow-lg">
            <Store size={26} />
          </div>
          <h1 className="mt-5 max-w-xl text-4xl font-black tracking-tight text-slate-950">Entrá y terminá tu pedido</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-slate-500">
            Guardamos tus datos para que puedas comprar más rápido y seguir el estado de tus pedidos.
          </p>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <ShieldCheck size={22} />
            </div>
            <h2 className="mt-4 text-2xl font-black text-slate-950">Iniciar sesión</h2>
            <p className="mt-1 text-sm text-slate-400">Accedé a tu cuenta de {businessName}.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="label-normal">Email</label>
              <Input icon={Mail} type="email" placeholder="tu@email.com" value={form.email} onChange={set('email')} autoFocus />
            </div>
            <div>
              <label className="label-normal">Contraseña</label>
              <Input icon={Lock} type="password" placeholder="Tu contraseña" value={form.password} onChange={set('password')} />
            </div>

            {sessionMessage && <Alert variant="warning" className="text-xs">{sessionMessage}</Alert>}
            {error && <Alert variant="error" className="text-xs">{error}</Alert>}

            <Button type="submit" loading={loading} loadingText="Ingresando..." className="w-full py-3">
              <ArrowRight size={16} /> Continuar
            </Button>
          </form>

          <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-center">
            <p className="text-sm text-slate-500">
              ¿No tenés cuenta?{' '}
              <Link to="/register" className="font-bold text-blue-600 hover:text-blue-700">
                Crear cuenta
              </Link>
            </p>
            <Link to="/admin/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-slate-600">
              <UserPlus size={13} /> Acceso administrador
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

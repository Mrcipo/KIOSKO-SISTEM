import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle, Lock, Mail, Store, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Alert, Button, Input } from '../components/ui';

const FIELDS = [
  { field: 'name', type: 'text', label: 'Nombre completo', placeholder: 'Tu nombre', icon: User, autoComplete: 'name' },
  { field: 'email', type: 'email', label: 'Email', placeholder: 'tu@email.com', icon: Mail, autoComplete: 'email' },
  { field: 'password', type: 'password', label: 'Contraseña', placeholder: 'Mínimo 8 caracteres, letras y números', icon: Lock, autoComplete: 'new-password' },
  { field: 'confirm', type: 'password', label: 'Confirmar contraseña', placeholder: 'Repetí la contraseña', icon: Lock, autoComplete: 'new-password' },
];

function validate(form) {
  if (!form.name.trim()) return 'Ingresá tu nombre completo.';
  if (form.name.trim().length < 2) return 'El nombre es demasiado corto.';
  if (!form.email.trim()) return 'Ingresá tu email.';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return 'Ingresá un email válido.';
  if (form.password.length < 8) return 'La contraseña debe tener al menos 8 caracteres.';
  if (!/[a-zA-Z]/.test(form.password) || !/\d/.test(form.password)) return 'La contraseña debe incluir al menos una letra y un número.';
  if (form.password !== form.confirm) return 'Las contraseñas no coinciden.';
  return '';
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const set = (field) => (event) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setError('');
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
      await register(form);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.error || 'No pudimos crear tu cuenta.');
    } finally {
      setLoading(false);
    }
  };

  const passwordOk = form.password.length >= 8 && /[a-zA-Z]/.test(form.password) && /\d/.test(form.password);
  const confirmationOk = form.confirm && form.password === form.confirm;

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-5xl items-center gap-8 lg:grid-cols-[1fr_440px]">
        <section className="hidden lg:block">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-3xl bg-blue-600 text-white shadow-lg">
            <Store size={26} />
          </div>
          <h1 className="mt-5 max-w-xl text-4xl font-black tracking-tight text-slate-950">Creá tu cuenta en minutos</h1>
          <p className="mt-3 max-w-lg text-sm leading-6 text-slate-500">
            Comprá más rápido, guardá tus datos y seguí tus pedidos desde una experiencia simple y segura.
          </p>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="mb-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
              <User size={22} />
            </div>
            <h2 className="mt-4 text-2xl font-black text-slate-950">Crear cuenta</h2>
            <p className="mt-1 text-sm text-slate-400">Completá tus datos para empezar a comprar.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {FIELDS.map(({ field, type, label, placeholder, icon, autoComplete }) => (
              <div key={field}>
                <label className="label-normal">{label}</label>
                <Input
                  icon={icon}
                  type={type}
                  placeholder={placeholder}
                  value={form[field]}
                  onChange={set(field)}
                  autoComplete={autoComplete}
                  autoFocus={field === 'name'}
                />
              </div>
            ))}

            <div className="grid grid-cols-1 gap-2 rounded-2xl bg-slate-50 p-3 text-xs text-slate-500 sm:grid-cols-2">
              <span className={`inline-flex items-center gap-1.5 font-semibold ${passwordOk ? 'text-emerald-700' : ''}`}>
                <CheckCircle size={14} /> 8 caracteres, letras y números
              </span>
              <span className={`inline-flex items-center gap-1.5 font-semibold ${confirmationOk ? 'text-emerald-700' : ''}`}>
                <CheckCircle size={14} /> Confirmación coincide
              </span>
            </div>

            {error && <Alert variant="error" className="text-xs">{error}</Alert>}

            <Button type="submit" loading={loading} loadingText="Creando cuenta..." className="w-full py-3">
              <ArrowRight size={16} /> Crear cuenta
            </Button>
          </form>

          <p className="mt-5 border-t border-slate-100 pt-4 text-center text-sm text-slate-500">
            ¿Ya tenés cuenta?{' '}
            <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700">
              Iniciar sesión
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}

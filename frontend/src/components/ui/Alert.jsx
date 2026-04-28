const VARIANTS = {
  error:   'alert-error',
  success: 'alert-success',
  warning: 'alert-warning',
  info:    'alert-info',
};

export default function Alert({ variant = 'error', icon: Icon, className = '', children }) {
  const role = variant === 'error' || variant === 'warning' ? 'alert' : 'status';

  return (
    <div role={role} className={`${VARIANTS[variant] ?? 'alert-error'} ${className}`}>
      {Icon && <Icon size={16} className="shrink-0 mt-0.5" />}
      {children}
    </div>
  );
}

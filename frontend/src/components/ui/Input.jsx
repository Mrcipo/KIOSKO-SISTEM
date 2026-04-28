export default function Input({ icon: Icon, dark = false, className = '', ...props }) {
  const base = dark ? 'input-dark' : 'input';
  const iconColor = dark ? 'text-slate-500' : 'text-slate-400';

  if (!Icon) return <input className={`${base} ${className}`} {...props} />;

  return (
    <div className="relative">
      <Icon size={15} className={`absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${iconColor}`} />
      <input className={`${base} pl-9 ${className}`} {...props} />
    </div>
  );
}

import { Loader2 } from 'lucide-react';

export default function Spinner({ size = 'md', className = '' }) {
  const s = { sm: 14, md: 20, lg: 32 }[size] ?? 20;
  return <Loader2 size={s} className={`animate-spin text-current ${className}`} />;
}

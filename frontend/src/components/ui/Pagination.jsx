export default function Pagination({ page, pages, onChange }) {
  if (pages <= 1) return null;
  return (
    <nav className="flex justify-center gap-1" aria-label="Paginación">
      {Array.from({ length: pages }, (_, i) => i + 1).map(p => (
        <button
          type="button"
          key={p}
          onClick={() => onChange(p)}
          aria-label={`Ir a página ${p}`}
          aria-current={page === p ? 'page' : undefined}
          className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            page === p
              ? 'bg-blue-600 text-white'
              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          {p}
        </button>
      ))}
    </nav>
  );
}

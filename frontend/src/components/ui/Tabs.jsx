/**
 * variant="pills"     → bg-white border rounded-lg with active bg-blue-600 (Dashboard, Orders)
 * variant="underline" → border-b with active blue underline (Stock)
 */
export default function Tabs({ tabs, value, onChange, variant = 'underline', className = '' }) {
  if (variant === 'pills') {
    return (
      <div role="tablist" className={`flex w-full items-center gap-1 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1 sm:w-fit ${className}`}>
        {tabs.map(({ value: v, label }) => (
          <button
            type="button"
            role="tab"
            key={v}
            aria-selected={value === v}
            onClick={() => onChange(v)}
            className={`shrink-0 px-3 py-1.5 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              value === v
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div role="tablist" className={`flex gap-0 overflow-x-auto border-b border-slate-200 ${className}`}>
      {tabs.map(({ value: v, label }) => (
        <button
          type="button"
          role="tab"
          key={v}
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={`shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
            value === v
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

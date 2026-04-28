/* Deterministic width cycle to avoid random render mismatches */
const WIDTHS = ['w-full', 'w-3/4', 'w-5/6', 'w-2/3', 'w-1/2', 'w-3/5'];

/* ── Base pulse block ─────────────────────────────────── */
export function SkeletonBlock({ className = '' }) {
  return <div className={`bg-slate-100 rounded animate-pulse ${className}`} />;
}

/* ── Table skeleton — renders inside the DataTable ──────
   Produces N ghost rows with M skeleton columns.
   Used by DataTable when loading=true.                    */
export function SkeletonTableRows({ rows = 7, cols = 5 }) {
  return Array.from({ length: rows }, (_, r) => (
    <tr key={r} className="table-tr">
      {Array.from({ length: cols }, (_, c) => (
        <td key={c} className="table-td">
          <div className={`h-3.5 bg-slate-100 rounded animate-pulse ${WIDTHS[(r * cols + c) % WIDTHS.length]}`} />
        </td>
      ))}
    </tr>
  ));
}

/* ── Product card skeleton (Catalog grid) ───────────────  */
export function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl border border-slate-100 overflow-hidden flex flex-col">
      <div className="aspect-[4/3] bg-slate-100 animate-pulse" />
      <div className="p-3 space-y-2">
        <div className="h-4 bg-slate-100 rounded animate-pulse w-3/4" />
        <div className="h-3 bg-slate-100 rounded animate-pulse w-1/2" />
        <div className="flex justify-between mt-2">
          <div className="h-5 bg-slate-100 rounded animate-pulse w-20" />
          <div className="h-4 bg-slate-100 rounded animate-pulse w-12" />
        </div>
        <div className="h-8 bg-slate-100 rounded-lg animate-pulse mt-1" />
      </div>
    </div>
  );
}

/* ── Stat card skeleton (Dashboard) ─────────────────────  */
export function SkeletonStat() {
  return (
    <div className="stat-card">
      <div className="stat-icon bg-slate-100 animate-pulse" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-slate-100 rounded animate-pulse w-24" />
        <div className="h-7 bg-slate-100 rounded animate-pulse w-20" />
        <div className="h-3 bg-slate-100 rounded animate-pulse w-32" />
      </div>
    </div>
  );
}

/* ── Chart placeholder skeleton (Dashboard) ─────────────  */
export function SkeletonChart({ height = 200 }) {
  return (
    <div className="w-full rounded-lg bg-slate-50 animate-pulse" style={{ height }} />
  );
}

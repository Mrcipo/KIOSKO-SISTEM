import EmptyState from './EmptyState';
import { SkeletonTableRows } from './Skeleton';

/**
 * columns: array of strings or { label, align: 'left'|'right'|'center' }
 * rows: data array
 * renderRow: (row) => <tr> element
 * loading: shows skeleton rows instead of data
 * emptyIcon, emptyTitle, emptyDesc: empty-state props
 */
export default function DataTable({
  columns,
  rows = [],
  loading = false,
  renderRow,
  renderCard,
  emptyIcon,
  emptyTitle,
  emptyDesc,
}) {
  const colSpan = columns.length;

  return (
    <>
      {renderCard && (
        <div className="space-y-3 md:hidden" aria-busy={loading}>
          {loading ? (
            Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="rounded-xl border border-slate-200 bg-white p-4 shadow-card">
                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-100" />
                <div className="mt-3 h-3 w-full animate-pulse rounded bg-slate-100" />
                <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-slate-100" />
              </div>
            ))
          ) : rows.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white shadow-card">
              <EmptyState icon={emptyIcon} title={emptyTitle} desc={emptyDesc} />
            </div>
          ) : (
            rows.map(row => renderCard(row))
          )}
        </div>
      )}

      <div className={`table-wrapper ${renderCard ? 'hidden md:block' : ''}`}>
        <table className="w-full min-w-[720px]" aria-busy={loading}>
          <thead>
            <tr>
              {columns.map((col, i) => {
                const label = typeof col === 'string' ? col : col.label;
                const align = typeof col === 'object' ? col.align : undefined;
                return (
                  <th key={i} scope="col" className={`table-th${align ? ` text-${align}` : ''}`}>
                    {label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonTableRows rows={7} cols={colSpan} />
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={colSpan}>
                  <EmptyState icon={emptyIcon} title={emptyTitle} desc={emptyDesc} className="border-0 shadow-none" />
                </td>
              </tr>
            ) : (
              rows.map(row => renderRow(row))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

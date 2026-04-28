import { useId, useRef } from 'react';
import Spinner from '../Spinner';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const messageId = useId();
  useFocusTrap(dialogRef, { active: !loading, onEscape: onCancel });

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && !loading && onCancel()}>
      <div
        ref={dialogRef}
        className="modal-box max-w-sm"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={message ? messageId : undefined}
        tabIndex={-1}
      >
        <h3 id={titleId} className="text-base font-semibold text-slate-900">{title}</h3>
        {message && <p id={messageId} className="text-sm text-slate-600 mt-2">{message}</p>}
        <div className="flex gap-3 pt-4">
          <button type="button" onClick={onCancel} disabled={loading} className="btn-secondary flex-1">
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`btn flex-1 ${variant === 'danger' ? 'btn-danger' : 'btn-primary'}`}
          >
            {loading && <Spinner size="sm" />}
            {loading ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

import { X } from 'lucide-react';
import { useId, useRef } from 'react';
import { useFocusTrap } from '../../hooks/useFocusTrap';

export default function Modal({ title, subtitle, onClose, maxWidth = 'max-w-md', children }) {
  const modalRef = useRef(null);
  const titleId = useId();
  const subtitleId = useId();
  useFocusTrap(modalRef, { onEscape: onClose });

  return (
    <div className="modal-overlay p-3 sm:p-4" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className={`modal-box max-h-[calc(100vh-1.5rem)] overflow-y-auto sm:max-h-[calc(100vh-2rem)] ${maxWidth}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        tabIndex={-1}
      >
        <div className="flex items-start justify-between">
          <div>
            <h3 id={titleId} className="text-base font-semibold text-slate-900">{title}</h3>
            {subtitle && <p id={subtitleId} className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} className="btn-ghost p-1.5 -mr-1.5 shrink-0" aria-label="Cerrar modal">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

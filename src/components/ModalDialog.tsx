import { useEffect, useId, useRef, type ReactNode } from 'react';
import { UiIcon } from './Icons';

interface ModalDialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  lightDismiss?: boolean;
  children: ReactNode;
  footer?: ReactNode;
}

/**
 * Accessible native <dialog> modal following modern-web-guidance:
 * - Uses native showModal() (no redundant role="dialog" or aria-modal)
 * - Scoped dialog[open] styling and overscroll-behavior containment in CSS
 * - Pointer-bounds outside click fallback where closedby="any" isn't supported
 * - Resets dialog.returnValue on close
 */
export function ModalDialog({
  open,
  title,
  onClose,
  lightDismiss = true,
  children,
  footer,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      const target = dialog.querySelector<HTMLElement>('[data-autofocus], input:not([type="hidden"]), textarea');
      if (target) {
        window.setTimeout(() => target.focus(), 0);
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback for browsers without native closedby="any" (e.g., Safari)
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (lightDismiss) pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (lightDismiss && pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [lightDismiss, onClose]);

  const extraAttrs = lightDismiss ? ({ closedby: 'any' } as Record<string, string>) : {};

  return (
    <dialog ref={ref} className="learnfun-dialog" aria-labelledby={titleId} {...extraAttrs}>
      <div className="dialog-header">
        <h1 id={titleId} style={{ fontSize: '1.2rem' }}>
          {title}
        </h1>
        <button
          type="button"
          className="btn-quiet"
          onClick={() => ref.current?.close()}
          aria-label={`Close ${title}`}
        >
          <UiIcon name="close" />
        </button>
      </div>
      <div className="dialog-body">{children}</div>
      {footer ? <div className="dialog-footer">{footer}</div> : null}
    </dialog>
  );
}

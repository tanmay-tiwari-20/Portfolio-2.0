"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export default function EditorDialog({
  title,
  subtitle,
  children,
  footer,
  onClose,
  busy = false,
  compact = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  busy?: boolean;
  compact?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousActive =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (!dialog.open) {
      dialog.showModal();
    }

    // Focus the first editable field in forms, or the first interactive button in compact dialogs
    const firstField = dialog.querySelector<HTMLElement>(
      compact
        ? "button:not(:disabled)"
        : "input:not([type=hidden]):not(:disabled), textarea:not(:disabled), select:not(:disabled)",
    );
    if (firstField) {
      firstField.focus();
    } else {
      dialog.focus();
    }

    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousActive && previousActive.isConnected) {
        previousActive.focus();
      }
    };
  }, [compact]);

  const descriptionText =
    subtitle !== undefined
      ? subtitle
      : compact
        ? ""
        : "Changes appear on your portfolio after you save.";

  return (
    <dialog
      ref={ref}
      className="admin-modal-box"
      data-compact={compact ? "true" : undefined}
      aria-labelledby={titleId}
      aria-describedby={descriptionText ? descId : undefined}
      aria-busy={busy || undefined}
      data-lenis-prevent="true"
      tabIndex={-1}
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
          const form = event.currentTarget.querySelector("form");
          if (form && !busy) {
            event.preventDefault();
            form.requestSubmit();
          }
          return;
        }
        if (event.key !== "Tab") return;
        const dialog = event.currentTarget;
        const controls = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]',
          ),
        ).filter((element) => element.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (!first) {
          event.preventDefault();
          dialog.focus();
          return;
        }
        if (
          event.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === dialog)
        ) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || busy) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        ) {
          onClose();
        }
      }}
    >
      <header className="admin-modal-header">
        <div>
          <h2 id={titleId}>{title}</h2>
          {descriptionText && <p id={descId}>{descriptionText}</p>}
        </div>
        <button
          type="button"
          className="admin-icon-button"
          aria-label="Close editor"
          disabled={busy}
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="admin-modal-body">{children}</div>
      {footer && <footer className="admin-dialog-footer">{footer}</footer>}
    </dialog>
  );
}

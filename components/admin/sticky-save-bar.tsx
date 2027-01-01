"use client";

import { useEffect } from "react";
import { Check, LoaderCircle, RotateCcw } from "lucide-react";

export default function StickySaveBar({
  dirty,
  saving,
  disabled = false,
  saveLabel = "Save changes",
  discardLabel = "Discard changes",
  dirtyMessage = "You have unsaved changes.",
  savedMessage = "All changes saved.",
  statusMessage,
  statusIsError = false,
  onDiscard,
  onSave,
  submit = true,
}: {
  dirty: boolean;
  saving: boolean;
  disabled?: boolean;
  saveLabel?: string;
  discardLabel?: string;
  dirtyMessage?: string;
  savedMessage?: string;
  statusMessage?: string;
  statusIsError?: boolean;
  onDiscard?: () => void;
  onSave?: () => void;
  submit?: boolean;
}) {
  useEffect(() => {
    if (!onSave) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        // Don't hijack if a modal dialog is open
        if (document.querySelector("dialog[open]")) return;
        event.preventDefault();
        if (dirty && !saving && !disabled) {
          onSave();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dirty, saving, disabled, onSave]);

  return (
    <div
      className="admin-sticky-save-bar"
      data-dirty={dirty ? "true" : "false"}
      role="region"
      aria-label="Save changes"
    >
      <div
        className="admin-sticky-save-status"
        role={statusIsError ? "alert" : "status"}
        aria-live="polite"
      >
        {statusMessage ? (
          <span className={statusIsError ? "form-error-text" : undefined}>
            {statusMessage}
          </span>
        ) : dirty ? (
          <span className="admin-badge admin-badge-draft">{dirtyMessage}</span>
        ) : (
          <span>{savedMessage}</span>
        )}
      </div>
      <div className="admin-sticky-save-actions">
        {onDiscard && (
          <button
            type="button"
            className="button button-secondary"
            disabled={!dirty || saving}
            onClick={onDiscard}
          >
            <RotateCcw size={15} aria-hidden="true" />
            {discardLabel}
          </button>
        )}
        <button
          type={submit ? "submit" : "button"}
          className="button button-primary"
          disabled={!dirty || saving || disabled}
          onClick={submit ? undefined : onSave}
        >
          {saving ? (
            <LoaderCircle
              size={16}
              className="admin-spin"
              aria-hidden="true"
            />
          ) : (
            <Check size={16} aria-hidden="true" />
          )}
          {saving ? "Saving…" : saveLabel}
        </button>
      </div>
    </div>
  );
}

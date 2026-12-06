import { useEffect, useRef } from "react";

const ConfirmDialog = ({
  open,
  title = "Confirm action",
  message = "Are you sure you want to continue?",
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
}) => {
  const dialogRef = useRef(null);
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      cancelBtnRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback for browsers without native closedby="any" support (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onPointerDown);
    dialog.addEventListener("pointerup", onPointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", onPointerDown);
      dialog.removeEventListener("pointerup", onPointerUp);
    };
  }, []);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      const result = dialog.returnValue;
      dialog.returnValue = "";
      if (result === "confirm") {
        onConfirm?.();
        return;
      }
    }
    onCancel?.();
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="confirm-dialog-title"
      onClose={handleClose}
      {...{ closedby: "any" }}
    >
      <div className="p-4">
        <div className="d-flex align-items-center justify-content-between mb-2">
          <h1 id="confirm-dialog-title" className="h5 mb-0 fw-bold">
            {title}
          </h1>
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => dialogRef.current?.close("cancel")}
          />
        </div>
        <p className="text-secondary mb-4">{message}</p>
        <form method="dialog" className="d-flex justify-content-end gap-2">
          <button
            ref={cancelBtnRef}
            type="submit"
            value="cancel"
            className="btn btn-outline-secondary"
          >
            {cancelLabel}
          </button>
          <button type="submit" value="confirm" className="btn btn-danger">
            {confirmLabel}
          </button>
        </form>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { uiActions } from "../store/uiSlice";

const ToastContainer = () => {
  const dispatch = useDispatch();
  const toasts = useSelector((state) => state.ui.toasts);

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((toast) =>
      setTimeout(() => {
        dispatch(uiActions.removeToast(toast.id));
      }, 3200)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, dispatch]);

  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`app-toast ${
            toast.type === "danger"
              ? "toast-danger"
              : toast.type === "success"
                ? "toast-success"
                : ""
          }`}
          role="status"
        >
          <span>{toast.message}</span>
          <button
            type="button"
            className="btn-close btn-sm"
            aria-label="Dismiss notification"
            onClick={() => dispatch(uiActions.removeToast(toast.id))}
          />
        </div>
      ))}
    </div>
  );
};

export default ToastContainer;

import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { authActions, loginUser, registerUser } from "../store/AuthSlice";
import { fetchPosts } from "../store/PostSlice";
import { uiActions } from "../store/uiSlice";

const AuthModal = () => {
  const dispatch = useDispatch();
  const { open, mode } = useSelector((state) => state.ui.authModal);
  const { loading, error } = useSelector((state) => state.auth);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const dialogRef = useRef(null);
  const firstInputRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      firstInputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback for browsers without native closedby="any" support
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
    if (dialogRef.current) {
      dialogRef.current.returnValue = "";
    }
    dispatch(authActions.clearError());
    dispatch(uiActions.closeAuthModal());
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }

    try {
      if (mode === "signup") {
        await dispatch(
          registerUser({ name, username, email, password })
        ).unwrap();
      } else {
        await dispatch(loginUser({ email, password })).unwrap();
      }

      dispatch(fetchPosts());
      dispatch(
        uiActions.addToast({
          message:
            mode === "signup"
              ? "Account created! Welcome to Qonvo."
              : "Signed in successfully.",
          type: "success",
        })
      );
      setPassword("");
      dispatch(uiActions.closeAuthModal());
    } catch {
      // Error is displayed inline from auth state
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="app-dialog"
      aria-labelledby="auth-dialog-title"
      onClose={handleClose}
      {...{ closedby: "any" }}
    >
      <div className="p-4">
        <div
          className="rounded-4 p-3 mb-3 d-flex align-items-center justify-content-between"
          style={{
            background: "linear-gradient(135deg, #171D2D 0%, #080B14 100%)",
            border: "1px solid rgba(113, 130, 255, 0.25)",
          }}
        >
          <img
            src="/qonvo-logo.svg"
            alt="Qonvo"
            style={{ height: 32, width: "auto" }}
          />
          <button
            type="button"
            className="btn-close btn-close-white"
            aria-label="Close"
            onClick={handleClose}
          />
        </div>

        <div className="mb-3">
          <h1 id="auth-dialog-title" className="h4 mb-1 fw-bold">
            {mode === "signup" ? "Join Qonvo" : "Welcome back to Qonvo"}
          </h1>
          <p className="small text-secondary mb-0">
            Say more. Scroll less.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate={false}>
          {error && (
            <div className="alert alert-danger py-2 px-3 small mb-3" role="alert">
              {error}
            </div>
          )}
          {mode === "signup" && (
            <>
              <div className="mb-3">
                <label htmlFor="auth-name" className="form-label fw-medium">
                  Full Name
                </label>
                <input
                  ref={mode === "signup" ? firstInputRef : undefined}
                  id="auth-name"
                  type="text"
                  className="form-control"
                  placeholder="Alex Rivera"
                  required
                  minLength={2}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
                <div className="field-error-msg">
                  Please enter your name (at least 2 characters).
                </div>
              </div>

              <div className="mb-3">
                <label htmlFor="auth-username" className="form-label fw-medium">
                  Username
                </label>
                <input
                  id="auth-username"
                  type="text"
                  className="form-control"
                  placeholder="alexrivera"
                  required
                  pattern="[a-zA-Z0-9_.-]{3,30}"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <div className="field-error-msg">
                  3–30 letters, numbers, dots, underscores, or hyphens.
                </div>
              </div>
            </>
          )}

          <div className="mb-3">
            <label htmlFor="auth-email" className="form-label fw-medium">
              Email Address
            </label>
            <input
              ref={mode === "login" ? firstInputRef : undefined}
              id="auth-email"
              type="email"
              className="form-control"
              placeholder="you@example.com"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="field-error-msg">
              Enter an email address in the format you@example.com.
            </div>
          </div>

          <div className="mb-3">
            <label htmlFor="auth-password" className="form-label fw-medium">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className="form-control"
              placeholder="At least 8 characters"
              required
              minLength={8}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <div className="field-error-msg">
              Password must be at least 8 characters.
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-accent w-100 py-2 fw-semibold"
            disabled={loading}
          >
            {loading
              ? mode === "signup"
                ? "Creating account..."
                : "Signing in..."
              : mode === "signup"
                ? "Sign Up"
                : "Log In"}
          </button>
        </form>

        <div className="text-center mt-3 small text-secondary">
          {mode === "signup" ? (
            <>
              Already have an account?{" "}
              <button
                type="button"
                className="btn btn-link btn-sm p-0 align-baseline"
                onClick={() => dispatch(uiActions.openAuthModal("login"))}
              >
                Log in
              </button>
            </>
          ) : (
            <>
              New to Qonvo?{" "}
              <button
                type="button"
                className="btn btn-link btn-sm p-0 align-baseline"
                onClick={() => dispatch(uiActions.openAuthModal("signup"))}
              >
                Create an account
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
};

export default AuthModal;

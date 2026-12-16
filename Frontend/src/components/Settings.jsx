import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  FiShield,
  FiLock,
  FiUserX,
  FiMail,
  FiSun,
  FiMoon,
  FiCheckCircle,
  FiSearch,
  FiKey,
} from "react-icons/fi";
import { AUTH_API_URL, USERS_API_URL } from "../config/env.js";
import { uiActions } from "../store/uiSlice";

export default function Settings() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const theme = useSelector((state) => state.ui.theme);

  const [activeTab, setActiveTab] = useState("security");

  // Password Change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  // Email Verification
  const [emailVerified, setEmailVerified] = useState(Boolean(user?.emailVerified));
  const [verifyCode, setVerifyCode] = useState("");
  const [devVerifyHint, setDevVerifyHint] = useState("");
  const [sendingVerify, setSendingVerify] = useState(false);
  const [verifyingEmail, setVerifyingEmail] = useState(false);

  // Password Reset (via email code)
  const [resetEmail, setResetEmail] = useState(user?.email || "");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPw, setResetNewPw] = useState("");
  const [devResetHint, setDevResetHint] = useState("");
  const [resetStep, setResetStep] = useState("request");

  // Privacy Settings
  const [settings, setSettings] = useState({
    isPrivate: false,
    showOnlineStatus: true,
    allowDmsFrom: "everyone",
    emailVerified: false,
  });
  const [savingPrivacy, setSavingPrivacy] = useState(false);

  // Blocked Users (Paginated)
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [blockedPage, setBlockedPage] = useState(1);
  const [blockedTotalPages, setBlockedTotalPages] = useState(1);
  const [blockedTotalCount, setBlockedTotalCount] = useState(0);
  const [blockQuery, setBlockQuery] = useState("");
  const [blockResults, setBlockResults] = useState([]);

  const toast = (message, type = "success") => {
    dispatch(uiActions.addToast({ message, type }));
  };

  useEffect(() => {
    fetch(`${USERS_API_URL}/me/settings`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.settings) {
          setSettings(data.settings);
          setEmailVerified(Boolean(data.settings.emailVerified));
        }
      })
      .catch(() => {});
  }, []);

  const loadBlockedUsers = async (page = 1) => {
    try {
      const res = await fetch(
        `${USERS_API_URL}/me/blocked?page=${page}&limit=6`,
        { credentials: "include" }
      );
      if (res.ok) {
        const data = await res.json();
        setBlockedUsers(data.blockedUsers || []);
        setBlockedPage(data.page || 1);
        setBlockedTotalPages(data.totalPages || 1);
        setBlockedTotalCount(data.totalCount || 0);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (activeTab === "blocked") {
      loadBlockedUsers(blockedPage);
    }
  }, [activeTab, blockedPage]);

  useEffect(() => {
    const q = blockQuery.trim();
    if (!q) {
      setBlockResults([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch(`${USERS_API_URL}/search?q=${encodeURIComponent(q)}`, {
        credentials: "include",
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.users) {
            setBlockResults(data.users.filter((u) => u.id !== user?.id));
          }
        })
        .catch(() => {});
    }, 250);
    return () => clearTimeout(timer);
  }, [blockQuery, user?.id]);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast("New password must be at least 8 characters.", "danger");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast("New passwords do not match.", "danger");
      return;
    }
    setChangingPw(true);
    try {
      const res = await fetch(`${AUTH_API_URL}/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.message || "Failed to update password", "danger");
        return;
      }
      toast("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } finally {
      setChangingPw(false);
    }
  };

  const handleSendVerification = async () => {
    setSendingVerify(true);
    try {
      const res = await fetch(`${AUTH_API_URL}/send-verification`, {
        method: "POST",
        credentials: "include",
      });
      const data = await res.json();
      if (res.ok) {
        toast(data.message || "Verification code sent.");
        if (data.devCode) setDevVerifyHint(data.devCode);
      } else {
        toast(data.message || "Failed to send code", "danger");
      }
    } finally {
      setSendingVerify(false);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    setVerifyingEmail(true);
    try {
      const res = await fetch(`${AUTH_API_URL}/verify-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code: verifyCode }),
      });
      const data = await res.json();
      if (res.ok) {
        setEmailVerified(true);
        setVerifyCode("");
        setDevVerifyHint("");
        toast("Email verified!");
      } else {
        toast(data.message || "Invalid verification code", "danger");
      }
    } finally {
      setVerifyingEmail(false);
    }
  };

  const handleRequestReset = async (e) => {
    e.preventDefault();
    const res = await fetch(`${AUTH_API_URL}/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: resetEmail }),
    });
    const data = await res.json();
    if (res.ok) {
      toast(data.message || "Reset code sent.");
      if (data.devCode) setDevResetHint(data.devCode);
      setResetStep("confirm");
    } else {
      toast(data.message || "Could not issue reset code", "danger");
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    const res = await fetch(`${AUTH_API_URL}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: resetEmail,
        code: resetCode,
        newPassword: resetNewPw,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast("Password reset successfully.");
      setResetCode("");
      setResetNewPw("");
      setDevResetHint("");
      setResetStep("request");
    } else {
      toast(data.message || "Reset failed", "danger");
    }
  };

  const handleSavePrivacy = async (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    setSavingPrivacy(true);
    try {
      const res = await fetch(`${USERS_API_URL}/me/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok && data.settings) {
        setSettings(data.settings);
        toast("Privacy preferences saved.");
      } else {
        toast(data.message || "Failed to save settings", "danger");
      }
    } finally {
      setSavingPrivacy(false);
    }
  };

  const handleBlockUser = async (target) => {
    const res = await fetch(`${USERS_API_URL}/${target.id}/block`, {
      method: "POST",
      credentials: "include",
    });
    const data = await res.json();
    if (res.ok) {
      toast(data.message || `Blocked @${target.username}`);
      setBlockQuery("");
      setBlockResults([]);
      loadBlockedUsers(1);
    } else {
      toast(data.message || "Could not block user", "danger");
    }
  };

  const handleUnblockUser = async (targetId) => {
    const res = await fetch(`${USERS_API_URL}/${targetId}/block`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      toast("User unblocked.");
      loadBlockedUsers(blockedPage);
    }
  };

  return (
    <div className="animate-fade-up" style={{ maxWidth: 880, margin: "0 auto" }}>
      <div className="surface-card p-3 p-md-4 mb-4">
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
          <div>
            <h4 className="fw-bold mb-1">Settings & Privacy</h4>
            <p className="small text-secondary mb-0">
              Manage your Qonvo account security, privacy controls, and blocked users.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            {[
              { id: "security", label: "Security", icon: FiLock },
              { id: "privacy", label: "Privacy", icon: FiShield },
              { id: "blocked", label: "Blocked", icon: FiUserX },
              { id: "appearance", label: "Appearance", icon: FiSun },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`tag-pill px-3 py-2 ${
                    activeTab === tab.id ? "active" : ""
                  }`}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {activeTab === "security" && (
          <div className="row g-4">
            {/* Change Password */}
            <div className="col-12 col-lg-6">
              <div
                className="p-3 p-md-4 rounded-4 border h-100"
                style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
              >
                <div className="d-flex align-items-center gap-2 mb-3">
                  <FiKey size={18} style={{ color: "var(--app-accent)" }} />
                  <h6 className="fw-bold mb-0">Change Password</h6>
                </div>
                <form onSubmit={handleChangePassword} className="d-flex flex-column gap-3">
                  <div>
                    <label className="form-label small fw-semibold">Current Password</label>
                    <input
                      type="password"
                      className="form-control"
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">New Password</label>
                    <input
                      type="password"
                      className="form-control"
                      required
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="form-label small fw-semibold">Confirm New Password</label>
                    <input
                      type="password"
                      className="form-control"
                      required
                      minLength={8}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={changingPw}
                    className="qonvo-create-btn py-2 px-4 mt-1"
                  >
                    {changingPw ? "Updating..." : "Update Password"}
                  </button>
                </form>
              </div>
            </div>

            {/* Email Verification & Password Reset */}
            <div className="col-12 col-lg-6 d-flex flex-column gap-3">
              <div
                className="p-3 p-md-4 rounded-4 border"
                style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
              >
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <FiMail size={18} style={{ color: "var(--app-accent)" }} />
                    <h6 className="fw-bold mb-0">Email Verification</h6>
                  </div>
                  {emailVerified ? (
                    <span className="badge rounded-pill text-bg-success d-inline-flex align-items-center gap-1">
                      <FiCheckCircle size={12} /> Verified
                    </span>
                  ) : (
                    <span className="badge rounded-pill text-bg-warning">Unverified</span>
                  )}
                </div>
                <p className="small text-secondary mb-3">
                  Account email: <strong className="text-body">{user?.email}</strong>
                </p>

                {!emailVerified && (
                  <>
                    <button
                      type="button"
                      onClick={handleSendVerification}
                      disabled={sendingVerify}
                      className="btn btn-outline-secondary btn-sm rounded-pill px-3 mb-3"
                    >
                      {sendingVerify ? "Sending..." : "Send Verification Code"}
                    </button>
                    {devVerifyHint && (
                      <div className="alert alert-info py-2 px-3 small mb-2">
                        Dev preview code: <strong>{devVerifyHint}</strong>
                      </div>
                    )}
                    <form onSubmit={handleVerifyEmail} className="d-flex gap-2">
                      <input
                        type="text"
                        className="form-control form-control-sm"
                        placeholder="6-digit code"
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value)}
                        required
                      />
                      <button
                        type="submit"
                        disabled={verifyingEmail}
                        className="btn btn-accent btn-sm rounded-pill px-3 flex-shrink-0"
                      >
                        {verifyingEmail ? "Checking..." : "Verify"}
                      </button>
                    </form>
                  </>
                )}
              </div>

              <div
                className="p-3 p-md-4 rounded-4 border"
                style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
              >
                <h6 className="fw-bold mb-2">Password Reset via Code</h6>
                {resetStep === "request" ? (
                  <form onSubmit={handleRequestReset} className="d-flex gap-2">
                    <input
                      type="email"
                      className="form-control form-control-sm"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="btn btn-outline-secondary btn-sm rounded-pill px-3 flex-shrink-0"
                    >
                      Send Code
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleConfirmReset} className="d-flex flex-column gap-2">
                    {devResetHint && (
                      <div className="alert alert-info py-2 px-3 small mb-1">
                        Dev reset code: <strong>{devResetHint}</strong>
                      </div>
                    )}
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="6-digit reset code"
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      required
                    />
                    <input
                      type="password"
                      className="form-control form-control-sm"
                      placeholder="New password (min 8 chars)"
                      minLength={8}
                      value={resetNewPw}
                      onChange={(e) => setResetNewPw(e.target.value)}
                      required
                    />
                    <div className="d-flex gap-2">
                      <button type="submit" className="btn btn-accent btn-sm rounded-pill px-3">
                        Reset Password
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetStep("request")}
                        className="btn btn-link btn-sm text-secondary"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "privacy" && (
          <div className="d-flex flex-column gap-3">
            <div
              className="p-3 p-md-4 rounded-4 border d-flex align-items-center justify-content-between gap-3"
              style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
            >
              <div>
                <div className="fw-bold">Private Account</div>
                <div className="small text-secondary">
                  Only approved followers can see your private profile details.
                </div>
              </div>
              <div className="form-check form-switch m-0">
                <input
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  checked={settings.isPrivate}
                  disabled={savingPrivacy}
                  onChange={(e) =>
                    handleSavePrivacy({ isPrivate: e.target.checked })
                  }
                />
              </div>
            </div>

            <div
              className="p-3 p-md-4 rounded-4 border d-flex align-items-center justify-content-between gap-3"
              style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
            >
              <div>
                <div className="fw-bold">Show Online Activity</div>
                <div className="small text-secondary">
                  Let people in Messages see when you are active now.
                </div>
              </div>
              <div className="form-check form-switch m-0">
                <input
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  checked={settings.showOnlineStatus}
                  disabled={savingPrivacy}
                  onChange={(e) =>
                    handleSavePrivacy({ showOnlineStatus: e.target.checked })
                  }
                />
              </div>
            </div>

            <div
              className="p-3 p-md-4 rounded-4 border d-flex flex-wrap align-items-center justify-content-between gap-3"
              style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
            >
              <div>
                <div className="fw-bold">Who Can Message You</div>
                <div className="small text-secondary">
                  Control who can start a direct conversation with you.
                </div>
              </div>
              <select
                className="form-select form-select-sm rounded-pill"
                style={{ width: 180 }}
                value={settings.allowDmsFrom}
                disabled={savingPrivacy}
                onChange={(e) =>
                  handleSavePrivacy({ allowDmsFrom: e.target.value })
                }
              >
                <option value="everyone">Everyone</option>
                <option value="followers">Followers only</option>
              </select>
            </div>
          </div>
        )}

        {activeTab === "blocked" && (
          <div>
            <div className="position-relative mb-3">
              <FiSearch
                size={15}
                className="position-absolute top-50 translate-middle-y text-secondary"
                style={{ left: 14 }}
              />
              <input
                type="text"
                className="form-control rounded-pill ps-5"
                placeholder="Search a user to block..."
                value={blockQuery}
                onChange={(e) => setBlockQuery(e.target.value)}
              />
            </div>

            {blockResults.length > 0 && (
              <div
                className="p-2 rounded-4 border mb-3 d-flex flex-column gap-1"
                style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
              >
                {blockResults.map((u) => (
                  <div
                    key={u.id}
                    className="d-flex align-items-center justify-content-between px-2 py-1"
                  >
                    <span className="small">
                      <strong>{u.name}</strong>{" "}
                      <span className="text-secondary">@{u.username}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleBlockUser(u)}
                      className="btn btn-outline-danger btn-sm rounded-pill px-3"
                    >
                      Block
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-semibold small">
                Blocked Accounts ({blockedTotalCount})
              </span>
            </div>

            {blockedUsers.length === 0 ? (
              <div className="p-4 text-center text-secondary small rounded-4 border" style={{ borderColor: "var(--app-border)" }}>
                You haven&apos;t blocked anyone.
              </div>
            ) : (
              <div className="d-flex flex-column gap-2">
                {blockedUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-3 rounded-4 border d-flex align-items-center justify-content-between"
                    style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
                  >
                    <div>
                      <div className="fw-semibold small">{u.name}</div>
                      <div className="text-secondary" style={{ fontSize: "0.75rem" }}>
                        @{u.username}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleUnblockUser(u.id)}
                      className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                    >
                      Unblock
                    </button>
                  </div>
                ))}

                {blockedTotalPages > 1 && (
                  <div className="d-flex justify-content-between align-items-center mt-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                      disabled={blockedPage <= 1}
                      onClick={() => setBlockedPage((p) => p - 1)}
                    >
                      Previous
                    </button>
                    <span className="small text-secondary">
                      Page {blockedPage} of {blockedTotalPages}
                    </span>
                    <button
                      type="button"
                      className="btn btn-sm btn-outline-secondary rounded-pill px-3"
                      disabled={blockedPage >= blockedTotalPages}
                      onClick={() => setBlockedPage((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "appearance" && (
          <div
            className="p-3 p-md-4 rounded-4 border d-flex align-items-center justify-content-between gap-3"
            style={{ borderColor: "var(--app-border)", background: "var(--app-surface-muted)" }}
          >
            <div>
              <div className="fw-bold">Theme Mode</div>
              <div className="small text-secondary">
                Currently using {theme === "dark" ? "Dark" : "Light"} mode.
              </div>
            </div>
            <button
              type="button"
              onClick={() => dispatch(uiActions.toggleTheme())}
              className="btn btn-accent rounded-pill px-4 d-inline-flex align-items-center gap-2"
            >
              {theme === "dark" ? <FiSun size={15} /> : <FiMoon size={15} />}
              <span>Switch to {theme === "dark" ? "Light" : "Dark"}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

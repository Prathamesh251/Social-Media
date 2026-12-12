export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(
  /\/+$/,
  ""
);

export const POSTS_API_URL = `${API_BASE_URL}/api/posts`;
export const AUTH_API_URL = `${API_BASE_URL}/api/auth`;
export const USERS_API_URL = `${API_BASE_URL}/api/users`;
export const NOTIFICATIONS_API_URL = `${API_BASE_URL}/api/notifications`;
export const UPLOAD_API_URL = `${API_BASE_URL}/api/upload`;
export const CONVERSATIONS_API_URL = `${API_BASE_URL}/api/conversations`;
export const COMMUNITIES_API_URL = `${API_BASE_URL}/api/communities`;
export const REPORTS_API_URL = `${API_BASE_URL}/api/reports`;

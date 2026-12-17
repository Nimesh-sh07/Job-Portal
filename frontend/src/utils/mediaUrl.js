import { API_BASE_URL } from "../config/api";

export const resolveMediaUrl = (url, fallback = "/visuals/default-avatar.svg") => {
  if (!url) return fallback;
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("blob:") || url.startsWith("/visuals/")) {
    return url;
  }
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
};

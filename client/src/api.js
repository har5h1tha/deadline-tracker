import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
});

let refreshRequest;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;
    const isAuthRequest = config?.url?.startsWith("/auth/");
    if (error.response?.status !== 401 || isAuthRequest || config?._retried) {
      return Promise.reject(error);
    }

    config._retried = true;
    try {
      refreshRequest ??= api.post("/auth/refresh").finally(() => {
        refreshRequest = null;
      });
      await refreshRequest;
      return api(config);
    } catch {
      window.dispatchEvent(new Event("auth:expired"));
      return Promise.reject(error);
    }
  }
);

export const errorMessage = (err) => err.response?.data?.message || "Something went wrong";
export default api;

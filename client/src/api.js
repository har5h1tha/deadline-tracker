import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });


api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});


api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && !err.config.url.startsWith("/auth/")) {
      localStorage.clear();
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const errorMessage = (err) => err.response?.data?.message || "Something went wrong";
export default api;
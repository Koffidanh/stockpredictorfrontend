import axios from "axios";
import { auth } from "../firebase";

const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3001";

const api = axios.create({
  baseURL: BASE_URL,
});

api.interceptors.request.use(async (config) => {
  const user = auth.currentUser;

  if (user) {
    const token = await user.getIdToken();

    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

export const API = {
  getUser: (uid) => api.get(`/api/users/${encodeURIComponent(uid)}`),

  saveUser: (user) => api.post("/api/users", user),

  getStockByName: (ticker) =>
    api.get(`/api/stocks/${encodeURIComponent(ticker)}`),

  updateUser: (data) => api.put("/api/users", data),

  removeUser: (uid) => api.delete(`/api/users/${encodeURIComponent(uid)}`),

  removeStock: (data) => api.put("/api/users", data),
};

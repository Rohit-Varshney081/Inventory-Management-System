import axios from "axios";
import { getErrorMessage } from "../utils/errors.js";

const baseURL = import.meta.env.VITE_API_URL || "";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.response.use(
  (r) => r,
  (err) => Promise.reject(new Error(getErrorMessage(err))),
);

export const API = {
  health: () => api.get("/api/v1/health"),
  dashboardSummary: () => api.get("/api/v1/dashboard/summary"),
  products: (params) => api.get("/api/v1/products", { params }),
  getProduct: (id) => api.get(`/api/v1/products/${id}`),
  createProduct: (body) => api.post("/api/v1/products", body),
  updateProduct: (id, body) => api.put(`/api/v1/products/${id}`, body),
  deleteProduct: (id) => api.delete(`/api/v1/products/${id}`),
  customers: (params) => api.get("/api/v1/customers", { params }),
  getCustomer: (id) => api.get(`/api/v1/customers/${id}`),
  createCustomer: (body) => api.post("/api/v1/customers", body),
  deleteCustomer: (id) => api.delete(`/api/v1/customers/${id}`),
  locations: (params) => api.get("/api/v1/inventory/locations", { params }),
  createLocation: (body) => api.post("/api/v1/inventory/locations", body),
  stock: (params) => api.get("/api/v1/inventory/stock", { params }),
  upsertStock: (body) => api.put("/api/v1/inventory/stock", body),
  orders: (params) => api.get("/api/v1/orders", { params }),
  getOrder: (id) => api.get(`/api/v1/orders/${id}`),
  createOrder: (body) => api.post("/api/v1/orders", body),
  deleteOrder: (id) => api.delete(`/api/v1/orders/${id}`),
};

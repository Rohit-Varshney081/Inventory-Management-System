import { Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import Dashboard from "../pages/Dashboard.jsx";
import ProductsPage from "../pages/ProductsPage.jsx";
import CustomersPage from "../pages/CustomersPage.jsx";
import OrdersPage from "../pages/OrdersPage.jsx";
import OrderDetailPage from "../pages/OrderDetailPage.jsx";

/**
 * Application route tree (Phase 8 surface: Dashboard, Products, Customers, Orders).
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/customers" element={<CustomersPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:orderId" element={<OrderDetailPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

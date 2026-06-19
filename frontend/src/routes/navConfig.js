import DashboardIcon from "@mui/icons-material/Dashboard";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import PeopleIcon from "@mui/icons-material/People";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";

/** Primary navigation (path + label + icon) — keep in sync with `AppRoutes.jsx`. */
export const mainNavItems = [
  { to: "/", label: "Dashboard", icon: DashboardIcon },
  { to: "/products", label: "Products", icon: Inventory2Icon },
  { to: "/customers", label: "Customers", icon: PeopleIcon },
  { to: "/orders", label: "Orders", icon: ReceiptLongIcon },
];

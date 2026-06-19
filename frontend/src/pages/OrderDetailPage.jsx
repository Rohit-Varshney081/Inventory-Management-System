import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Breadcrumbs,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Divider,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { API } from "../services/api.js";
import PageHeader from "../components/PageHeader.jsx";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { formatMoney } from "../utils/decimal.js";

export default function OrderDetailPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [customerName, setCustomerName] = useState("");
  const [productNames, setProductNames] = useState(/** @type {Record<string, string>} */ ({}));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const title = order?.order_number || "Order";
  useDocumentTitle(title);

  useEffect(() => {
    if (!orderId) return undefined;
    let cancelled = false;
    (async () => {
      setError("");
      setLoading(true);
      setOrder(null);
      setCustomerName("");
      setProductNames({});
      try {
        const { data: ord } = await API.getOrder(orderId);
        if (cancelled) return;
        setOrder(ord);
        try {
          const { data: cust } = await API.getCustomer(ord.customer_id);
          if (!cancelled) setCustomerName(cust.name);
        } catch {
          if (!cancelled) setCustomerName("");
        }
        const ids = [...new Set((ord.items || []).map((it) => it.product_id))];
        const entries = await Promise.all(
          ids.map(async (pid) => {
            try {
              const { data: p } = await API.getProduct(pid);
              return [pid, `${p.sku} — ${p.name}`];
            } catch {
              return [pid, String(pid)];
            }
          }),
        );
        if (!cancelled) {
          setProductNames(Object.fromEntries(entries));
        }
      } catch (e) {
        if (!cancelled) setError(String(e.message));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  const lineRows = useMemo(() => {
    if (!order?.items) return [];
    return order.items.map((it) => ({
      ...it,
      productLabel: productNames[it.product_id] || it.product_id,
    }));
  }, [order, productNames]);

  if (loading) {
    return (
      <Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
        <CircularProgress />
      </Stack>
    );
  }

  if (error || !order) {
    return (
      <Stack spacing={2}>
        <Button startIcon={<ArrowBackIcon />} component={RouterLink} to="/orders" variant="text">
          Back to orders
        </Button>
        <Alert severity="error">{error || "Order not found."}</Alert>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      <Breadcrumbs aria-label="breadcrumb">
        <Link component={RouterLink} to="/orders" underline="hover" color="inherit">
          Orders
        </Link>
        <Typography color="text.primary">{order.order_number}</Typography>
      </Breadcrumbs>

      <PageHeader title={order.order_number} subtitle={customerName ? `Customer: ${customerName}` : `Customer ID: ${order.customer_id}`} />

      <Stack direction="row" spacing={2}>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate(-1)} variant="outlined" size="small">
          Back
        </Button>
        <Button component={RouterLink} to="/orders" variant="text" size="small">
          All orders
        </Button>
      </Stack>

      <Card variant="outlined">
        <CardContent>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={3} divider={<Divider orientation="vertical" flexItem sx={{ display: { xs: "none", sm: "block" } }} />}>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Status
              </Typography>
              <Typography variant="body1">{order.status}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Total
              </Typography>
              <Typography variant="h6">{formatMoney(order.total_amount)}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary">
                Line items
              </Typography>
              <Typography variant="body1">{order.items?.length ?? 0}</Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Typography variant="h6" gutterBottom>
        Line items
      </Typography>
      <TableContainer component={Card} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Product</TableCell>
              <TableCell align="right">Qty</TableCell>
              <TableCell align="right">Unit price</TableCell>
              <TableCell align="right">Line total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lineRows.map((it) => (
              <TableRow key={it.id}>
                <TableCell>{it.productLabel}</TableCell>
                <TableCell align="right">{it.quantity}</TableCell>
                <TableCell align="right">{formatMoney(it.unit_price)}</TableCell>
                <TableCell align="right">{formatMoney(it.line_total)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Stack>
  );
}

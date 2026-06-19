import { useCallback, useEffect, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  CircularProgress,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import { API } from "../services/api.js";
import PageHeader from "../components/PageHeader.jsx";
import OrderCreateForm from "../components/orders/OrderCreateForm.jsx";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";
import { formatMoney } from "../utils/decimal.js";

const DEFAULT_PAGE_SIZE = 20;

export default function OrdersPage() {
  useDocumentTitle("Orders");
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: DEFAULT_PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [customerById, setCustomerById] = useState(/** @type {Record<string, string>} */ ({}));
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data } = await API.customers({ page: 1, page_size: 500 });
        if (cancelled) return;
        const m = {};
        for (const c of data.items || []) {
          m[c.id] = c.name;
        }
        setCustomerById(m);
      } catch {
        /* list still works without names */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const { data } = await API.orders({ page, page_size: pageSize });
      setRows(data.items || []);
      setMeta(data.meta || { total: 0, page, page_size: pageSize });
    } catch (e) {
      setError(String(e.message));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  const handleChangePage = (_event, newPage) => {
    setPage(newPage + 1);
  };

  const handleChangeRowsPerPage = (event) => {
    setPageSize(Number.parseInt(event.target.value, 10));
    setPage(1);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setError("");
    try {
      await API.deleteOrder(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (e) {
      setError(String(e.message));
    } finally {
      setDeleteLoading(false);
    }
  };

  let deleteDialogText = "";
  if (deleteTarget) {
    deleteDialogText = `Delete ${deleteTarget.order_number}? On-hand stock for its line items will be restored.`;
  }

  let tableBodyRows;
  if (loading) {
    tableBodyRows = (
      <TableRow>
        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
          <CircularProgress size={28} />
        </TableCell>
      </TableRow>
    );
  } else if (rows.length === 0) {
    tableBodyRows = (
      <TableRow>
        <TableCell colSpan={6}>
          <Typography variant="body2" color="text.secondary">
            No orders yet.
          </Typography>
        </TableCell>
      </TableRow>
    );
  } else {
    tableBodyRows = rows.map((o) => {
      const cust = customerById[o.customer_id];
      return (
        <TableRow key={o.id} hover>
          <TableCell>
            <Typography component={RouterLink} to={`/orders/${o.id}`} variant="body2" sx={{ fontWeight: 600, textDecoration: "none", color: "primary.main" }}>
              {o.order_number}
            </Typography>
          </TableCell>
          <TableCell>{cust || "—"}</TableCell>
          <TableCell>{o.status}</TableCell>
          <TableCell align="right">{formatMoney(o.total_amount)}</TableCell>
          <TableCell align="right">{o.items?.length ?? 0}</TableCell>
          <TableCell align="right">
            <IconButton component={RouterLink} to={`/orders/${o.id}`} size="small" aria-label="View order" color="primary">
              <VisibilityOutlinedIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" color="error" aria-label="Delete order" onClick={() => setDeleteTarget(o)}>
              <DeleteOutlineIcon fontSize="small" />
            </IconButton>
          </TableCell>
        </TableRow>
      );
    });
  }

  return (
    <Stack spacing={2}>
      <PageHeader
        title="Orders"
        subtitle="Build orders from customers and products, validate stock, and deduct inventory. View details or delete to restore stock."
      />
      {error ? <Alert severity="error">{error}</Alert> : null}

      <OrderCreateForm onCreated={load} />

      <Paper variant="outlined">
        <Box sx={{ px: 2, pt: 2 }}>
          <Typography variant="h6" gutterBottom>
            Order history
          </Typography>
        </Box>
        <TableContainer>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Order #</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell align="right">Lines</TableCell>
                <TableCell align="right" width={120}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>{tableBodyRows}</TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={meta.total}
          page={Math.max(0, meta.page - 1)}
          onPageChange={handleChangePage}
          rowsPerPage={meta.page_size}
          onRowsPerPageChange={handleChangeRowsPerPage}
          rowsPerPageOptions={[10, 20, 50]}
        />
      </Paper>

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteLoading) setDeleteTarget(null);
        }}
      >
        <DialogTitle>Delete order?</DialogTitle>
        <DialogContent>
          <DialogContentText>{deleteDialogText}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteTarget(null)} disabled={deleteLoading}>
            Cancel
          </Button>
          <Button onClick={confirmDelete} color="error" variant="contained" disabled={deleteLoading}>
            {deleteLoading ? "Deleting…" : "Delete"}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}

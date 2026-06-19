import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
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
  TextField,
  Toolbar,
  Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import { API } from "../services/api.js";
import PageHeader from "../components/PageHeader.jsx";
import ProductAddDialog from "../components/products/ProductAddDialog.jsx";
import ProductEditDialog from "../components/products/ProductEditDialog.jsx";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

const DEFAULT_PAGE_SIZE = 20;

export default function ProductsPage() {
  useDocumentTitle("Products");
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: DEFAULT_PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [addOpen, setAddOpen] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const { data } = await API.products({
        page,
        page_size: pageSize,
        search: appliedSearch.trim() || undefined,
      });
      setRows(data.items || []);
      setMeta(data.meta || { total: 0, page, page_size: pageSize });
    } catch (e) {
      setError(String(e.message));
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, appliedSearch]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSearch = () => {
    setAppliedSearch(searchInput.trim());
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setAppliedSearch("");
    setPage(1);
  };

  const handleChangePage = (_event, newPage) => {
    setPage(newPage + 1);
  };

  const handleChangeRowsPerPage = (event) => {
    setPageSize(Number.parseInt(event.target.value, 10));
    setPage(1);
  };

  const openEdit = (row) => {
    setEditProduct(row);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setError("");
    try {
      await API.deleteProduct(deleteTarget.id);
      setDeleteTarget(null);
      await load();
    } catch (e) {
      setError(String(e.message));
    } finally {
      setDeleteLoading(false);
    }
  };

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
            No products found.
          </Typography>
        </TableCell>
      </TableRow>
    );
  } else {
    tableBodyRows = rows.map((p) => (
      <TableRow key={p.id} hover>
        <TableCell>{p.sku}</TableCell>
        <TableCell>{p.name}</TableCell>
        <TableCell>{p.uom}</TableCell>
        <TableCell align="right">{p.quantity}</TableCell>
        <TableCell>
          <Chip size="small" label={p.is_active ? "Active" : "Inactive"} color={p.is_active ? "success" : "default"} variant="outlined" />
        </TableCell>
        <TableCell align="right">
          <IconButton aria-label={`Edit ${p.sku}`} size="small" onClick={() => openEdit(p)}>
            <EditOutlinedIcon fontSize="small" />
          </IconButton>
          <IconButton aria-label={`Delete ${p.sku}`} size="small" color="error" onClick={() => setDeleteTarget(p)}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </TableCell>
      </TableRow>
    ));
  }

  return (
    <Stack spacing={2}>
      <PageHeader title="Products" subtitle="Catalog items with SKU, quantity, and active status." />

      {error ? <Alert severity="error">{error}</Alert> : null}

      <Paper variant="outlined">
        <Toolbar sx={{ gap: 1, flexWrap: "wrap", py: 1 }}>
          <TextField
            size="small"
            label="Search SKU or name"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch();
            }}
            sx={{ minWidth: 220, flex: 1 }}
          />
          <Button variant="outlined" startIcon={<SearchIcon />} onClick={handleSearch}>
            Search
          </Button>
          <Button variant="text" onClick={handleClearSearch} disabled={!searchInput && !appliedSearch}>
            Clear
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}>
            Add product
          </Button>
        </Toolbar>

        <TableContainer>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>SKU</TableCell>
                <TableCell>Name</TableCell>
                <TableCell>UOM</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell>Active</TableCell>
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

      <ProductAddDialog open={addOpen} onClose={() => setAddOpen(false)} onCreated={load} />

      <ProductEditDialog open={Boolean(editProduct)} product={editProduct} onClose={() => setEditProduct(null)} onSaved={load} />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteLoading) setDeleteTarget(null);
        }}
      >
        <DialogTitle>Delete product?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {deleteTarget ? `This will permanently remove ${deleteTarget.sku} — ${deleteTarget.name}.` : null}
          </DialogContentText>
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

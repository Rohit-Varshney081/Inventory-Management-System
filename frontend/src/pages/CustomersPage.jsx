import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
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
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddIcon from "@mui/icons-material/Add";
import SearchIcon from "@mui/icons-material/Search";
import { API } from "../services/api.js";
import PageHeader from "../components/PageHeader.jsx";
import CustomerAddDialog from "../components/customers/CustomerAddDialog.jsx";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

const DEFAULT_PAGE_SIZE = 20;

export default function CustomersPage() {
  useDocumentTitle("Customers");
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, page_size: DEFAULT_PAGE_SIZE });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const load = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const { data } = await API.customers({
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

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteLoading(true);
    setError("");
    try {
      await API.deleteCustomer(deleteTarget.id);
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
        <TableCell colSpan={4} align="center" sx={{ py: 4 }}>
          <CircularProgress size={28} />
        </TableCell>
      </TableRow>
    );
  } else if (rows.length === 0) {
    tableBodyRows = (
      <TableRow>
        <TableCell colSpan={4}>
          <Typography variant="body2" color="text.secondary">
            No customers found.
          </Typography>
        </TableCell>
      </TableRow>
    );
  } else {
    tableBodyRows = rows.map((c) => (
      <TableRow key={c.id} hover>
        <TableCell>{c.name}</TableCell>
        <TableCell>{c.email || "—"}</TableCell>
        <TableCell>{c.phone || "—"}</TableCell>
        <TableCell align="right">
          <IconButton size="small" color="error" aria-label={`Delete ${c.name}`} onClick={() => setDeleteTarget(c)}>
            <DeleteOutlineIcon fontSize="small" />
          </IconButton>
        </TableCell>
      </TableRow>
    ));
  }

  let deleteDialogText = "";
  if (deleteTarget) {
    const emailPart = deleteTarget.email ? ` (${deleteTarget.email})` : "";
    deleteDialogText = `Remove ${deleteTarget.name}${emailPart}? This fails if the customer has orders.`;
  }

  return (
    <Stack spacing={2}>
      <PageHeader
        title="Customers"
        subtitle="Create customers with validated email and phone; delete when they have no dependent orders."
      />
      {error ? <Alert severity="error">{error}</Alert> : null}

      <Paper variant="outlined">
        <Toolbar sx={{ gap: 1, flexWrap: "wrap", py: 1 }}>
          <TextField
            size="small"
            label="Search name, email, or phone"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleSearch();
            }}
            sx={{ minWidth: 240, flex: 1 }}
          />
          <Button variant="outlined" startIcon={<SearchIcon />} onClick={handleSearch}>
            Search
          </Button>
          <Button variant="text" onClick={handleClearSearch} disabled={!searchInput && !appliedSearch}>
            Clear
          </Button>
          <Box sx={{ flexGrow: 1 }} />
          <Button variant="contained" startIcon={<AddIcon />} onClick={() => setAddOpen(true)}>
            Add customer
          </Button>
        </Toolbar>

        <TableContainer>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell align="right" width={88}>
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

      <CustomerAddDialog open={addOpen} onClose={() => setAddOpen(false)} onCreated={load} />

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleteLoading) setDeleteTarget(null);
        }}
      >
        <DialogTitle>Delete customer?</DialogTitle>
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

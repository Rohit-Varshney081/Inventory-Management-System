import { useCallback, useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  Autocomplete,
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
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddShoppingCartIcon from "@mui/icons-material/AddShoppingCart";
import { API } from "../../services/api.js";
import { formatMoney, parseNonNegativeDecimal } from "../../utils/decimal.js";

/**
 * @typedef {{ id: string; sku: string; name: string; quantity: number }} ProductOption
 * @typedef {{ id: string; name: string; email?: string | null }} CustomerOption
 * @typedef {{ product: ProductOption; quantity: number; unitPrice: string }} CartLine
 */

function customerLabel(c) {
  if (!c) return "";
  const email = c.email ? ` · ${c.email}` : "";
  return `${c.name}${email}`;
}

function productLabel(p) {
  if (!p) return "";
  return `${p.sku} — ${p.name} (stock ${p.quantity})`;
}

/**
 * @param {{ onCreated: () => Promise<void> | void }} props
 */
export default function OrderCreateForm({ onCreated }) {
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [catalogError, setCatalogError] = useState("");
  const [catalogLoading, setCatalogLoading] = useState(true);
  /** @type {[CartLine[], React.Dispatch<React.SetStateAction<CartLine[]>>]} */
  const [cart, setCart] = useState([]);
  const [picker, setPicker] = useState(/** @type {ProductOption | null} */ (null));
  const [submitError, setSubmitError] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: { customer: /** @type {CustomerOption | null} */ (null) },
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setCatalogError("");
      setCatalogLoading(true);
      try {
        const [cRes, pRes] = await Promise.all([
          API.customers({ page: 1, page_size: 200 }),
          API.products({ page: 1, page_size: 200, active_only: true }),
        ]);
        if (cancelled) return;
        setCustomers(cRes.data.items || []);
        setProducts(pRes.data.items || []);
      } catch (e) {
        if (!cancelled) setCatalogError(String(e.message));
      } finally {
        if (!cancelled) setCatalogLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const lineTotals = useMemo(() => {
    return cart.map((line) => {
      const unit = parseNonNegativeDecimal(line.unitPrice);
      if (Number.isNaN(unit)) return Number.NaN;
      return unit * line.quantity;
    });
  }, [cart]);

  const grandTotal = useMemo(() => {
    let sum = 0;
    for (const lt of lineTotals) {
      if (Number.isNaN(lt)) return Number.NaN;
      sum += lt;
    }
    return sum;
  }, [lineTotals]);

  const addProductToCart = useCallback((product) => {
    if (!product) return;
    setCart((prev) => {
      const ix = prev.findIndex((l) => l.product.id === product.id);
      if (ix >= 0) {
        const next = [...prev];
        const q = Math.min(next[ix].quantity + 1, product.quantity);
        next[ix] = { ...next[ix], quantity: Math.max(1, q) };
        return next;
      }
      return [...prev, { product, quantity: 1, unitPrice: "0" }];
    });
    setPicker(null);
  }, []);

  const removeLine = (productId) => {
    setCart((prev) => prev.filter((l) => l.product.id !== productId));
  };

  const updateLine = (productId, patch) => {
    setCart((prev) =>
      prev.map((l) => (l.product.id === productId ? { ...l, ...patch } : l)),
    );
  };

  const onSubmit = async (values) => {
    setSubmitError("");
    if (!values.customer) {
      setSubmitError("Select a customer.");
      return;
    }
    if (cart.length === 0) {
      setSubmitError("Add at least one product line.");
      return;
    }
    const items = [];
    for (const line of cart) {
      const unit = parseNonNegativeDecimal(line.unitPrice);
      if (Number.isNaN(unit)) {
        setSubmitError(`Invalid unit price for ${line.product.sku}.`);
        return;
      }
      if (!Number.isInteger(line.quantity) || line.quantity < 1) {
        setSubmitError(`Invalid quantity for ${line.product.sku}.`);
        return;
      }
      if (line.quantity > line.product.quantity) {
        setSubmitError(`Quantity exceeds available stock for ${line.product.sku} (${line.product.quantity}).`);
        return;
      }
      items.push({
        product_id: line.product.id,
        quantity: line.quantity,
        unit_price: unit.toFixed(4),
      });
    }
    try {
      await API.createOrder({
        customer_id: values.customer.id,
        items,
      });
      reset({ customer: null });
      setCart([]);
      await onCreated();
    } catch (e) {
      setSubmitError(String(e.message));
    }
  };

  return (
    <Paper sx={{ p: 2 }} variant="outlined">
      <Typography variant="h6" gutterBottom>
        New order
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Choose a customer, add products, set quantity and unit price per line. Totals update as you type. Products have no catalog price in IMS — enter the agreed unit price for each line.
      </Typography>

      {catalogError ? <Alert severity="warning" sx={{ mb: 2 }}>{catalogError}</Alert> : null}
      {submitError ? <Alert severity="error" sx={{ mb: 2 }}>{submitError}</Alert> : null}

      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack spacing={2}>
          <Controller
            name="customer"
            control={control}
            rules={{ required: "Select a customer" }}
            render={({ field, fieldState }) => (
              <Autocomplete
                options={customers}
                getOptionLabel={customerLabel}
                value={field.value}
                onChange={(_, v) => field.onChange(v)}
                onBlur={field.onBlur}
                loading={catalogLoading}
                disabled={catalogLoading && customers.length === 0}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Customer"
                    required
                    error={!!fieldState.error}
                    helperText={fieldState.error?.message}
                    inputRef={field.ref}
                  />
                )}
                isOptionEqualToValue={(a, b) => a.id === b.id}
              />
            )}
          />

          <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "flex-start" }}>
            <Autocomplete
              sx={{ flex: 1, minWidth: 280 }}
              value={picker}
              onChange={(_, v) => setPicker(v)}
              options={products}
              getOptionLabel={productLabel}
              loading={catalogLoading}
              disabled={catalogLoading && products.length === 0}
              renderInput={(params) => <TextField {...params} label="Add product" placeholder="Search SKU or name" />}
              isOptionEqualToValue={(a, b) => a.id === b.id}
            />
            <Button
              variant="outlined"
              startIcon={<AddShoppingCartIcon />}
              onClick={() => addProductToCart(picker)}
              disabled={!picker}
              sx={{ alignSelf: { xs: "stretch", md: "center" }, whiteSpace: "nowrap" }}
            >
              Add to order
            </Button>
          </Stack>

          {cart.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No line items yet. Pick a product above and click Add to order.
            </Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Product</TableCell>
                    <TableCell>SKU</TableCell>
                    <TableCell align="right">Stock</TableCell>
                    <TableCell align="right" width={120}>
                      Qty
                    </TableCell>
                    <TableCell align="right" width={140}>
                      Unit price
                    </TableCell>
                    <TableCell align="right" width={120}>
                      Line total
                    </TableCell>
                    <TableCell align="right" width={56} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {cart.map((line, idx) => {
                    const lt = lineTotals[idx];
                    return (
                      <TableRow key={line.product.id}>
                        <TableCell>{line.product.name}</TableCell>
                        <TableCell>{line.product.sku}</TableCell>
                        <TableCell align="right">{line.product.quantity}</TableCell>
                        <TableCell align="right">
                          <TextField
                            type="number"
                            size="small"
                            value={line.quantity}
                            onChange={(e) => {
                              let v = Number.parseInt(e.target.value, 10);
                              if (!Number.isFinite(v)) v = 1;
                              v = Math.max(1, Math.min(line.product.quantity, v));
                              updateLine(line.product.id, { quantity: v });
                            }}
                            slotProps={{ htmlInput: { min: 1, max: line.product.quantity, step: 1 } }}
                            sx={{ width: 100 }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <TextField
                            size="small"
                            value={line.unitPrice}
                            onChange={(e) => updateLine(line.product.id, { unitPrice: e.target.value })}
                            placeholder="0.00"
                            sx={{ width: 120 }}
                          />
                        </TableCell>
                        <TableCell align="right">{Number.isNaN(lt) ? "—" : formatMoney(lt)}</TableCell>
                        <TableCell align="right">
                          <IconButton size="small" aria-label="Remove line" color="error" onClick={() => removeLine(line.product.id)}>
                            <DeleteOutlineIcon fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          <Stack direction="row" justifyContent="flex-end" alignItems="baseline" spacing={2}>
            <Typography variant="subtitle1">Order total</Typography>
            <Typography variant="h6" component="span">
              {Number.isNaN(grandTotal) ? "—" : formatMoney(grandTotal)}
            </Typography>
          </Stack>

          <Box>
            <Button type="submit" variant="contained" disabled={isSubmitting || cart.length === 0}>
              Submit order
            </Button>
          </Box>
        </Stack>
      </Box>
    </Paper>
  );
}

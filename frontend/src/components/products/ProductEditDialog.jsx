import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  TextField,
} from "@mui/material";
import { API } from "../../services/api.js";

/**
 * @param {{
 *   open: boolean;
 *   product: { id: string; sku: string; name: string; description: string | null; uom: string; quantity: number; is_active: boolean } | null;
 *   onClose: () => void;
 *   onSaved: () => Promise<void> | void;
 * }} props
 */
export default function ProductEditDialog({ open, product, onClose, onSaved }) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      sku: "",
      name: "",
      description: "",
      uom: "ea",
      quantity: 0,
      is_active: true,
    },
  });

  useEffect(() => {
    if (open && product) {
      reset({
        sku: product.sku,
        name: product.name,
        description: product.description ?? "",
        uom: product.uom,
        quantity: product.quantity,
        is_active: product.is_active,
      });
      clearErrors();
    }
  }, [open, product, reset, clearErrors]);

  const onSubmit = async (values) => {
    if (!product) return;
    try {
      clearErrors("root");
      await API.updateProduct(product.id, {
        sku: values.sku.trim(),
        name: values.name.trim(),
        description: values.description?.trim() || null,
        uom: (values.uom || "ea").trim(),
        quantity: Number(values.quantity),
        is_active: Boolean(values.is_active),
      });
      onClose();
      await onSaved();
    } catch (e) {
      setError("root", { message: e.message || "Failed to update product" });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="edit-product-title">
      <DialogTitle id="edit-product-title">Edit product</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {errors.root ? <Alert severity="error">{errors.root.message}</Alert> : null}
            <TextField
              label="SKU"
              required
              fullWidth
              error={!!errors.sku}
              helperText={errors.sku?.message}
              {...register("sku", { required: "SKU is required", maxLength: { value: 64, message: "Max 64 characters" } })}
            />
            <TextField
              label="Name"
              required
              fullWidth
              error={!!errors.name}
              helperText={errors.name?.message}
              {...register("name", { required: "Name is required", maxLength: { value: 255, message: "Max 255 characters" } })}
            />
            <TextField
              label="UOM"
              required
              fullWidth
              error={!!errors.uom}
              helperText={errors.uom?.message}
              {...register("uom", { required: "UOM is required", minLength: { value: 1, message: "Required" }, maxLength: { value: 32, message: "Max 32 characters" } })}
            />
            <TextField
              label="Quantity on hand"
              type="number"
              fullWidth
              slotProps={{ htmlInput: { min: 0, step: 1 } }}
              error={!!errors.quantity}
              helperText={errors.quantity?.message}
              {...register("quantity", {
                required: "Quantity is required",
                valueAsNumber: true,
                min: { value: 0, message: "Must be 0 or greater" },
                validate: (v) => (Number.isFinite(v) ? true : "Invalid number"),
              })}
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              minRows={2}
              error={!!errors.description}
              helperText={errors.description?.message}
              {...register("description", { maxLength: { value: 2000, message: "Max 2000 characters" } })}
            />
            <Controller
              name="is_active"
              control={control}
              render={({ field }) => <FormControlLabel control={<Switch checked={field.value} onChange={(_, v) => field.onChange(v)} />} label="Active" />}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting || !product}>
            Save
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
} from "@mui/material";
import { API } from "../../services/api.js";

const defaults = {
  sku: "",
  name: "",
  description: "",
  uom: "ea",
  quantity: 0,
};

/**
 * @param {{ open: boolean; onClose: () => void; onCreated: () => Promise<void> | void }} props
 */
export default function ProductAddDialog({ open, onClose, onCreated }) {
  const {
    register,
    handleSubmit,
    reset,
    clearErrors,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: defaults });

  useEffect(() => {
    if (open) {
      reset(defaults);
      clearErrors();
    }
  }, [open, reset, clearErrors]);

  const onSubmit = async (values) => {
    try {
      clearErrors("root");
      await API.createProduct({
        sku: values.sku.trim(),
        name: values.name.trim(),
        description: values.description?.trim() || null,
        uom: (values.uom || "ea").trim(),
        quantity: Number(values.quantity),
      });
      onClose();
      await onCreated();
    } catch (e) {
      setError("root", { message: e.message || "Failed to create product" });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="add-product-title">
      <DialogTitle id="add-product-title">Add product</DialogTitle>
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
              fullWidth
              error={!!errors.uom}
              helperText={errors.uom?.message}
              {...register("uom", { maxLength: { value: 32, message: "Max 32 characters" } })}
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
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>
            Save
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

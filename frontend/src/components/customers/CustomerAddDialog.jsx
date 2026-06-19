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

const PHONE_HELP = "7–15 digits, optional + (spaces, dashes, parentheses allowed)";

const defaults = {
  name: "",
  email: "",
  phone: "",
};

function validatePhone(value) {
  const raw = value?.trim();
  if (!raw) return true;
  const digits = raw.replace(/[\s().-]/g, "");
  if (!/^\+?\d{7,15}$/.test(digits)) {
    return PHONE_HELP;
  }
  return true;
}

function validateEmail(value) {
  const t = value?.trim();
  if (!t) return true;
  if (t.length > 255) return "Max 255 characters";
  // Align with typical EmailStr checks; server is authoritative.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) {
    return "Enter a valid email address";
  }
  return true;
}

/**
 * @param {{ open: boolean; onClose: () => void; onCreated: () => Promise<void> | void }} props
 */
export default function CustomerAddDialog({ open, onClose, onCreated }) {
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
      const emailTrim = values.email?.trim() || "";
      const phoneTrim = values.phone?.trim() || "";
      await API.createCustomer({
        name: values.name.trim(),
        email: emailTrim || null,
        phone: phoneTrim || null,
      });
      onClose();
      await onCreated();
    } catch (e) {
      setError("root", { message: e.message || "Failed to create customer" });
    }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" aria-labelledby="add-customer-title">
      <DialogTitle id="add-customer-title">Add customer</DialogTitle>
      <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {errors.root ? <Alert severity="error">{errors.root.message}</Alert> : null}
            <TextField
              label="Name"
              required
              fullWidth
              autoFocus
              error={!!errors.name}
              helperText={errors.name?.message}
              {...register("name", {
                required: "Name is required",
                minLength: { value: 1, message: "Name is required" },
                maxLength: { value: 255, message: "Max 255 characters" },
              })}
            />
            <TextField
              label="Email"
              type="email"
              fullWidth
              autoComplete="email"
              error={!!errors.email}
              helperText={errors.email?.message || "Optional; must be unique"}
              {...register("email", { validate: validateEmail })}
            />
            <TextField
              label="Phone"
              fullWidth
              autoComplete="tel"
              error={!!errors.phone}
              helperText={errors.phone?.message || PHONE_HELP}
              {...register("phone", { maxLength: { value: 64, message: "Max 64 characters" }, validate: validatePhone })}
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

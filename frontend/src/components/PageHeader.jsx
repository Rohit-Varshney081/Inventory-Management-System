import { Stack, Typography } from "@mui/material";

/**
 * Consistent page title block for feature pages.
 */
export default function PageHeader({ title, subtitle }) {
  return (
    <Stack spacing={0.5} sx={{ mb: 2 }}>
      <Typography variant="h4" component="h1">
        {title}
      </Typography>
      {subtitle ? (
        <Typography variant="body2" color="text.secondary">
          {subtitle}
        </Typography>
      ) : null}
    </Stack>
  );
}

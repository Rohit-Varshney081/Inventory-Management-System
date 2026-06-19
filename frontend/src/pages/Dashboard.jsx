import { useEffect, useMemo, useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CircularProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import WarningAmberOutlinedIcon from "@mui/icons-material/WarningAmberOutlined";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { API } from "../services/api.js";
import PageHeader from "../components/PageHeader.jsx";
import { useDocumentTitle } from "../hooks/useDocumentTitle.js";

/** Matches backend `app.core.constants.LOW_STOCK_THRESHOLD` (active products, qty ≤ threshold). */
const LOW_STOCK_THRESHOLD = 10;

function MetricCard({ title, value, icon, subtitle, accent }) {
  return (
    <Card variant="outlined" sx={{ height: "100%", borderTop: 3, borderColor: accent }}>
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
          <Box>
            <Typography color="text.secondary" variant="body2" gutterBottom>
              {title}
            </Typography>
            <Typography variant="h4" component="p" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              {value}
            </Typography>
            {subtitle ? (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>
                {subtitle}
              </Typography>
            ) : null}
          </Box>
          <Box sx={{ color: accent, opacity: 0.9 }} aria-hidden>
            {icon}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  useDocumentTitle("Dashboard");
  const theme = useTheme();
  const [status, setStatus] = useState("");
  const [healthErr, setHealthErr] = useState("");
  const [summary, setSummary] = useState(null);
  const [summaryErr, setSummaryErr] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    API.health()
      .then((r) => {
        if (!cancelled) setStatus(r.data?.status || "unknown");
      })
      .catch((e) => {
        if (!cancelled) setHealthErr(String(e.message));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setSummaryLoading(true);
    API.dashboardSummary()
      .then((r) => {
        if (!cancelled) setSummary(r.data);
      })
      .catch((e) => {
        if (!cancelled) setSummaryErr(String(e.message));
      })
      .finally(() => {
        if (!cancelled) setSummaryLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const totalsChartData = useMemo(() => {
    if (!summary) return [];
    return [
      { name: "Products", value: summary.total_products },
      { name: "Customers", value: summary.total_customers },
      { name: "Orders", value: summary.total_orders },
    ];
  }, [summary]);

  const lowStockChartData = useMemo(() => {
    if (!summary?.low_stock_products?.length) return [];
    return summary.low_stock_products.map((p) => ({
      label: p.sku.length > 14 ? `${p.sku.slice(0, 12)}…` : p.sku,
      fullSku: p.sku,
      quantity: p.quantity,
    }));
  }, [summary]);

  const totalsBarFill = useMemo(
    () => ({
      Products: theme.palette.primary.main,
      Customers: theme.palette.secondary.main,
      Orders: theme.palette.success.main,
    }),
    [theme.palette.primary.main, theme.palette.secondary.main, theme.palette.success.main],
  );

  const lowStockBarColor = theme.palette.warning.main;

  const chartTick = { fill: theme.palette.text.secondary, fontSize: 12 };
  const gridStroke = theme.palette.mode === "dark" ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";

  return (
    <Stack spacing={3}>
      <PageHeader title="Dashboard" subtitle="Inventory and sales snapshot with live summary from the API." />

      {healthErr ? (
        <Alert severity="warning">API health check failed: {healthErr}</Alert>
      ) : (
        <Alert severity="success" variant="outlined">
          API status: {status || "…"}
        </Alert>
      )}

      {summaryErr ? (
        <Alert severity="error">Summary failed: {summaryErr}</Alert>
      ) : null}

      {summaryLoading ? (
        <Stack alignItems="center" justifyContent="center" sx={{ py: 6 }}>
          <CircularProgress aria-label="Loading dashboard summary" />
        </Stack>
      ) : null}

      {!summaryLoading && summary ? (
        <>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard
                title="Total products"
                value={summary.total_products}
                subtitle="All products in catalog"
                accent={theme.palette.primary.main}
                icon={<Inventory2OutlinedIcon sx={{ fontSize: 40 }} />}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard
                title="Total customers"
                value={summary.total_customers}
                subtitle="Registered customers"
                accent={theme.palette.secondary.main}
                icon={<PeopleOutlineIcon sx={{ fontSize: 40 }} />}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard
                title="Total orders"
                value={summary.total_orders}
                subtitle="All-time order count"
                accent={theme.palette.success.main}
                icon={<ReceiptLongOutlinedIcon sx={{ fontSize: 40 }} />}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard
                title="Low stock SKUs"
                value={summary.low_stock_products?.length ?? 0}
                subtitle={`Active products at qty ≤ ${LOW_STOCK_THRESHOLD}`}
                accent={theme.palette.warning.main}
                icon={<WarningAmberOutlinedIcon sx={{ fontSize: 40 }} />}
              />
            </Grid>
          </Grid>

          <Grid container spacing={2}>
            <Grid size={{ xs: 12, lg: 5 }}>
              <Card variant="outlined" sx={{ height: "100%" }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Entity totals
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    Comparative view of catalog, customers, and orders.
                  </Typography>
                  <Box sx={{ width: "100%", height: 280 }}>
                    <ResponsiveContainer>
                      <BarChart data={totalsChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="name" tick={chartTick} axisLine={{ stroke: gridStroke }} />
                        <YAxis allowDecimals={false} tick={chartTick} axisLine={{ stroke: gridStroke }} width={36} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: theme.palette.background.paper,
                            border: `1px solid ${theme.palette.divider}`,
                            borderRadius: 8,
                          }}
                          formatter={(v) => [v, "Count"]}
                        />
                        <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={56}>
                          {totalsChartData.map((row) => (
                            <Cell key={row.name} fill={totalsBarFill[row.name]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid size={{ xs: 12, lg: 7 }}>
              <Card variant="outlined" sx={{ height: "100%" }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Low stock products
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                    On-hand quantity for active products at or below {LOW_STOCK_THRESHOLD} units (same list as the table).
                  </Typography>
                  {lowStockChartData.length ? (
                    <Box
                      sx={{
                        width: "100%",
                        height: Math.min(420, Math.max(220, lowStockChartData.length * 28 + 80)),
                        minHeight: 220,
                      }}
                    >
                      <ResponsiveContainer>
                        <BarChart
                          layout="vertical"
                          data={lowStockChartData}
                          margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                          <XAxis type="number" allowDecimals={false} tick={chartTick} axisLine={{ stroke: gridStroke }} />
                          <YAxis
                            type="category"
                            dataKey="label"
                            width={88}
                            tick={{ ...chartTick, fontSize: 11 }}
                            axisLine={{ stroke: gridStroke }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: theme.palette.background.paper,
                              border: `1px solid ${theme.palette.divider}`,
                              borderRadius: 8,
                            }}
                            formatter={(v, _n, item) => [v, `Qty (${item?.payload?.fullSku ?? "SKU"})`]}
                          />
                          <Bar dataKey="quantity" fill={lowStockBarColor} radius={[0, 4, 4, 0]} maxBarSize={22} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  ) : (
                    <Typography color="text.secondary" sx={{ py: 2 }}>
                      No low-stock active products. Inventory looks healthy for this threshold.
                    </Typography>
                  )}
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Low stock detail
              </Typography>
              {summary.low_stock_products?.length ? (
                <Table size="small" aria-label="Low stock products">
                  <TableHead>
                    <TableRow>
                      <TableCell>SKU</TableCell>
                      <TableCell>Name</TableCell>
                      <TableCell align="right">Qty on hand</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {summary.low_stock_products.map((p) => (
                      <TableRow key={p.id} hover>
                        <TableCell sx={{ fontFamily: "monospace", fontSize: 13 }}>{p.sku}</TableCell>
                        <TableCell>{p.name}</TableCell>
                        <TableCell align="right">{p.quantity}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <Typography color="text.secondary">No rows to display.</Typography>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      <Typography variant="subtitle1" sx={{ mt: 1 }}>
        Quick links
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card variant="outlined" sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6">Products</Typography>
              <Typography color="text.secondary" variant="body2">
                Manage SKUs, stock, and catalog data.
              </Typography>
            </CardContent>
            <CardActions>
              <Button component={RouterLink} to="/products">
                Open
              </Button>
            </CardActions>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card variant="outlined" sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6">Customers</Typography>
              <Typography color="text.secondary" variant="body2">
                Create and search customers.
              </Typography>
            </CardContent>
            <CardActions>
              <Button component={RouterLink} to="/customers">
                Open
              </Button>
            </CardActions>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, md: 4 }}>
          <Card variant="outlined" sx={{ height: "100%" }}>
            <CardContent>
              <Typography variant="h6">Orders</Typography>
              <Typography color="text.secondary" variant="body2">
                Place orders and review history.
              </Typography>
            </CardContent>
            <CardActions>
              <Button component={RouterLink} to="/orders">
                Open
              </Button>
            </CardActions>
          </Card>
        </Grid>
      </Grid>
    </Stack>
  );
}

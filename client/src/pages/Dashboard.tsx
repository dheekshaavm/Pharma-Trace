import { useQuery } from "@tanstack/react-query";
import { useDrugs, useReorderSuggestions } from "@/hooks/use-drugs";
import { useOrders } from "@/hooks/use-orders";
import { useSuppliers } from "@/hooks/use-suppliers";
import { useInvoices } from "@/hooks/use-invoices";
import { useExpiringBatches } from "@/hooks/use-batches";
import { useNotifications } from "@/hooks/use-notifications";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import {
  DollarSign, AlertTriangle, Package, Truck, TrendingUp,
  Clock, ShoppingCart, RefreshCw, ChevronRight, Bell
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend
} from "recharts";

const PIE_COLORS = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))", "hsl(var(--chart-4))", "hsl(var(--chart-5))"];

function KPICard({ title, value, subtext, icon: Icon, color, trend }: any) {
  return (
    <Card className="border-border/50 hover:shadow-md transition-all duration-200">
      <CardContent className="p-5">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1.5">{title}</p>
            <h3 className="text-2xl font-bold leading-tight">{value}</h3>
            {subtext && <p className="text-xs text-muted-foreground mt-1.5">{subtext}</p>}
          </div>
          <div className={`p-2.5 rounded-xl ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
        {trend && (
          <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
            <TrendingUp className="w-3 h-3 text-accent" />
            <span>{trend}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: drugs = [], isLoading: drugsLoading } = useDrugs();
  const { data: orders = [] } = useOrders();
  const { data: suppliers = [] } = useSuppliers();
  const { data: invoices = [] } = useInvoices();
  const { data: expiringBatches = [] } = useExpiringBatches(60);
  const { data: notifications = [] } = useNotifications();
  const { data: reorderSuggestions = [] } = useReorderSuggestions();
  const { data: salesSummary } = useQuery<{ totalSales: number; totalInvoices: number; totalTax: number }>({ queryKey: ["/api/analytics/sales-summary"] });

  const isLoading = drugsLoading;

  const lowStockDrugs = drugs.filter(d => d.currentStock < d.minimumStock);
  const totalInventoryValue = drugs.reduce((a, d) => a + d.currentStock * Number(d.unitPrice), 0);
  const activeOrders = orders.filter(o => o.status === "pending" || o.status === "processing");
  const unreadNotifs = notifications.filter(n => !n.isRead).length;

  const categoryData = drugs.reduce((acc: any[], drug) => {
    const ex = acc.find(c => c.name === drug.category);
    if (ex) ex.stock += drug.currentStock;
    else acc.push({ name: drug.category, stock: drug.currentStock });
    return acc;
  }, []);

  const orderStatusData = [
    { name: "Pending", value: orders.filter(o => o.status === "pending").length },
    { name: "Processing", value: orders.filter(o => o.status === "processing").length },
    { name: "Delivered", value: orders.filter(o => o.status === "delivered").length },
  ].filter(d => d.value > 0);

  const recentInvoices = invoices.slice(-6).reverse();
  const salesTrend = recentInvoices.map((inv, i) => ({ day: `#${i + 1}`, revenue: Number(inv.grandTotal) }));

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted animate-pulse rounded" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="h-28 bg-card rounded-xl animate-pulse" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 h-72 bg-card rounded-xl animate-pulse" />
          <div className="h-72 bg-card rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      <Header title="Dashboard" />
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Welcome back — here's your pharmacy overview</p>
      </div>

      {/* Alerts banner */}
      {(lowStockDrugs.length > 0 || expiringBatches.length > 0) && (
        <div className="flex flex-wrap gap-3">
          {lowStockDrugs.length > 0 && (
            <Link href="/inventory">
              <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-700/50 rounded-lg px-4 py-2.5 cursor-pointer hover:shadow-sm transition-all text-sm font-medium">
                <AlertTriangle className="w-4 h-4" />
                {lowStockDrugs.length} drug{lowStockDrugs.length > 1 ? "s" : ""} low on stock
                <ChevronRight className="w-4 h-4" />
              </div>
            </Link>
          )}
          {expiringBatches.length > 0 && (
            <Link href="/reports">
              <div className="flex items-center gap-2 bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-700/50 rounded-lg px-4 py-2.5 cursor-pointer hover:shadow-sm transition-all text-sm font-medium">
                <Clock className="w-4 h-4" />
                {expiringBatches.length} batch{expiringBatches.length > 1 ? "es" : ""} expiring soon
                <ChevronRight className="w-4 h-4" />
              </div>
            </Link>
          )}
          {unreadNotifs > 0 && (
            <Link href="/notifications">
              <div className="flex items-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-700/50 rounded-lg px-4 py-2.5 cursor-pointer hover:shadow-sm transition-all text-sm font-medium">
                <Bell className="w-4 h-4" />
                {unreadNotifs} unread notification{unreadNotifs > 1 ? "s" : ""}
                <ChevronRight className="w-4 h-4" />
              </div>
            </Link>
          )}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Inventory Value" value={`$${totalInventoryValue.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`} subtext={`${drugs.length} products tracked`} icon={DollarSign} color="bg-primary/10 text-primary" trend={`${drugs.length} drugs in catalog`} />
        <KPICard title="Total Revenue" value={`$${(salesSummary?.totalSales ?? 0).toLocaleString("en-US", { minimumFractionDigits: 0 })}`} subtext={`${salesSummary?.totalInvoices ?? 0} invoices generated`} icon={TrendingUp} color="bg-accent/10 text-accent" />
        <KPICard title="Low Stock Alerts" value={String(lowStockDrugs.length)} subtext="Items below minimum" icon={AlertTriangle} color="bg-amber-500/10 text-amber-500" />
        <KPICard title="Active Orders" value={String(activeOrders.length)} subtext={`${suppliers.length} active suppliers`} icon={ShoppingCart} color="bg-purple-500/10 text-purple-500" />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Stock by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={categoryData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "var(--shadow-md)", fontSize: 12 }} />
                  <Bar dataKey="stock" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={52} name="Stock" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-60 flex items-center justify-center text-muted-foreground">No data</div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Order Status</CardTitle>
          </CardHeader>
          <CardContent>
            {orderStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie data={orderStatusData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                    {orderStatusData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "var(--shadow-md)", fontSize: 12 }} />
                  <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">No orders yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Sales trend */}
        <Card className="lg:col-span-2 border-border/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Recent Sales</CardTitle>
          </CardHeader>
          <CardContent>
            {salesTrend.length > 0 ? (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={salesTrend} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} dy={6} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                  <Tooltip formatter={(v: number) => [`$${v.toFixed(2)}`, "Revenue"]} contentStyle={{ borderRadius: "8px", border: "none", boxShadow: "var(--shadow-md)", fontSize: 12 }} />
                  <Line type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4, fill: "hsl(var(--primary))" }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-44 flex items-center justify-center text-muted-foreground text-sm">No sales data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Reorder Suggestions */}
        <Card className="border-border/50">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Reorder Suggestions</CardTitle>
            <Link href="/orders">
              <Button variant="ghost" size="sm" className="h-7 text-xs"><RefreshCw className="w-3 h-3 mr-1" />Order</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {reorderSuggestions.length === 0 ? (
              <div className="text-sm text-center py-8 text-muted-foreground">All stock levels are healthy</div>
            ) : (
              <div className="space-y-2">
                {reorderSuggestions.slice(0, 5).map(drug => (
                  <div key={drug.id} data-testid={`reorder-drug-${drug.id}`} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50 border border-border/50">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{drug.name}</p>
                      <p className="text-xs text-muted-foreground">{drug.currentStock}/{drug.minimumStock} units</p>
                    </div>
                    <Badge variant="outline" className="text-xs text-amber-600 border-amber-200 flex-shrink-0 ml-2">
                      +{drug.suggestedQty}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

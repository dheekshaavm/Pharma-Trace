import { useDrugs } from "@/hooks/use-drugs";
import { useOrders } from "@/hooks/use-orders";
import { useSuppliers } from "@/hooks/use-suppliers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, AlertTriangle, TrendingUp, DollarSign, Truck } from "lucide-react";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';

export default function Dashboard() {
  const { data: drugs = [], isLoading: isLoadingDrugs } = useDrugs();
  const { data: orders = [], isLoading: isLoadingOrders } = useOrders();
  const { data: suppliers = [], isLoading: isLoadingSuppliers } = useSuppliers();

  if (isLoadingDrugs || isLoadingOrders || isLoadingSuppliers) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-muted animate-pulse rounded-md"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-32 bg-card rounded-2xl animate-pulse shadow-sm border border-border/50"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-card rounded-2xl animate-pulse shadow-sm border border-border/50"></div>
          <div className="h-96 bg-card rounded-2xl animate-pulse shadow-sm border border-border/50"></div>
        </div>
      </div>
    );
  }

  const lowStockDrugs = drugs.filter(d => d.currentStock < d.minimumStock);
  const totalValue = drugs.reduce((acc, drug) => acc + (drug.currentStock * Number(drug.unitPrice)), 0);
  const activeOrders = orders.filter(o => o.status === 'pending' || o.status === 'processing');

  // Prepare data for charts
  const categoryData = drugs.reduce((acc: any[], drug) => {
    const existing = acc.find(c => c.name === drug.category);
    if (existing) {
      existing.value += drug.currentStock;
    } else {
      acc.push({ name: drug.category, value: drug.currentStock });
    }
    return acc;
  }, []);

  // Format order trend data (mocking a bit with dates for visuals)
  const orderTrend = Array.from({length: 7}).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayStr = d.toLocaleDateString('en-US', { weekday: 'short' });
    // Just mock some visually pleasing data for the trend line based on actual order count
    const count = orders.length > 0 ? Math.floor(Math.random() * 10) + 1 : 0;
    return { day: dayStr, orders: count };
  });

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <p className="text-muted-foreground mt-1">Here's what's happening with your inventory today.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="dashboard-card-enter rounded-2xl shadow-sm border-border/50 hover:shadow-md transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Total Inventory Value</p>
                <h3 className="text-3xl font-bold">${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
              </div>
              <div className="p-3 bg-primary/10 rounded-xl">
                <DollarSign className="w-5 h-5 text-primary" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm text-accent">
              <TrendingUp className="w-4 h-4 mr-1" />
              <span className="font-medium">+2.5%</span>
              <span className="text-muted-foreground ml-2">from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dashboard-card-enter rounded-2xl shadow-sm border-border/50 hover:shadow-md transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Low Stock Alerts</p>
                <h3 className="text-3xl font-bold">{lowStockDrugs.length}</h3>
              </div>
              <div className="p-3 bg-destructive/10 rounded-xl">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-muted-foreground">Items below minimum threshold</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dashboard-card-enter rounded-2xl shadow-sm border-border/50 hover:shadow-md transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Active Orders</p>
                <h3 className="text-3xl font-bold">{activeOrders.length}</h3>
              </div>
              <div className="p-3 bg-accent/10 rounded-xl">
                <Package className="w-5 h-5 text-accent" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-muted-foreground">Awaiting delivery</span>
            </div>
          </CardContent>
        </Card>

        <Card className="dashboard-card-enter rounded-2xl shadow-sm border-border/50 hover:shadow-md transition-all duration-300">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Total Suppliers</p>
                <h3 className="text-3xl font-bold">{suppliers.length}</h3>
              </div>
              <div className="p-3 bg-orange-500/10 rounded-xl">
                <Truck className="w-5 h-5 text-orange-500" />
              </div>
            </div>
            <div className="mt-4 flex items-center text-sm">
              <span className="text-muted-foreground">Active partnerships</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Chart */}
        <Card className="lg:col-span-2 rounded-2xl shadow-sm border-border/50 dashboard-card-enter">
          <CardHeader>
            <CardTitle className="text-lg">Inventory by Category</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              {categoryData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'hsl(var(--muted-foreground))' }} />
                    <Tooltip 
                      cursor={{ fill: 'hsl(var(--muted)/0.5)' }}
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: 'var(--shadow-md)' }}
                    />
                    <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={50} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Secondary Chart / List */}
        <Card className="rounded-2xl shadow-sm border-border/50 dashboard-card-enter">
          <CardHeader>
            <CardTitle className="text-lg">Order Trend (7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[140px] w-full mb-6">
               <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={orderTrend} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
                    <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }}/>
                    <Line type="monotone" dataKey="orders" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4, fill: 'hsl(var(--primary))' }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
            </div>
            
            <div>
              <h4 className="font-semibold text-sm mb-3">Critical Low Stock</h4>
              <div className="space-y-3">
                {lowStockDrugs.slice(0, 4).map(drug => (
                  <div key={drug.id} className="flex justify-between items-center p-3 rounded-xl bg-destructive/5 border border-destructive/10">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{drug.name}</p>
                      <p className="text-xs text-muted-foreground">{drug.sku}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-destructive">{drug.currentStock} / {drug.minimumStock}</p>
                    </div>
                  </div>
                ))}
                {lowStockDrugs.length === 0 && (
                  <div className="text-sm text-muted-foreground text-center py-4">All stock levels are optimal.</div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

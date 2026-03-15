import { useDrugs } from "@/hooks/use-drugs";
import { useSuppliers } from "@/hooks/use-suppliers";
import { useOrders } from "@/hooks/use-orders";
import { useInvoices } from "@/hooks/use-invoices";
import { useBatches, useExpiringBatches } from "@/hooks/use-batches";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download, FileText, TrendingUp, Package, AlertTriangle, Truck } from "lucide-react";
import { format } from "date-fns";
import * as XLSX from "xlsx";

function exportToExcel(data: any[], filename: string, sheetName = "Sheet1") {
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

function SectionCard({ title, icon: Icon, children, onExport }: { title: string; icon: any; children: React.ReactNode; onExport?: () => void }) {
  return (
    <Card className="border-border/50">
      <CardHeader className="pb-4 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="w-4 h-4 text-primary" />
          </div>
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
        {onExport && (
          <Button variant="outline" size="sm" onClick={onExport} data-testid={`button-export-${title.toLowerCase().replace(/\s+/g, '-')}`}>
            <Download className="w-4 h-4 mr-2" />Export
          </Button>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export default function Reports() {
  const { data: drugs = [] } = useDrugs();
  const { data: suppliers = [] } = useSuppliers();
  const { data: orders = [] } = useOrders();
  const { data: invoices = [] } = useInvoices();
  const { data: batches = [] } = useBatches();
  const { data: expiringBatches = [] } = useExpiringBatches(90);

  const totalInventoryValue = drugs.reduce((a, d) => a + d.currentStock * Number(d.unitPrice), 0);
  const totalRevenue = invoices.reduce((a, i) => a + Number(i.grandTotal), 0);
  const lowStockDrugs = drugs.filter(d => d.currentStock < d.minimumStock);

  const exportInventory = () => {
    exportToExcel(drugs.map(d => ({
      Name: d.name, SKU: d.sku, Category: d.category,
      "Current Stock": d.currentStock, "Minimum Stock": d.minimumStock,
      "Unit Price": `$${Number(d.unitPrice).toFixed(2)}`, Manufacturer: d.manufacturer,
      "Expiry Date": d.expiryDate ?? "N/A",
      "Value": `$${(d.currentStock * Number(d.unitPrice)).toFixed(2)}`,
    })), "Inventory_Report");
  };

  const exportSales = () => {
    exportToExcel(invoices.map(i => ({
      "Invoice #": i.invoiceNumber, Date: i.createdAt ? format(new Date(i.createdAt), "yyyy-MM-dd HH:mm") : "",
      Customer: i.customer?.name ?? "Walk-in", Subtotal: `$${Number(i.subtotal).toFixed(2)}`,
      Tax: `$${Number(i.taxAmount).toFixed(2)}`, Total: `$${Number(i.grandTotal).toFixed(2)}`, Status: i.status,
    })), "Sales_Report");
  };

  const exportExpiry = () => {
    exportToExcel(expiringBatches.map(b => ({
      Drug: b.drug?.name ?? "Unknown", "Batch #": b.batchNumber,
      Quantity: b.remainingQuantity, "Expiry Date": b.expiryDate,
      "Days Until Expiry": Math.ceil((new Date(b.expiryDate).getTime() - Date.now()) / 86400000),
      Supplier: b.supplier?.name ?? "N/A",
    })), "Expiry_Report");
  };

  const exportSuppliers = () => {
    exportToExcel(suppliers.map(s => ({
      Name: s.name, Contact: s.contactPerson ?? "N/A", Email: s.email, Phone: s.phone ?? "N/A",
      "Total Orders": s.totalOrders ?? 0, "Delivered": s.deliveredOrders ?? 0,
      "Delivery Rate": s.totalOrders ? `${Math.round(((s.deliveredOrders ?? 0) / s.totalOrders) * 100)}%` : "N/A",
      Rating: s.rating ?? "N/A",
    })), "Supplier_Report");
  };

  return (
    <div className="space-y-6">
      <Header title="Reports" />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground text-sm">Export and review system data</p>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Inventory Value", value: `$${totalInventoryValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`, icon: Package, color: "text-primary" },
          { label: "Total Revenue", value: `$${totalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}`, icon: TrendingUp, color: "text-accent" },
          { label: "Low Stock Items", value: String(lowStockDrugs.length), icon: AlertTriangle, color: "text-amber-500" },
          { label: "Expiring (90 days)", value: String(expiringBatches.length), icon: FileText, color: "text-orange-500" },
        ].map(kpi => (
          <Card key={kpi.label} className="border-border/50">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                <kpi.icon className={`w-5 h-5 ${kpi.color}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{kpi.label}</p>
                <p className="text-xl font-bold">{kpi.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="inventory">
        <TabsList className="h-9">
          <TabsTrigger value="inventory" className="text-xs">Inventory</TabsTrigger>
          <TabsTrigger value="sales" className="text-xs">Sales</TabsTrigger>
          <TabsTrigger value="expiry" className="text-xs">Expiry</TabsTrigger>
          <TabsTrigger value="suppliers" className="text-xs">Suppliers</TabsTrigger>
        </TabsList>

        <TabsContent value="inventory" className="mt-4">
          <SectionCard title="Inventory Report" icon={Package} onExport={exportInventory}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Drug Name</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Min Stock</TableHead>
                  <TableHead>Unit Price</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drugs.map(d => (
                  <TableRow key={d.id} data-testid={`report-drug-${d.id}`}>
                    <TableCell className="font-medium text-sm">{d.name}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{d.sku}</TableCell>
                    <TableCell><Badge variant="secondary" className="text-xs">{d.category}</Badge></TableCell>
                    <TableCell className={d.currentStock < d.minimumStock ? "text-destructive font-semibold" : ""}>{d.currentStock}</TableCell>
                    <TableCell className="text-muted-foreground">{d.minimumStock}</TableCell>
                    <TableCell>${Number(d.unitPrice).toFixed(2)}</TableCell>
                    <TableCell className="font-medium">${(d.currentStock * Number(d.unitPrice)).toFixed(2)}</TableCell>
                    <TableCell>
                      {d.currentStock < d.minimumStock
                        ? <Badge variant="destructive" className="text-xs">Low Stock</Badge>
                        : <Badge variant="outline" className="text-xs text-green-600">OK</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </SectionCard>
        </TabsContent>

        <TabsContent value="sales" className="mt-4">
          <SectionCard title="Sales Report" icon={TrendingUp} onExport={exportSales}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Items</TableHead>
                  <TableHead>Subtotal</TableHead>
                  <TableHead>Tax</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No invoices yet</TableCell></TableRow>
                ) : invoices.slice().reverse().map(inv => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-xs">{inv.invoiceNumber}</TableCell>
                    <TableCell className="text-sm">{inv.createdAt ? format(new Date(inv.createdAt), "dd MMM yyyy") : ""}</TableCell>
                    <TableCell className="text-sm">{inv.customer?.name ?? "Walk-in"}</TableCell>
                    <TableCell>{inv.items?.length ?? 0}</TableCell>
                    <TableCell>${Number(inv.subtotal).toFixed(2)}</TableCell>
                    <TableCell>${Number(inv.taxAmount).toFixed(2)}</TableCell>
                    <TableCell className="font-semibold">${Number(inv.grandTotal).toFixed(2)}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{inv.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </SectionCard>
        </TabsContent>

        <TabsContent value="expiry" className="mt-4">
          <SectionCard title="Expiry Report (Next 90 Days)" icon={AlertTriangle} onExport={exportExpiry}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Drug</TableHead>
                  <TableHead>Batch #</TableHead>
                  <TableHead>Qty Remaining</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead>Days Left</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Alert</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expiringBatches.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-green-600">No batches expiring in the next 90 days</TableCell></TableRow>
                ) : expiringBatches.map(b => {
                  const daysLeft = Math.ceil((new Date(b.expiryDate).getTime() - Date.now()) / 86400000);
                  return (
                    <TableRow key={b.id} data-testid={`report-expiry-${b.id}`}>
                      <TableCell className="font-medium text-sm">{b.drug?.name ?? "Unknown"}</TableCell>
                      <TableCell className="font-mono text-xs">{b.batchNumber}</TableCell>
                      <TableCell>{b.remainingQuantity}</TableCell>
                      <TableCell>{format(new Date(b.expiryDate), "dd MMM yyyy")}</TableCell>
                      <TableCell>
                        <span className={daysLeft <= 30 ? "text-destructive font-bold" : daysLeft <= 60 ? "text-amber-500 font-semibold" : ""}>
                          {daysLeft} days
                        </span>
                      </TableCell>
                      <TableCell className="text-sm">{b.supplier?.name ?? "N/A"}</TableCell>
                      <TableCell>
                        {daysLeft <= 30 ? <Badge variant="destructive" className="text-xs">Critical</Badge>
                          : daysLeft <= 60 ? <Badge className="text-xs bg-amber-500">Warning</Badge>
                          : <Badge variant="outline" className="text-xs">Notice</Badge>}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </SectionCard>
        </TabsContent>

        <TabsContent value="suppliers" className="mt-4">
          <SectionCard title="Supplier Performance Report" icon={Truck} onExport={exportSuppliers}>
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Supplier</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>Total Orders</TableHead>
                  <TableHead>Delivered</TableHead>
                  <TableHead>Delivery Rate</TableHead>
                  <TableHead>Rating</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {suppliers.map(s => {
                  const rate = s.totalOrders ? Math.round(((s.deliveredOrders ?? 0) / s.totalOrders) * 100) : null;
                  return (
                    <TableRow key={s.id} data-testid={`report-supplier-${s.id}`}>
                      <TableCell className="font-medium text-sm">{s.name}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{s.contactPerson ?? "N/A"}</TableCell>
                      <TableCell>{s.totalOrders ?? 0}</TableCell>
                      <TableCell>{s.deliveredOrders ?? 0}</TableCell>
                      <TableCell>
                        {rate !== null ? (
                          <span className={rate >= 90 ? "text-green-600 font-semibold" : rate >= 70 ? "text-amber-500 font-semibold" : "text-destructive font-semibold"}>
                            {rate}%
                          </span>
                        ) : "N/A"}
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">⭐ {Number(s.rating ?? 0).toFixed(1)}</span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </SectionCard>
        </TabsContent>
      </Tabs>
    </div>
  );
}

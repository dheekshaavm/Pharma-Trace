import { useState } from "react";
import { useOrders, useCreateOrder, useUpdateOrder, useDeleteOrder } from "@/hooks/use-orders";
import { useDrugs } from "@/hooks/use-drugs";
import { useSuppliers } from "@/hooks/use-suppliers";
import { Header } from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Plus, MoreVertical, Edit, Trash2, CheckCircle2, Clock, Truck, Package, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import type { InsertOrder, OrderWithDetails } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "Pending", color: "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400", icon: Clock },
  processing: { label: "Processing", color: "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400", icon: Package },
  shipped: { label: "Shipped", color: "bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400", icon: Truck },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle2 },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400", icon: AlertCircle },
};

function OrderForm({ order, onClose }: { order?: OrderWithDetails; onClose: () => void }) {
  const { data: drugs = [] } = useDrugs();
  const { data: suppliers = [] } = useSuppliers();
  const create = useCreateOrder();
  const update = useUpdateOrder();
  const { toast } = useToast();

  const [form, setForm] = useState({
    drugId: order?.drugId ? String(order.drugId) : "",
    supplierId: order?.supplierId ? String(order.supplierId) : "",
    quantity: order?.quantity ?? 0,
    status: order?.status ?? "pending",
    expectedDeliveryDate: order?.expectedDeliveryDate ?? "",
    notes: order?.notes ?? "",
    unitCost: order?.unitCost ?? "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...form, drugId: Number(form.drugId), supplierId: Number(form.supplierId), quantity: Number(form.quantity) };
      if (order) await update.mutateAsync({ id: order.id, ...payload } as any);
      else await create.mutateAsync(payload as any);
      toast({ title: order ? "Order updated" : "Order created" });
      onClose();
    } catch (err: any) { toast({ title: err.message || "Error", variant: "destructive" }); }
  };

  const isPending = create.isPending || update.isPending;
  const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target ? e.target.value : e }));

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5 col-span-2">
          <Label>Drug *</Label>
          <Select value={form.drugId} onValueChange={v => setForm(f => ({ ...f, drugId: v }))}>
            <SelectTrigger data-testid="select-drug"><SelectValue placeholder="Select drug" /></SelectTrigger>
            <SelectContent>{drugs.map(d => <SelectItem key={d.id} value={String(d.id)}>{d.name} (SKU: {d.sku})</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5 col-span-2">
          <Label>Supplier *</Label>
          <Select value={form.supplierId} onValueChange={v => setForm(f => ({ ...f, supplierId: v }))}>
            <SelectTrigger data-testid="select-supplier"><SelectValue placeholder="Select supplier" /></SelectTrigger>
            <SelectContent>{suppliers.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5"><Label>Quantity *</Label><Input data-testid="input-quantity" type="number" value={form.quantity} onChange={set("quantity")} required /></div>
        <div className="space-y-1.5"><Label>Unit Cost ($)</Label><Input data-testid="input-unitcost" type="number" step="0.01" value={form.unitCost ?? ""} onChange={set("unitCost")} /></div>
        <div className="space-y-1.5">
          <Label>Status</Label>
          <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
            <SelectTrigger data-testid="select-status"><SelectValue /></SelectTrigger>
            <SelectContent>{Object.entries(STATUS_CONFIG).map(([k, v]) => <SelectItem key={k} value={k}>{v.label}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5"><Label>Expected Delivery</Label><Input data-testid="input-delivery" type="date" value={form.expectedDeliveryDate ?? ""} onChange={set("expectedDeliveryDate")} /></div>
        <div className="space-y-1.5 col-span-2"><Label>Notes</Label><Input data-testid="input-notes" value={form.notes ?? ""} onChange={set("notes")} placeholder="Optional notes..." /></div>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : order ? "Update" : "Create Order"}</Button>
      </div>
    </form>
  );
}

export default function Orders() {
  const { data: orders = [], isLoading } = useOrders();
  const deleteOrder = useDeleteOrder();
  const { user } = useAuth();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<OrderWithDetails | null>(null);

  const canEdit = user?.role === "admin" || user?.role === "pharmacist";

  const filtered = orders.filter(o => {
    const matchSearch = o.drug?.name.toLowerCase().includes(search.toLowerCase()) || o.supplier?.name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || o.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const statusCounts = Object.keys(STATUS_CONFIG).reduce((a, k) => ({ ...a, [k]: orders.filter(o => o.status === k).length }), {} as Record<string, number>);

  return (
    <div className="space-y-5">
      <Header title="Supply Chain" onSearch={setSearch} searchValue={search} />
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Supply Chain Orders</h1>
          <p className="text-sm text-muted-foreground">{orders.length} total orders</p>
        </div>
        {canEdit && (
          <Dialog open={creating} onOpenChange={setCreating}>
            <DialogTrigger asChild>
              <Button data-testid="button-create-order"><Plus className="w-4 h-4 mr-2" />New Order</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Create Purchase Order</DialogTitle></DialogHeader><OrderForm onClose={() => setCreating(false)} /></DialogContent>
          </Dialog>
        )}
      </div>

      {/* Status KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {Object.entries(STATUS_CONFIG).map(([k, cfg]) => {
          const Icon = cfg.icon;
          return (
            <Card key={k} className={`border cursor-pointer transition-all ${statusFilter === k ? "ring-2 ring-primary" : "border-border/50 hover:shadow-sm"}`} onClick={() => setStatusFilter(statusFilter === k ? "all" : k)}>
              <CardContent className="p-4 flex items-center gap-2">
                <Icon className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">{cfg.label}</p>
                  <p className="text-xl font-bold">{statusCounts[k] ?? 0}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="border-border/50">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Drug</TableHead>
                  <TableHead>Supplier</TableHead>
                  <TableHead>Qty</TableHead>
                  <TableHead>Unit Cost</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Expected Delivery</TableHead>
                  <TableHead>Notes</TableHead>
                  {canEdit && <TableHead className="text-right">Actions</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No orders found</TableCell></TableRow>
                ) : filtered.map(order => {
                  const cfg = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending;
                  const StatusIcon = cfg.icon;
                  const total = order.unitCost ? Number(order.unitCost) * order.quantity : null;
                  return (
                    <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                      <TableCell className="font-medium text-sm">{order.drug?.name ?? "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{order.supplier?.name ?? "—"}</TableCell>
                      <TableCell className="font-semibold">{order.quantity}</TableCell>
                      <TableCell>{order.unitCost ? `$${Number(order.unitCost).toFixed(2)}` : "—"}</TableCell>
                      <TableCell>{total !== null ? `$${total.toFixed(2)}` : "—"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`text-xs ${cfg.color}`}>
                          <StatusIcon className="w-3 h-3 mr-1" />{cfg.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {order.expectedDeliveryDate ? format(new Date(order.expectedDeliveryDate), "dd MMM yyyy") : "—"}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-24 truncate">{order.notes ?? "—"}</TableCell>
                      {canEdit && (
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-more-${order.id}`}><MoreVertical className="w-4 h-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setEditing(order)}><Edit className="w-4 h-4 mr-2" />Edit</DropdownMenuItem>
                              {user?.role === "admin" && <DropdownMenuItem className="text-destructive" onClick={() => { if (confirm("Delete this order?")) deleteOrder.mutate(order.id); }}><Trash2 className="w-4 h-4 mr-2" />Delete</DropdownMenuItem>}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={open => !open && setEditing(null)}>
        <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Edit Order</DialogTitle></DialogHeader>{editing && <OrderForm order={editing} onClose={() => setEditing(null)} />}</DialogContent>
      </Dialog>
    </div>
  );
}

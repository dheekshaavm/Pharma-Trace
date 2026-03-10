import { useState } from "react";
import { useOrders, useCreateOrder, useUpdateOrder, useDeleteOrder } from "@/hooks/use-orders";
import { useDrugs } from "@/hooks/use-drugs";
import { useSuppliers } from "@/hooks/use-suppliers";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Plus, MoreVertical, Edit, Trash2, CheckCircle2, Clock, CalendarDays } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Orders() {
  const { data: orders = [], isLoading: loadingOrders } = useOrders();
  const { data: drugs = [] } = useDrugs();
  const { data: suppliers = [] } = useSuppliers();
  
  const createOrder = useCreateOrder();
  const updateOrder = useUpdateOrder();
  const deleteOrder = useDeleteOrder();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any>(null);
  
  const [selectedDrug, setSelectedDrug] = useState<string>("");
  const [selectedSupplier, setSelectedSupplier] = useState<string>("");
  const [selectedStatus, setSelectedStatus] = useState<string>("pending");

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      drugId: Number(selectedDrug),
      supplierId: Number(selectedSupplier),
      quantity: Number(formData.get('quantity')),
      status: selectedStatus,
      expectedDeliveryDate: formData.get('expectedDeliveryDate') as string || undefined,
    };
    createOrder.mutate(data, {
      onSuccess: () => {
        setIsAddOpen(false);
        setSelectedDrug("");
        setSelectedSupplier("");
        setSelectedStatus("pending");
      }
    });
  };

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      id: editingOrder.id,
      drugId: selectedDrug ? Number(selectedDrug) : editingOrder.drugId,
      supplierId: selectedSupplier ? Number(selectedSupplier) : editingOrder.supplierId,
      quantity: Number(formData.get('quantity')),
      status: selectedStatus,
      expectedDeliveryDate: formData.get('expectedDeliveryDate') as string || undefined,
    };
    updateOrder.mutate(data, {
      onSuccess: () => setEditingOrder(null)
    });
  };

  const openEdit = (order: any) => {
    setSelectedDrug(String(order.drugId));
    setSelectedSupplier(String(order.supplierId));
    setSelectedStatus(order.status);
    setEditingOrder(order);
  };

  const getStatusColor = (status: string) => {
    switch(status.toLowerCase()) {
      case 'completed': return "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20";
      case 'processing': return "bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border-blue-500/20";
      case 'cancelled': return "bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20";
      default: return "bg-orange-500/10 text-orange-600 hover:bg-orange-500/20 border-orange-500/20"; // pending
    }
  };

  const OrderForm = ({ defaultValues = {}, onSubmit, isLoading }: any) => (
    <form onSubmit={onSubmit} className="space-y-4 pt-4">
      <div className="space-y-2">
        <Label>Drug Item</Label>
        <Select value={selectedDrug} onValueChange={setSelectedDrug} required>
          <SelectTrigger className="rounded-xl">
            <SelectValue placeholder="Select a drug" />
          </SelectTrigger>
          <SelectContent>
            {drugs.map(d => (
              <SelectItem key={d.id} value={String(d.id)}>{d.name} ({d.sku})</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      <div className="space-y-2">
        <Label>Supplier</Label>
        <Select value={selectedSupplier} onValueChange={setSelectedSupplier} required>
          <SelectTrigger className="rounded-xl">
            <SelectValue placeholder="Select a supplier" />
          </SelectTrigger>
          <SelectContent>
            {suppliers.map(s => (
              <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="quantity">Quantity</Label>
          <Input id="quantity" name="quantity" type="number" defaultValue={defaultValues.quantity} required className="rounded-xl" min="1" />
        </div>
        <div className="space-y-2">
          <Label>Status</Label>
          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="rounded-xl">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="expectedDeliveryDate">Expected Delivery</Label>
        <Input 
          id="expectedDeliveryDate" 
          name="expectedDeliveryDate" 
          type="date" 
          defaultValue={defaultValues.expectedDeliveryDate ? format(new Date(defaultValues.expectedDeliveryDate), 'yyyy-MM-dd') : ''} 
          className="rounded-xl" 
        />
      </div>

      <Button type="submit" className="w-full rounded-xl mt-2" disabled={isLoading}>
        {isLoading ? "Saving..." : "Save Order"}
      </Button>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Supply Chain</h1>
          <p className="text-muted-foreground mt-1">Track purchase orders and incoming deliveries.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={(val) => {
          if(!val) {
            setSelectedDrug(""); setSelectedSupplier(""); setSelectedStatus("pending");
          }
          setIsAddOpen(val);
        }}>
          <DialogTrigger asChild>
            <Button className="rounded-xl shadow-md shadow-primary/20 hover:shadow-lg hover:-translate-y-0.5 transition-all">
              <Plus className="w-4 h-4 mr-2" /> Create Order
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] rounded-2xl">
            <DialogHeader>
              <DialogTitle>Create Purchase Order</DialogTitle>
            </DialogHeader>
            <OrderForm onSubmit={handleCreate} isLoading={createOrder.isPending} />
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-2xl shadow-sm border-border/50 overflow-hidden">
        <CardContent className="p-0">
          {loadingOrders ? (
            <div className="p-8 text-center text-muted-foreground">Loading orders...</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="font-semibold">Order ID</TableHead>
                    <TableHead className="font-semibold">Drug & Quantity</TableHead>
                    <TableHead className="font-semibold">Supplier</TableHead>
                    <TableHead className="font-semibold">Timeline</TableHead>
                    <TableHead className="font-semibold">Status</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No orders have been placed yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    orders.map((order) => (
                      <TableRow key={order.id} className="group hover:bg-muted/50 transition-colors">
                        <TableCell className="font-medium text-muted-foreground">
                          ORD-{String(order.id).padStart(4, '0')}
                        </TableCell>
                        <TableCell>
                          <div className="font-semibold text-foreground">{order.drug?.name || 'Unknown Drug'}</div>
                          <div className="text-sm text-muted-foreground">{order.quantity} units</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm font-medium">{order.supplier?.name || 'Unknown Supplier'}</div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm space-y-1">
                            {order.orderDate && (
                              <div className="flex items-center text-muted-foreground" title="Order Date">
                                <Clock className="w-3.5 h-3.5 mr-1.5" /> 
                                {format(new Date(order.orderDate), 'MMM d, yyyy')}
                              </div>
                            )}
                            {order.expectedDeliveryDate && (
                              <div className="flex items-center text-foreground font-medium" title="Expected Delivery">
                                <CalendarDays className="w-3.5 h-3.5 mr-1.5 text-primary" /> 
                                {format(new Date(order.expectedDeliveryDate), 'MMM d, yyyy')}
                              </div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`capitalize border ${getStatusColor(order.status)}`}>
                            {order.status === 'completed' && <CheckCircle2 className="w-3 h-3 mr-1" />}
                            {order.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl shadow-lg">
                              <DropdownMenuItem onClick={() => openEdit(order)} className="cursor-pointer">
                                <Edit className="w-4 h-4 mr-2" /> Edit Status/Details
                              </DropdownMenuItem>
                              <DropdownMenuItem 
                                className="text-destructive focus:text-destructive cursor-pointer"
                                onClick={() => {
                                  if (confirm("Are you sure you want to delete this order?")) {
                                    deleteOrder.mutate(order.id);
                                  }
                                }}
                              >
                                <Trash2 className="w-4 h-4 mr-2" /> Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editingOrder} onOpenChange={(open) => !open && setEditingOrder(null)}>
        <DialogContent className="sm:max-w-[500px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit Order ORD-{editingOrder ? String(editingOrder.id).padStart(4, '0') : ''}</DialogTitle>
          </DialogHeader>
          {editingOrder && (
            <OrderForm defaultValues={editingOrder} onSubmit={handleUpdate} isLoading={updateOrder.isPending} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

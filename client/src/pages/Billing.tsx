import { useState, useRef } from "react";
import { useDrugs } from "@/hooks/use-drugs";
import { useCustomers, useCreateCustomer } from "@/hooks/use-customers";
import { useCreateInvoice, useInvoices } from "@/hooks/use-invoices";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Plus, Minus, Trash2, Printer, Search, ShoppingCart, Receipt, User, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import type { Drug, InvoiceWithDetails } from "@shared/schema";

interface CartItem { drug: Drug; quantity: number; unitPrice: number; }

function InvoicePrint({ invoice }: { invoice: InvoiceWithDetails }) {
  return (
    <div className="p-8 bg-white text-black print-invoice" style={{ minWidth: 480 }}>
      <div className="text-center border-b border-gray-200 pb-4 mb-4">
        <h1 className="text-2xl font-bold">PharmaSync</h1>
        <p className="text-sm text-gray-500">Pharmacy Management System</p>
        <p className="text-sm text-gray-500">Tax Invoice</p>
      </div>
      <div className="flex justify-between mb-4 text-sm">
        <div>
          <p className="font-semibold">Invoice #: {invoice.invoiceNumber}</p>
          <p>Date: {format(new Date(invoice.createdAt!), "dd MMM yyyy, HH:mm")}</p>
          {invoice.customer && <p>Customer: {invoice.customer.name}</p>}
          {invoice.customer?.phone && <p>Phone: {invoice.customer.phone}</p>}
        </div>
        <div className="text-right">
          <Badge className="text-xs">{invoice.status.toUpperCase()}</Badge>
        </div>
      </div>
      <Table>
        <TableHeader>
          <TableRow><TableHead>#</TableHead><TableHead>Drug</TableHead><TableHead>Qty</TableHead><TableHead>Unit Price</TableHead><TableHead className="text-right">Total</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {invoice.items?.map((item, i) => (
            <TableRow key={item.id}>
              <TableCell>{i + 1}</TableCell>
              <TableCell>{item.drugName}</TableCell>
              <TableCell>{item.quantity}</TableCell>
              <TableCell>${Number(item.unitPrice).toFixed(2)}</TableCell>
              <TableCell className="text-right">${Number(item.totalPrice).toFixed(2)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="mt-4 space-y-1 text-sm border-t border-gray-200 pt-4">
        <div className="flex justify-between"><span>Subtotal:</span><span>${Number(invoice.subtotal).toFixed(2)}</span></div>
        <div className="flex justify-between"><span>Tax ({Number(invoice.taxRate).toFixed(0)}%):</span><span>${Number(invoice.taxAmount).toFixed(2)}</span></div>
        <div className="flex justify-between font-bold text-base border-t border-gray-200 pt-2 mt-2"><span>Grand Total:</span><span>${Number(invoice.grandTotal).toFixed(2)}</span></div>
      </div>
      <div className="mt-6 text-center text-xs text-gray-400">Thank you for your purchase!</div>
    </div>
  );
}

export default function Billing() {
  const { data: drugs = [] } = useDrugs();
  const { data: customers = [] } = useCustomers();
  const { data: invoices = [], isLoading: invLoading } = useInvoices();
  const createInvoice = useCreateInvoice();
  const createCustomer = useCreateCustomer();
  const { toast } = useToast();

  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [taxRate, setTaxRate] = useState(10);
  const [printInvoice, setPrintInvoice] = useState<InvoiceWithDetails | null>(null);
  const [newCustomer, setNewCustomer] = useState({ name: "", phone: "", email: "" });
  const [addingCustomer, setAddingCustomer] = useState(false);

  const filteredDrugs = drugs.filter(d =>
    d.currentStock > 0 &&
    (d.name.toLowerCase().includes(search.toLowerCase()) || d.sku.toLowerCase().includes(search.toLowerCase()) || d.category.toLowerCase().includes(search.toLowerCase()))
  );

  const addToCart = (drug: Drug) => {
    setCart(prev => {
      const exists = prev.find(i => i.drug.id === drug.id);
      if (exists) return prev.map(i => i.drug.id === drug.id ? { ...i, quantity: Math.min(i.quantity + 1, drug.currentStock) } : i);
      return [...prev, { drug, quantity: 1, unitPrice: Number(drug.unitPrice) }];
    });
  };

  const updateQty = (drugId: number, qty: number) => {
    if (qty <= 0) { setCart(prev => prev.filter(i => i.drug.id !== drugId)); return; }
    setCart(prev => prev.map(i => i.drug.id === drugId ? { ...i, quantity: Math.min(qty, i.drug.currentStock) } : i));
  };

  const subtotal = cart.reduce((a, i) => a + i.quantity * i.unitPrice, 0);
  const taxAmount = (subtotal * taxRate) / 100;
  const grandTotal = subtotal + taxAmount;

  const handleCheckout = async () => {
    if (cart.length === 0) { toast({ title: "Cart is empty", variant: "destructive" }); return; }
    try {
      const inv = await createInvoice.mutateAsync({
        customerId: selectedCustomerId || null,
        taxRate,
        notes: "",
        items: cart.map(i => ({ drugId: i.drug.id, drugName: i.drug.name, quantity: i.quantity, unitPrice: i.unitPrice })),
      });
      setCart([]);
      setSelectedCustomerId("");
      setPrintInvoice(inv);
      toast({ title: "Invoice created successfully!" });
    } catch (e: any) {
      toast({ title: e.message || "Error creating invoice", variant: "destructive" });
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAddCustomer = async () => {
    if (!newCustomer.name) return;
    const c = await createCustomer.mutateAsync(newCustomer as any);
    setSelectedCustomerId(String(c.id));
    setAddingCustomer(false);
    setNewCustomer({ name: "", phone: "", email: "" });
  };

  return (
    <div className="space-y-4">
      <Header title="Billing / POS" />
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pharmacy Billing</h1>
      </div>

      <Tabs defaultValue="pos">
        <TabsList>
          <TabsTrigger value="pos" data-testid="tab-pos"><ShoppingCart className="w-4 h-4 mr-2" />Point of Sale</TabsTrigger>
          <TabsTrigger value="history" data-testid="tab-history"><Receipt className="w-4 h-4 mr-2" />Invoice History</TabsTrigger>
        </TabsList>

        <TabsContent value="pos">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mt-4">
            {/* Drug search */}
            <div className="lg:col-span-3 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  data-testid="input-drug-search"
                  placeholder="Search drugs by name, SKU, or category..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
                {filteredDrugs.map(drug => (
                  <Card
                    key={drug.id}
                    data-testid={`card-drug-${drug.id}`}
                    className="border-border/50 cursor-pointer hover:border-primary/50 hover:shadow-sm transition-all"
                    onClick={() => addToCart(drug)}
                  >
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm truncate">{drug.name}</p>
                          <p className="text-xs text-muted-foreground">{drug.sku}</p>
                          <Badge variant="outline" className="text-xs mt-1">{drug.category}</Badge>
                        </div>
                        <div className="text-right flex-shrink-0">
                          <p className="font-bold text-primary">${Number(drug.unitPrice).toFixed(2)}</p>
                          <p className="text-xs text-muted-foreground">{drug.currentStock} in stock</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
                {filteredDrugs.length === 0 && (
                  <div className="col-span-2 text-center py-12 text-muted-foreground">
                    <ShoppingCart className="w-10 h-10 mx-auto mb-2 opacity-30" />
                    <p>No drugs found</p>
                  </div>
                )}
              </div>
            </div>

            {/* Cart / Checkout */}
            <div className="lg:col-span-2 space-y-4">
              <Card className="border-border/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShoppingCart className="w-4 h-4" />
                    Cart ({cart.length} items)
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Customer */}
                  <div className="space-y-1.5">
                    <Label className="text-xs">Customer (optional)</Label>
                    <div className="flex gap-2">
                      <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                        <SelectTrigger data-testid="select-customer" className="flex-1 h-8 text-sm">
                          <SelectValue placeholder="Walk-in customer" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map(c => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <Button variant="outline" size="sm" className="h-8 px-2" onClick={() => setAddingCustomer(true)}>
                        <Plus className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                    {addingCustomer && (
                      <div className="border rounded-lg p-3 space-y-2 bg-muted/30">
                        <Input placeholder="Name *" className="h-8 text-sm" value={newCustomer.name} onChange={e => setNewCustomer(f => ({ ...f, name: e.target.value }))} />
                        <Input placeholder="Phone" className="h-8 text-sm" value={newCustomer.phone} onChange={e => setNewCustomer(f => ({ ...f, phone: e.target.value }))} />
                        <Input placeholder="Email" className="h-8 text-sm" value={newCustomer.email} onChange={e => setNewCustomer(f => ({ ...f, email: e.target.value }))} />
                        <div className="flex gap-2">
                          <Button size="sm" className="h-7 text-xs" onClick={handleAddCustomer}>Add</Button>
                          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setAddingCustomer(false)}>Cancel</Button>
                        </div>
                      </div>
                    )}
                  </div>

                  <Separator />

                  {/* Cart items */}
                  <ScrollArea className="max-h-52">
                    {cart.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">Add items from the left panel</p>
                    ) : (
                      <div className="space-y-2">
                        {cart.map(item => (
                          <div key={item.drug.id} data-testid={`cart-item-${item.drug.id}`} className="flex items-center gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium truncate">{item.drug.name}</p>
                              <p className="text-xs text-muted-foreground">${item.unitPrice.toFixed(2)} each</p>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateQty(item.drug.id, item.quantity - 1)}><Minus className="w-3 h-3" /></Button>
                              <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                              <Button variant="outline" size="icon" className="h-6 w-6" onClick={() => updateQty(item.drug.id, item.quantity + 1)}><Plus className="w-3 h-3" /></Button>
                            </div>
                            <p className="text-xs font-semibold w-14 text-right">${(item.quantity * item.unitPrice).toFixed(2)}</p>
                            <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => setCart(c => c.filter(i => i.drug.id !== item.drug.id))}><X className="w-3 h-3" /></Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </ScrollArea>

                  <Separator />

                  {/* Tax */}
                  <div className="flex items-center gap-2">
                    <Label className="text-xs flex-1">Tax Rate (%)</Label>
                    <Input type="number" className="h-7 w-16 text-sm text-right" value={taxRate} onChange={e => setTaxRate(Number(e.target.value))} min={0} max={100} />
                  </div>

                  {/* Totals */}
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
                    <div className="flex justify-between text-muted-foreground"><span>Tax ({taxRate}%)</span><span>${taxAmount.toFixed(2)}</span></div>
                    <div className="flex justify-between font-bold text-base pt-1 border-t border-border"><span>Total</span><span className="text-primary">${grandTotal.toFixed(2)}</span></div>
                  </div>

                  <Button
                    data-testid="button-checkout"
                    className="w-full"
                    size="lg"
                    onClick={handleCheckout}
                    disabled={cart.length === 0 || createInvoice.isPending}
                  >
                    {createInvoice.isPending ? "Processing..." : `Checkout — $${grandTotal.toFixed(2)}`}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <div className="mt-4">
            <Card className="border-border/50">
              <CardContent className="p-0">
                {invLoading ? (
                  <div className="p-8 text-center text-muted-foreground">Loading invoices...</div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Invoice #</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Items</TableHead>
                        <TableHead>Total</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {invoices.length === 0 ? (
                        <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No invoices yet</TableCell></TableRow>
                      ) : invoices.slice().reverse().map(inv => (
                        <TableRow key={inv.id} data-testid={`row-invoice-${inv.id}`}>
                          <TableCell className="font-mono text-sm">{inv.invoiceNumber}</TableCell>
                          <TableCell className="text-sm">{format(new Date(inv.createdAt!), "dd MMM yyyy")}</TableCell>
                          <TableCell className="text-sm">{inv.customer?.name ?? "Walk-in"}</TableCell>
                          <TableCell className="text-sm">{inv.items?.length ?? 0}</TableCell>
                          <TableCell className="font-semibold">${Number(inv.grandTotal).toFixed(2)}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={`text-xs ${inv.status === "paid" ? "text-green-600 border-green-200 bg-green-50" : ""}`}>{inv.status}</Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button variant="ghost" size="sm" onClick={() => setPrintInvoice(inv)} data-testid={`button-print-${inv.id}`}>
                              <Printer className="w-4 h-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Print Dialog */}
      <Dialog open={!!printInvoice} onOpenChange={open => !open && setPrintInvoice(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Invoice Receipt</DialogTitle></DialogHeader>
          {printInvoice && <InvoicePrint invoice={printInvoice} />}
          <div className="flex justify-end gap-2 no-print">
            <Button variant="outline" onClick={() => setPrintInvoice(null)}>Close</Button>
            <Button onClick={handlePrint}><Printer className="w-4 h-4 mr-2" />Print</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

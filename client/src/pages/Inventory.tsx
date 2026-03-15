import { useState } from "react";
import { useDrugs, useCreateDrug, useUpdateDrug, useDeleteDrug } from "@/hooks/use-drugs";
import { useBatches, useCreateBatch, useDeleteBatch } from "@/hooks/use-batches";
import { useSuppliers } from "@/hooks/use-suppliers";
import { Header } from "@/components/layout/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Plus, MoreVertical, Edit, Trash2, AlertCircle, QrCode, Package, Layers } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format, differenceInDays } from "date-fns";
import { QRCodeCanvas } from "qrcode.react";
import type { Drug, InsertDrug, DrugBatch } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";

const CATEGORIES = ["Antibiotics", "Pain Relief", "Cardiovascular", "Diabetes", "Gastro", "Allergy", "Vitamins", "Other"];

function DrugForm({ drug, onClose }: { drug?: Drug; onClose: () => void }) {
  const create = useCreateDrug();
  const update = useUpdateDrug();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: drug?.name ?? "", sku: drug?.sku ?? "", category: drug?.category ?? "Antibiotics",
    description: drug?.description ?? "", currentStock: drug?.currentStock ?? 0,
    minimumStock: drug?.minimumStock ?? 10, unitPrice: drug?.unitPrice ?? "", manufacturer: drug?.manufacturer ?? "",
    expiryDate: drug?.expiryDate ?? "", reorderQuantity: drug?.reorderQuantity ?? 50,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (drug) await update.mutateAsync({ id: drug.id, ...form } as any);
      else await create.mutateAsync(form as any);
      toast({ title: drug ? "Drug updated" : "Drug added" });
      onClose();
    } catch (err: any) { toast({ title: err.message || "Error", variant: "destructive" }); }
  };

  const isPending = create.isPending || update.isPending;
  const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target ? e.target.value : e }));

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5 col-span-2"><Label>Drug Name *</Label><Input data-testid="input-drugname" value={form.name} onChange={set("name")} required /></div>
        <div className="space-y-1.5"><Label>SKU *</Label><Input data-testid="input-sku" value={form.sku} onChange={set("sku")} required /></div>
        <div className="space-y-1.5"><Label>Category *</Label>
          <Select value={form.category} onValueChange={v => setForm(f => ({ ...f, category: v }))}>
            <SelectTrigger data-testid="select-category"><SelectValue /></SelectTrigger>
            <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5"><Label>Manufacturer *</Label><Input data-testid="input-manufacturer" value={form.manufacturer} onChange={set("manufacturer")} required /></div>
        <div className="space-y-1.5"><Label>Unit Price ($) *</Label><Input data-testid="input-unitprice" type="number" step="0.01" value={form.unitPrice} onChange={set("unitPrice")} required /></div>
        <div className="space-y-1.5"><Label>Current Stock</Label><Input data-testid="input-stock" type="number" value={form.currentStock} onChange={set("currentStock")} /></div>
        <div className="space-y-1.5"><Label>Minimum Stock</Label><Input data-testid="input-minstock" type="number" value={form.minimumStock} onChange={set("minimumStock")} /></div>
        <div className="space-y-1.5"><Label>Reorder Qty</Label><Input data-testid="input-reorder" type="number" value={form.reorderQuantity} onChange={set("reorderQuantity")} /></div>
        <div className="space-y-1.5"><Label>Expiry Date</Label><Input data-testid="input-expiry" type="date" value={form.expiryDate ?? ""} onChange={set("expiryDate")} /></div>
        <div className="space-y-1.5 col-span-2"><Label>Description</Label><Textarea data-testid="input-description" value={form.description ?? ""} onChange={set("description")} rows={2} /></div>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : drug ? "Update" : "Add Drug"}</Button>
      </div>
    </form>
  );
}

function BatchForm({ drugId, suppliers, onClose }: { drugId: number; suppliers: any[]; onClose: () => void }) {
  const create = useCreateBatch();
  const { toast } = useToast();
  const [form, setForm] = useState({ batchNumber: "", quantity: 0, manufacturingDate: "", expiryDate: "", unitPrice: "", supplierId: "" });
  const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target ? e.target.value : e }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await create.mutateAsync({ ...form, drugId, quantity: Number(form.quantity), remainingQuantity: Number(form.quantity), supplierId: form.supplierId ? Number(form.supplierId) : null } as any);
      toast({ title: "Batch added" });
      onClose();
    } catch (err: any) { toast({ title: err.message || "Error", variant: "destructive" }); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5 col-span-2"><Label>Batch Number *</Label><Input data-testid="input-batchno" value={form.batchNumber} onChange={set("batchNumber")} required /></div>
        <div className="space-y-1.5"><Label>Quantity *</Label><Input data-testid="input-batchqty" type="number" value={form.quantity} onChange={set("quantity")} required /></div>
        <div className="space-y-1.5"><Label>Unit Cost ($) *</Label><Input data-testid="input-batchprice" type="number" step="0.01" value={form.unitPrice} onChange={set("unitPrice")} required /></div>
        <div className="space-y-1.5"><Label>Manufacturing Date</Label><Input data-testid="input-mfgdate" type="date" value={form.manufacturingDate} onChange={set("manufacturingDate")} /></div>
        <div className="space-y-1.5"><Label>Expiry Date *</Label><Input data-testid="input-batchexpiry" type="date" value={form.expiryDate} onChange={set("expiryDate")} required /></div>
        <div className="space-y-1.5 col-span-2">
          <Label>Supplier</Label>
          <Select value={form.supplierId} onValueChange={v => setForm(f => ({ ...f, supplierId: v }))}>
            <SelectTrigger data-testid="select-batchsupplier"><SelectValue placeholder="Select supplier" /></SelectTrigger>
            <SelectContent>{suppliers.map(s => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={create.isPending}>{create.isPending ? "Adding..." : "Add Batch"}</Button>
      </div>
    </form>
  );
}

function QRDialog({ drug }: { drug: Drug }) {
  const qrData = JSON.stringify({ id: drug.id, name: drug.name, sku: drug.sku, category: drug.category });
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-qr-${drug.id}`}><QrCode className="w-4 h-4" /></Button>
      </DialogTrigger>
      <DialogContent className="max-w-xs">
        <DialogHeader><DialogTitle>QR Code — {drug.name}</DialogTitle></DialogHeader>
        <div className="flex flex-col items-center gap-4 py-4">
          <QRCodeCanvas value={qrData} size={200} level="H" includeMargin />
          <div className="text-center text-sm text-muted-foreground space-y-0.5">
            <p className="font-medium text-foreground">{drug.name}</p>
            <p>SKU: {drug.sku}</p>
            <p>Category: {drug.category}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => window.print()}>Print QR Code</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function Inventory() {
  const { data: drugs = [], isLoading } = useDrugs();
  const { data: batches = [] } = useBatches();
  const { data: suppliers = [] } = useSuppliers();
  const deleteDrug = useDeleteDrug();
  const deleteBatch = useDeleteBatch();
  const { user } = useAuth();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [editing, setEditing] = useState<Drug | null>(null);
  const [creating, setCreating] = useState(false);
  const [batchDrugId, setBatchDrugId] = useState<number | null>(null);

  const canEdit = user?.role === "admin" || user?.role === "pharmacist";

  const filtered = drugs.filter(d => {
    const matchSearch = d.name.toLowerCase().includes(search.toLowerCase()) || d.sku.toLowerCase().includes(search.toLowerCase()) || d.manufacturer.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === "all" || d.category === categoryFilter;
    const matchStock = stockFilter === "all" || (stockFilter === "low" && d.currentStock < d.minimumStock) || (stockFilter === "ok" && d.currentStock >= d.minimumStock);
    return matchSearch && matchCat && matchStock;
  });

  const categories = [...new Set(drugs.map(d => d.category))];
  const lowStockCount = drugs.filter(d => d.currentStock < d.minimumStock).length;

  const expiryStatus = (dateStr: string | null) => {
    if (!dateStr) return null;
    const days = differenceInDays(new Date(dateStr), new Date());
    if (days < 0) return { label: "Expired", color: "text-destructive" };
    if (days <= 30) return { label: `${days}d`, color: "text-destructive" };
    if (days <= 90) return { label: `${days}d`, color: "text-amber-500" };
    return { label: format(new Date(dateStr), "MMM yyyy"), color: "text-muted-foreground" };
  };

  return (
    <div className="space-y-5">
      <Header title="Inventory" onSearch={setSearch} searchValue={search} />
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Drug Inventory</h1>
          <p className="text-sm text-muted-foreground">{drugs.length} drugs · {lowStockCount > 0 && <span className="text-amber-500">{lowStockCount} low stock</span>}</p>
        </div>
        {canEdit && (
          <Dialog open={creating} onOpenChange={setCreating}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-drug"><Plus className="w-4 h-4 mr-2" />Add Drug</Button>
            </DialogTrigger>
            <DialogContent className="max-w-xl"><DialogHeader><DialogTitle>Add New Drug</DialogTitle></DialogHeader><DrugForm onClose={() => setCreating(false)} /></DialogContent>
          </Dialog>
        )}
      </div>

      <Tabs defaultValue="drugs">
        <TabsList><TabsTrigger value="drugs" data-testid="tab-drugs"><Package className="w-4 h-4 mr-2" />Drugs</TabsTrigger><TabsTrigger value="batches" data-testid="tab-batches"><Layers className="w-4 h-4 mr-2" />Batches</TabsTrigger></TabsList>

        <TabsContent value="drugs" className="space-y-4 mt-4">
          <div className="flex gap-3 flex-wrap">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40 h-9 text-sm"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={stockFilter} onValueChange={setStockFilter}>
              <SelectTrigger className="w-36 h-9 text-sm"><SelectValue placeholder="Stock" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Stock</SelectItem>
                <SelectItem value="low">Low Stock</SelectItem>
                <SelectItem value="ok">OK</SelectItem>
              </SelectContent>
            </Select>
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
                      <TableHead>SKU</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Price</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead>Manufacturer</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No drugs found</TableCell></TableRow>
                    ) : filtered.map(drug => {
                      const expSt = expiryStatus(drug.expiryDate);
                      const isLow = drug.currentStock < drug.minimumStock;
                      return (
                        <TableRow key={drug.id} data-testid={`row-drug-${drug.id}`} className="hover:bg-muted/30">
                          <TableCell className="font-medium text-sm">{drug.name}</TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">{drug.sku}</TableCell>
                          <TableCell><Badge variant="secondary" className="text-xs">{drug.category}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <span className={`font-semibold text-sm ${isLow ? "text-destructive" : ""}`}>{drug.currentStock}</span>
                              <span className="text-xs text-muted-foreground">/ {drug.minimumStock}</span>
                              {isLow && <Tooltip><TooltipTrigger><AlertCircle className="w-3.5 h-3.5 text-amber-500" /></TooltipTrigger><TooltipContent>Below minimum stock</TooltipContent></Tooltip>}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">${Number(drug.unitPrice).toFixed(2)}</TableCell>
                          <TableCell className={`text-sm ${expSt?.color ?? ""}`}>{expSt?.label ?? "N/A"}</TableCell>
                          <TableCell className="text-sm text-muted-foreground">{drug.manufacturer}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <QRDialog drug={drug} />
                              {canEdit && (
                                <>
                                  <Button variant="ghost" size="sm" className="h-8 text-xs px-2" onClick={() => setBatchDrugId(drug.id)} data-testid={`button-addbatch-${drug.id}`}>
                                    <Plus className="w-3.5 h-3.5 mr-1" />Batch
                                  </Button>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-more-${drug.id}`}><MoreVertical className="w-4 h-4" /></Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={() => setEditing(drug)}><Edit className="w-4 h-4 mr-2" />Edit</DropdownMenuItem>
                                      {user?.role === "admin" && <DropdownMenuItem className="text-destructive" onClick={() => { if (confirm("Delete this drug?")) deleteDrug.mutate(drug.id); }}><Trash2 className="w-4 h-4 mr-2" />Delete</DropdownMenuItem>}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="batches" className="mt-4">
          <Card className="border-border/50">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Batch #</TableHead>
                    <TableHead>Drug</TableHead>
                    <TableHead>Quantity</TableHead>
                    <TableHead>Remaining</TableHead>
                    <TableHead>Mfg Date</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Supplier</TableHead>
                    {canEdit && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {batches.length === 0 ? (
                    <TableRow><TableCell colSpan={9} className="text-center py-8 text-muted-foreground">No batches yet. Add batches from the Drugs tab.</TableCell></TableRow>
                  ) : batches.map(batch => {
                    const expSt = expiryStatus(batch.expiryDate);
                    return (
                      <TableRow key={batch.id} data-testid={`row-batch-${batch.id}`}>
                        <TableCell className="font-mono text-xs">{batch.batchNumber}</TableCell>
                        <TableCell className="text-sm font-medium">{batch.drug?.name ?? "—"}</TableCell>
                        <TableCell>{batch.quantity}</TableCell>
                        <TableCell className={batch.remainingQuantity === 0 ? "text-muted-foreground line-through" : ""}>{batch.remainingQuantity}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{batch.manufacturingDate ? format(new Date(batch.manufacturingDate), "dd MMM yyyy") : "—"}</TableCell>
                        <TableCell className={`text-sm font-medium ${expSt?.color ?? ""}`}>{expSt?.label ?? "—"}</TableCell>
                        <TableCell>${Number(batch.unitPrice).toFixed(2)}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{batch.supplier?.name ?? "—"}</TableCell>
                        {canEdit && (
                          <TableCell className="text-right">
                            {user?.role === "admin" && (
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => { if (confirm("Delete this batch?")) deleteBatch.mutate(batch.id); }} data-testid={`button-deletebatch-${batch.id}`}><Trash2 className="w-4 h-4" /></Button>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Drug Dialog */}
      <Dialog open={!!editing} onOpenChange={open => !open && setEditing(null)}>
        <DialogContent className="max-w-xl"><DialogHeader><DialogTitle>Edit Drug</DialogTitle></DialogHeader>{editing && <DrugForm drug={editing} onClose={() => setEditing(null)} />}</DialogContent>
      </Dialog>

      {/* Add Batch Dialog */}
      <Dialog open={batchDrugId !== null} onOpenChange={open => !open && setBatchDrugId(null)}>
        <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Add Batch — {drugs.find(d => d.id === batchDrugId)?.name}</DialogTitle></DialogHeader>
          {batchDrugId && <BatchForm drugId={batchDrugId} suppliers={suppliers} onClose={() => setBatchDrugId(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

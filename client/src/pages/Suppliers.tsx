import { useState } from "react";
import { useSuppliers, useCreateSupplier, useUpdateSupplier, useDeleteSupplier } from "@/hooks/use-suppliers";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, MoreVertical, Edit, Trash2, Search, Mail, Phone, Star, Truck, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Supplier, InsertSupplier } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";

function SupplierForm({ supplier, onClose }: { supplier?: Supplier; onClose: () => void }) {
  const create = useCreateSupplier();
  const update = useUpdateSupplier();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: supplier?.name ?? "", contactPerson: supplier?.contactPerson ?? "",
    email: supplier?.email ?? "", phone: supplier?.phone ?? "",
    address: supplier?.address ?? "", notes: supplier?.notes ?? "",
    leadTimeDays: supplier?.leadTimeDays ?? 7, rating: supplier?.rating ?? "5.0",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (supplier) await update.mutateAsync({ id: supplier.id, ...form } as any);
      else await create.mutateAsync(form as any);
      toast({ title: supplier ? "Supplier updated" : "Supplier added" });
      onClose();
    } catch (err: any) { toast({ title: err.message || "Error", variant: "destructive" }); }
  };

  const isPending = create.isPending || update.isPending;
  const set = (k: string) => (e: any) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5 col-span-2"><Label>Company Name *</Label><Input data-testid="input-suppliername" value={form.name} onChange={set("name")} required /></div>
        <div className="space-y-1.5"><Label>Contact Person</Label><Input data-testid="input-contact" value={form.contactPerson} onChange={set("contactPerson")} /></div>
        <div className="space-y-1.5"><Label>Email *</Label><Input data-testid="input-email" type="email" value={form.email} onChange={set("email")} required /></div>
        <div className="space-y-1.5"><Label>Phone</Label><Input data-testid="input-phone" value={form.phone} onChange={set("phone")} /></div>
        <div className="space-y-1.5"><Label>Lead Time (days)</Label><Input data-testid="input-leadtime" type="number" value={form.leadTimeDays ?? ""} onChange={set("leadTimeDays")} /></div>
        <div className="space-y-1.5 col-span-2"><Label>Address</Label><Input data-testid="input-address" value={form.address ?? ""} onChange={set("address")} /></div>
        <div className="space-y-1.5 col-span-2"><Label>Notes</Label><Textarea data-testid="input-notes" value={form.notes ?? ""} onChange={set("notes")} rows={2} /></div>
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
        <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : supplier ? "Update" : "Add Supplier"}</Button>
      </div>
    </form>
  );
}

function PerformanceBar({ value, max = 100, color = "bg-primary" }: { value: number; max?: number; color?: string }) {
  const pct = Math.min(Math.round((value / max) * 100), 100);
  return (
    <div className="flex items-center gap-2">
      <Progress value={pct} className="h-1.5 flex-1" />
      <span className="text-xs font-medium w-10 text-right">{pct}%</span>
    </div>
  );
}

export default function Suppliers() {
  const { data: suppliers = [], isLoading } = useSuppliers();
  const deleteSupplier = useDeleteSupplier();
  const { user } = useAuth();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);

  const canEdit = user?.role === "admin" || user?.role === "pharmacist";

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.contactPerson ?? "").toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <Header title="Suppliers" onSearch={setSearch} searchValue={search} />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Supplier Management</h1>
          <p className="text-sm text-muted-foreground">{suppliers.length} registered suppliers</p>
        </div>
        {canEdit && (
          <Dialog open={creating} onOpenChange={setCreating}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-supplier"><Plus className="w-4 h-4 mr-2" />Add Supplier</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Add New Supplier</DialogTitle></DialogHeader><SupplierForm onClose={() => setCreating(false)} /></DialogContent>
          </Dialog>
        )}
      </div>

      <Tabs defaultValue="list">
        <TabsList><TabsTrigger value="list">Supplier List</TabsTrigger><TabsTrigger value="performance">Performance Analytics</TabsTrigger></TabsList>

        <TabsContent value="list" className="mt-4">
          <Card className="border-border/50">
            <CardContent className="p-0">
              {isLoading ? (
                <div className="p-8 text-center text-muted-foreground">Loading...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Supplier</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Lead Time</TableHead>
                      <TableHead>Orders</TableHead>
                      <TableHead>Rating</TableHead>
                      {canEdit && <TableHead className="text-right">Actions</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.length === 0 ? (
                      <TableRow><TableCell colSpan={8} className="text-center py-8 text-muted-foreground">No suppliers found</TableCell></TableRow>
                    ) : filtered.map(s => (
                      <TableRow key={s.id} data-testid={`row-supplier-${s.id}`}>
                        <TableCell className="font-semibold text-sm">{s.name}</TableCell>
                        <TableCell className="text-sm text-muted-foreground">{s.contactPerson ?? "—"}</TableCell>
                        <TableCell>
                          <a href={`mailto:${s.email}`} className="text-sm text-primary hover:underline flex items-center gap-1"><Mail className="w-3 h-3" />{s.email}</a>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{s.phone ? <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{s.phone}</span> : "—"}</TableCell>
                        <TableCell className="text-sm">{s.leadTimeDays ? `${s.leadTimeDays}d` : "—"}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <span className="font-medium">{s.totalOrders ?? 0}</span>
                            <span className="text-muted-foreground text-xs ml-1">({s.deliveredOrders ?? 0} done)</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="flex items-center gap-1 text-sm font-medium">
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                            {Number(s.rating ?? 0).toFixed(1)}
                          </span>
                        </TableCell>
                        {canEdit && (
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8" data-testid={`button-more-${s.id}`}><MoreVertical className="w-4 h-4" /></Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setEditing(s)}><Edit className="w-4 h-4 mr-2" />Edit</DropdownMenuItem>
                                {user?.role === "admin" && <DropdownMenuItem className="text-destructive" onClick={() => { if (confirm("Delete this supplier?")) deleteSupplier.mutate(s.id); }}><Trash2 className="w-4 h-4 mr-2" />Delete</DropdownMenuItem>}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {suppliers.map(s => {
              const total = s.totalOrders ?? 0;
              const delivered = s.deliveredOrders ?? 0;
              const rate = total > 0 ? Math.round((delivered / total) * 100) : 0;
              return (
                <Card key={s.id} data-testid={`card-supplier-${s.id}`} className="border-border/50 hover:shadow-md transition-all">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <CardTitle className="text-base">{s.name}</CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">{s.contactPerson ?? s.email}</p>
                      </div>
                      <div className="flex items-center gap-1 text-sm font-semibold">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        {Number(s.rating ?? 0).toFixed(1)}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-muted/50 rounded-lg p-2">
                        <p className="text-xs text-muted-foreground">Orders</p>
                        <p className="font-bold text-lg">{total}</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-2">
                        <p className="text-xs text-muted-foreground">Delivered</p>
                        <p className="font-bold text-lg text-green-600">{delivered}</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-2">
                        <p className="text-xs text-muted-foreground">Lead Time</p>
                        <p className="font-bold text-lg">{s.leadTimeDays ?? "—"}<span className="text-xs font-normal text-muted-foreground">d</span></p>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Delivery Rate</span>
                        <span className={rate >= 90 ? "text-green-600 font-semibold" : rate >= 70 ? "text-amber-500 font-semibold" : "text-destructive font-semibold"}>{rate}%</span>
                      </div>
                      <Progress value={rate} className="h-2" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1">
                      <Mail className="w-3.5 h-3.5" /><span className="truncate">{s.email}</span>
                    </div>
                    {s.notes && <p className="text-xs text-muted-foreground border-t border-border pt-2">{s.notes}</p>}
                  </CardContent>
                </Card>
              );
            })}
            {suppliers.length === 0 && (
              <div className="col-span-3 text-center py-12 text-muted-foreground">
                <Truck className="w-12 h-12 mx-auto mb-2 opacity-30" />
                <p>No suppliers yet. Add your first supplier.</p>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={!!editing} onOpenChange={open => !open && setEditing(null)}>
        <DialogContent className="max-w-lg"><DialogHeader><DialogTitle>Edit Supplier</DialogTitle></DialogHeader>{editing && <SupplierForm supplier={editing} onClose={() => setEditing(null)} />}</DialogContent>
      </Dialog>
    </div>
  );
}

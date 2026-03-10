import { useState } from "react";
import { useDrugs, useCreateDrug, useUpdateDrug, useDeleteDrug } from "@/hooks/use-drugs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { Plus, Search, MoreVertical, Edit, Trash2, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Inventory() {
  const { data: drugs = [], isLoading } = useDrugs();
  const createDrug = useCreateDrug();
  const updateDrug = useUpdateDrug();
  const deleteDrug = useDeleteDrug();

  const [searchTerm, setSearchTerm] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingDrug, setEditingDrug] = useState<any>(null);

  const filteredDrugs = drugs.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    d.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries()) as any;
    
    // Handle optional empty date string
    if (!data.expiryDate) delete data.expiryDate;

    createDrug.mutate(data, {
      onSuccess: () => setIsAddOpen(false)
    });
  };

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries()) as any;
    
    if (!data.expiryDate) delete data.expiryDate;

    updateDrug.mutate({ id: editingDrug.id, ...data }, {
      onSuccess: () => setEditingDrug(null)
    });
  };

  const DrugForm = ({ defaultValues = {}, onSubmit, isLoading }: any) => (
    <form onSubmit={onSubmit} className="space-y-4 pt-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="name">Drug Name</Label>
          <Input id="name" name="name" defaultValue={defaultValues.name} required placeholder="Amoxicillin" className="rounded-xl" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="sku">SKU</Label>
          <Input id="sku" name="sku" defaultValue={defaultValues.sku} required placeholder="AMX-500" className="rounded-xl" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <Input id="category" name="category" defaultValue={defaultValues.category} required placeholder="Antibiotics" className="rounded-xl" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="manufacturer">Manufacturer</Label>
          <Input id="manufacturer" name="manufacturer" defaultValue={defaultValues.manufacturer} required placeholder="PharmaCorp" className="rounded-xl" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currentStock">Current Stock</Label>
          <Input id="currentStock" name="currentStock" type="number" defaultValue={defaultValues.currentStock ?? 0} required className="rounded-xl" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="minimumStock">Minimum Stock</Label>
          <Input id="minimumStock" name="minimumStock" type="number" defaultValue={defaultValues.minimumStock ?? 10} required className="rounded-xl" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="unitPrice">Unit Price ($)</Label>
          <Input id="unitPrice" name="unitPrice" type="number" step="0.01" defaultValue={defaultValues.unitPrice} required className="rounded-xl" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expiryDate">Expiry Date</Label>
          <Input id="expiryDate" name="expiryDate" type="date" defaultValue={defaultValues.expiryDate ? format(new Date(defaultValues.expiryDate), 'yyyy-MM-dd') : ''} className="rounded-xl" />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" defaultValue={defaultValues.description} className="rounded-xl resize-none" rows={3} />
      </div>
      <Button type="submit" className="w-full rounded-xl mt-2" disabled={isLoading}>
        {isLoading ? "Saving..." : "Save Drug"}
      </Button>
    </form>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Inventory</h1>
          <p className="text-muted-foreground mt-1">Manage drug catalog and monitor stock levels.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="rounded-xl shadow-md shadow-primary/20 hover:shadow-lg hover:-translate-y-0.5 transition-all">
              <Plus className="w-4 h-4 mr-2" /> Add Drug
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] rounded-2xl">
            <DialogHeader>
              <DialogTitle>Add New Drug</DialogTitle>
            </DialogHeader>
            <DrugForm onSubmit={handleCreate} isLoading={createDrug.isPending} />
          </DialogContent>
        </Dialog>
      </div>

      <Card className="rounded-2xl shadow-sm border-border/50 overflow-hidden">
        <div className="p-4 border-b border-border/50 bg-muted/30">
          <div className="relative max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder="Search inventory..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-background border-border shadow-sm rounded-xl focus-visible:ring-primary/20"
            />
          </div>
        </div>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center text-muted-foreground">Loading inventory...</div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="font-semibold">Drug Name</TableHead>
                    <TableHead className="font-semibold">SKU</TableHead>
                    <TableHead className="font-semibold">Category</TableHead>
                    <TableHead className="font-semibold text-right">Stock Level</TableHead>
                    <TableHead className="font-semibold text-right">Price</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDrugs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        No drugs found matching your search.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredDrugs.map((drug) => {
                      const isLowStock = drug.currentStock < drug.minimumStock;
                      return (
                        <TableRow key={drug.id} className="group hover:bg-muted/50 transition-colors">
                          <TableCell className="font-medium">
                            <div className="flex flex-col">
                              <span>{drug.name}</span>
                              <span className="text-xs text-muted-foreground">{drug.manufacturer}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground text-sm">{drug.sku}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="rounded-md font-medium bg-secondary text-secondary-foreground">
                              {drug.category}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {isLowStock && <AlertCircle className="w-4 h-4 text-destructive" />}
                              <span className={isLowStock ? "text-destructive font-bold" : "font-medium"}>
                                {drug.currentStock}
                              </span>
                              <span className="text-xs text-muted-foreground">/ {drug.minimumStock}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            ${Number(drug.unitPrice).toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="rounded-xl shadow-lg">
                                <DropdownMenuItem onClick={() => setEditingDrug(drug)} className="cursor-pointer">
                                  <Edit className="w-4 h-4 mr-2" /> Edit
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  className="text-destructive focus:text-destructive cursor-pointer"
                                  onClick={() => {
                                    if (confirm("Are you sure you want to delete this drug?")) {
                                      deleteDrug.mutate(drug.id);
                                    }
                                  }}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" /> Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editingDrug} onOpenChange={(open) => !open && setEditingDrug(null)}>
        <DialogContent className="sm:max-w-[600px] rounded-2xl">
          <DialogHeader>
            <DialogTitle>Edit Drug</DialogTitle>
          </DialogHeader>
          {editingDrug && (
            <DrugForm defaultValues={editingDrug} onSubmit={handleUpdate} isLoading={updateDrug.isPending} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

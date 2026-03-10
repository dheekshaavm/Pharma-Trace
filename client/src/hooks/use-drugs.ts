import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertDrug, type Drug } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function useDrugs() {
  return useQuery<Drug[]>({
    queryKey: [api.drugs.list.path],
    queryFn: async () => {
      const res = await fetch(api.drugs.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch drugs");
      return res.json();
    },
  });
}

export function useDrug(id: number) {
  return useQuery<Drug>({
    queryKey: [api.drugs.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.drugs.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return Promise.reject("Not found");
      if (!res.ok) throw new Error("Failed to fetch drug");
      return res.json();
    },
    enabled: !!id,
  });
}

export function useCreateDrug() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertDrug) => {
      // Coerce numeric values just in case forms sent strings
      const payload = {
        ...data,
        currentStock: Number(data.currentStock),
        minimumStock: Number(data.minimumStock),
        unitPrice: Number(data.unitPrice),
      };
      
      const res = await fetch(api.drugs.create.path, {
        method: api.drugs.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create drug");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.drugs.list.path] });
      toast({ title: "Success", description: "Drug added successfully." });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });
}

export function useUpdateDrug() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: Partial<InsertDrug> & { id: number }) => {
      const payload = { ...data };
      if (payload.currentStock !== undefined) payload.currentStock = Number(payload.currentStock);
      if (payload.minimumStock !== undefined) payload.minimumStock = Number(payload.minimumStock);
      if (payload.unitPrice !== undefined) payload.unitPrice = Number(payload.unitPrice);

      const url = buildUrl(api.drugs.update.path, { id });
      const res = await fetch(url, {
        method: api.drugs.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        credentials: "include",
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to update drug");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.drugs.list.path] });
      toast({ title: "Success", description: "Drug updated successfully." });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });
}

export function useDeleteDrug() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.drugs.delete.path, { id });
      const res = await fetch(url, {
        method: api.drugs.delete.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to delete drug");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.drugs.list.path] });
      toast({ title: "Success", description: "Drug deleted successfully." });
    },
    onError: (error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });
}

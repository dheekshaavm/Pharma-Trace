import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { InsertSupplier, Supplier } from "@shared/schema";

export function useSuppliers() {
  return useQuery<Supplier[]>({ queryKey: ["/api/suppliers"] });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<InsertSupplier>) => apiRequest("POST", "/api/suppliers", data).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/suppliers"] }),
  });
}

export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<InsertSupplier> & { id: number }) => apiRequest("PUT", `/api/suppliers/${id}`, data).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/suppliers"] }),
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/suppliers/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/suppliers"] }),
  });
}

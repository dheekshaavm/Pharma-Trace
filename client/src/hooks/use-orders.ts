import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { InsertOrder, OrderWithDetails } from "@shared/schema";

export function useOrders() {
  return useQuery<OrderWithDetails[]>({ queryKey: ["/api/orders"] });
}

export function useCreateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<InsertOrder>) => apiRequest("POST", "/api/orders", data).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/orders"] }); qc.invalidateQueries({ queryKey: ["/api/suppliers"] }); },
  });
}

export function useUpdateOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<InsertOrder> & { id: number }) => apiRequest("PUT", `/api/orders/${id}`, data).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/orders"] }); qc.invalidateQueries({ queryKey: ["/api/suppliers"] }); },
  });
}

export function useDeleteOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/orders/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/orders"] }),
  });
}

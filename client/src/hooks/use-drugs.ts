import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Drug, InsertDrug } from "@shared/schema";

export function useDrugs() {
  return useQuery<Drug[]>({ queryKey: ["/api/drugs"] });
}

export function useDrug(id: number) {
  return useQuery<Drug>({
    queryKey: ["/api/drugs", id],
    queryFn: () => fetch(`/api/drugs/${id}`, { credentials: "include" }).then(r => r.json()),
    enabled: !!id,
  });
}

export function useCreateDrug() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (drug: Partial<InsertDrug>) => apiRequest("POST", "/api/drugs", drug).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/drugs"] }),
  });
}

export function useUpdateDrug() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<InsertDrug> & { id: number }) => apiRequest("PUT", `/api/drugs/${id}`, data).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/drugs"] }),
  });
}

export function useDeleteDrug() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/drugs/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/drugs"] }),
  });
}

export function useReorderSuggestions() {
  return useQuery<Array<Drug & { suggestedQty: number }>>({ queryKey: ["/api/analytics/reorder-suggestions"] });
}

export function useLowStockDrugs() {
  return useQuery<Drug[]>({ queryKey: ["/api/analytics/low-stock"] });
}

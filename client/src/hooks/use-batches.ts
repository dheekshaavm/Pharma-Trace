import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { DrugBatch, InsertDrugBatch, DrugBatchWithDrug } from "@shared/schema";

export function useBatches() {
  return useQuery<DrugBatchWithDrug[]>({ queryKey: ["/api/batches"] });
}

export function useExpiringBatches(days = 90) {
  return useQuery<DrugBatchWithDrug[]>({ queryKey: ["/api/batches/expiring", days], queryFn: () => fetch(`/api/batches/expiring?days=${days}`).then(r => r.json()) });
}

export function useBatchesByDrug(drugId: number) {
  return useQuery<DrugBatch[]>({ queryKey: ["/api/batches/by-drug", drugId], queryFn: () => fetch(`/api/batches/by-drug/${drugId}`).then(r => r.json()), enabled: !!drugId });
}

export function useCreateBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (batch: Partial<InsertDrugBatch>) => apiRequest("POST", "/api/batches", batch).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/batches"] }); qc.invalidateQueries({ queryKey: ["/api/drugs"] }); },
  });
}

export function useUpdateBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<InsertDrugBatch> & { id: number }) => apiRequest("PUT", `/api/batches/${id}`, data).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/batches"] }); },
  });
}

export function useDeleteBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/batches/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/batches"] }); qc.invalidateQueries({ queryKey: ["/api/drugs"] }); },
  });
}

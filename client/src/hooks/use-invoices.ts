import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { InvoiceWithDetails } from "@shared/schema";

export function useInvoices() {
  return useQuery<InvoiceWithDetails[]>({ queryKey: ["/api/invoices"] });
}

export function useInvoice(id: number) {
  return useQuery<InvoiceWithDetails>({ queryKey: ["/api/invoices", id], queryFn: () => fetch(`/api/invoices/${id}`).then(r => r.json()), enabled: !!id });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/invoices", data).then(r => r.json()),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/invoices"] }); qc.invalidateQueries({ queryKey: ["/api/drugs"] }); qc.invalidateQueries({ queryKey: ["/api/notifications"] }); },
  });
}

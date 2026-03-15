import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Customer, InsertCustomer } from "@shared/schema";

export function useCustomers() {
  return useQuery<Customer[]>({ queryKey: ["/api/customers"] });
}

export function useCreateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (customer: InsertCustomer) => apiRequest("POST", "/api/customers", customer).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/customers"] }),
  });
}

export function useUpdateCustomer() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...data }: Partial<InsertCustomer> & { id: number }) => apiRequest("PUT", `/api/customers/${id}`, data).then(r => r.json()),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/customers"] }),
  });
}

import { useMutation, useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

type SessionResponse = { ok: true };

async function requestAdminSession(method: "GET" | "POST" | "DELETE", token?: string): Promise<SessionResponse> {
  const response = await fetch("/api/admin/session", {
    method,
    credentials: "same-origin",
    cache: "no-store",
    ...(token ? {
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    } : {}),
  });

  if (response.status === 204) return { ok: true };

  let payload: { ok?: unknown; error?: unknown };
  try {
    payload = await response.json() as typeof payload;
  } catch {
    throw new Error(`Resposta inválida do servidor (${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(typeof payload.error === "string" ? payload.error : "Não foi possível validar a sessão.");
  }
  if (payload.ok !== true) throw new Error("Resposta inválida do servidor.");
  return { ok: true };
}

export function useAdminSession() {
  return useQuery({
    queryKey: ["admin-session"],
    queryFn: () => requestAdminSession("GET"),
    staleTime: 30_000,
    retry: false,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  });
}

export function useCheckToken() {
  return useMutation({
    mutationFn: (token: string) => requestAdminSession("POST", token),
  });
}

export function useAdminLogout() {
  return useMutation({
    mutationFn: () => requestAdminSession("DELETE"),
  });
}

export function useAdminSummary() {
  return useQuery(
    orpc.admin.summary.queryOptions({ input: {}, staleTime: 15_000 })
  );
}

export function useAdminOrders(enabled: boolean, status?: string) {
  return useQuery(
    orpc.admin.orders.queryOptions({
      input: { status: status as never },
      enabled: Boolean(enabled),
      staleTime: 15_000,
    })
  );
}

export function useAdminLeads(kind?: string) {
  return useQuery(
    orpc.admin.leads.queryOptions({
      input: { kind },
      staleTime: 15_000,
    })
  );
}

export function useSetStatus() {
  return useMutation(orpc.admin.setStatus.mutationOptions());
}

export function useShipOrder() {
  return useMutation(orpc.admin.ship.mutationOptions());
}

export function useRetryConfirmation() {
  return useMutation(orpc.admin.retryConfirmation.mutationOptions());
}

export function useAdminMerch() {
  return useQuery(
    orpc.admin.merchList.queryOptions({ input: {}, staleTime: 5_000 })
  );
}

export function useSaveMerch() {
  return useMutation(orpc.admin.merchSave.mutationOptions());
}

export function useRemoveMerch() {
  return useMutation(orpc.admin.merchRemove.mutationOptions());
}

export function useAdminCoffees() {
  return useQuery(
    orpc.admin.coffeeList.queryOptions({ input: {}, staleTime: 5_000 })
  );
}

export function useSaveCoffee() {
  return useMutation(orpc.admin.coffeeSave.mutationOptions());
}

export function useRemoveCoffee() {
  return useMutation(orpc.admin.coffeeRemove.mutationOptions());
}

export function useRetryPublication() {
  return useMutation(orpc.admin.retryPublication.mutationOptions());
}

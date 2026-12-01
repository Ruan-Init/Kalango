import { useMutation, useQuery } from "@tanstack/react-query";
import { orpc } from "../lib/api";

/** Integração com o Bling — protegida pela sessão administrativa HttpOnly. */

export function useBlingStatus() {
  return useQuery(
    orpc.bling.status.queryOptions({
      input: {},
      staleTime: 10_000,
      refetchOnWindowFocus: "always",
      refetchInterval: (q) => (q.state.data?.syncing ? 3_000 : false),
    })
  );
}

export function useBlingOptions(enabled: boolean) {
  return useQuery(
    orpc.bling.options.queryOptions({
      input: {},
      enabled,
      staleTime: 5 * 60_000,
      retry: false,
    })
  );
}

export function useBlingAuthorizeUrl() {
  return useMutation(orpc.bling.authorizeUrl.mutationOptions());
}

export function useBlingDisconnect() {
  return useMutation(orpc.bling.disconnect.mutationOptions());
}

export function useBlingSaveSettings() {
  return useMutation(orpc.bling.saveSettings.mutationOptions());
}

export function useBlingSync() {
  return useMutation(orpc.bling.sync.mutationOptions());
}

export function useBlingPushOrder() {
  return useMutation(orpc.bling.pushOrder.mutationOptions());
}

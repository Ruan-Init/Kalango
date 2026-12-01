import { useEffect, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Copy, PackageCheck, Search, UserRound } from "lucide-react";
import { useGetOrder, useGoogleAccount } from "../queries/orders";
import {
  getOrderReferences,
  getOrderToken,
} from "../lib/order-access";
import { brl } from "../lib/format";
import { useSeo } from "../lib/seo";

interface PublicOrder {
  reference: string;
  status: string;
  paymentStatus: string | null;
  paid: boolean;
  shippingTrackingCode: string | null;
  shippingMethod: string;
  shippingCents: number;
  subtotalCents: number;
  totalCents: number;
  createdAt: Date;
  items: {
    name: string;
    grind: string;
    quantity: number;
  }[];
}

interface GoogleProfile {
  name: string;
  email: string;
  picture: string | null;
}

interface GoogleCredentialResponse {
  credential: string;
}

interface GoogleIdentity {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
        ux_mode?: "popup" | "redirect";
        context?: "signin" | "signup" | "use";
      }) => void;
      renderButton: (
        element: HTMLElement,
        options: { theme: string; size: string; text: string; shape: string }
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleIdentity;
  }
}

const STATUS: Record<string, string> = {
  pending_payment: "Aguardando pagamento",
  paid: "Pagamento confirmado",
  roasting: "Em torra",
  shipped: "Enviado",
  delivered: "Entregue",
  cancelled: "Cancelado",
};

const DEFAULT_GOOGLE_ALLOWED_ORIGINS = [
  "https://kalangocafe.com.br",
  "https://www.kalangocafe.com.br",
  "http://localhost:4200",
  "http://127.0.0.1:4200",
];

function normalizeOrigin(origin: string): string {
  try {
    return new URL(origin.trim()).origin;
  } catch {
    return "";
  }
}

function googleAllowedForCurrentOrigin(): boolean {
  const configured = (import.meta.env.VITE_GOOGLE_ALLOWED_ORIGINS as string | undefined)
    ?.split(",")
    .map(normalizeOrigin)
    .filter(Boolean) ?? [];
  const allowed = new Set([...DEFAULT_GOOGLE_ALLOWED_ORIGINS, ...configured]);
  return allowed.has(window.location.origin);
}

export default function Cliente() {
  useSeo({
    title: "Minha área",
    description: "Acompanhe seus pedidos e códigos de envio.",
    path: "/cliente",
    noindex: true,
  });

  const getOrderAsync = useGetOrder().mutateAsync;
  const googleAccountAsync = useGoogleAccount().mutateAsync;
  const [orders, setOrders] = useState<PublicOrder[]>([]);
  const [profile, setProfile] = useState<GoogleProfile | null>(null);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const references = getOrderReferences();

    Promise.all(references.map(async (reference) => {
      const token = getOrderToken(reference);
      if (!token) return null;
      try {
        return await getOrderAsync({ reference, token });
      } catch {
        return null;
      }
    })).then((loaded) => {
      if (!active) return;
      setOrders(loaded.filter((order): order is PublicOrder => order != null));
    });

    return () => {
      active = false;
    };
  }, [getOrderAsync]);

  useEffect(() => {
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
    if (!clientId || !googleAllowedForCurrentOrigin()) return;

    const startGoogle = () => {
      if (!window.google) return;
      window.google.accounts.id.initialize({
        client_id: clientId,
        ux_mode: "popup",
        context: "signin",
        callback: async (response) => {
          setGoogleError(null);
          try {
            const result = await googleAccountAsync({ credential: response.credential });
            setProfile(result.profile);
            setOrders(result.orders);
          } catch (error) {
            setGoogleError(error instanceof Error ? error.message : "Não foi possível entrar.");
          }
        },
      });
      const container = document.getElementById("google-signin");
      if (container) {
        container.innerHTML = "";
        window.google.accounts.id.renderButton(container, {
          theme: "filled_black",
          size: "large",
          text: "continue_with",
          shape: "pill",
        });
      }
    };

    const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", startGoogle);
      if (window.google) startGoogle();
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = startGoogle;
    document.head.appendChild(script);
  }, [googleAccountAsync]);

  async function copyTracking(code: string) {
    await navigator.clipboard.writeText(code);
    setCopied(code);
    window.setTimeout(() => setCopied(null), 1800);
  }

  const googleConfigured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);
  const googleOriginAllowed = googleAllowedForCurrentOrigin();

  return (
    <>
      <section className="grain relative overflow-hidden bg-ink pt-40 pb-16 text-cream md:pt-48">
        <div className="shell relative">
          <p className="label text-lime">Minha área</p>
          <h1 className="display mt-6 text-[13vw] leading-[0.86] md:text-[8vw]">
            Seus pedidos
          </h1>
        </div>
      </section>

      <main className="shell py-14 md:py-20">
        <div className="grid gap-10 lg:grid-cols-[280px_1fr]">
          <aside className="border border-ink/10 p-6">
            {profile ? (
              <>
                {profile.picture && (
                  <img
                    src={profile.picture}
                    alt=""
                    className="mb-4 size-16 rounded-full"
                    referrerPolicy="no-referrer"
                  />
                )}
                <p className="display text-xl">{profile.name}</p>
                <p className="mt-1 break-all text-sm text-muted">{profile.email}</p>
              </>
            ) : (
              <>
                <UserRound className="size-6 text-jungle" />
                <p className="display mt-4 text-xl">Entrar com Google</p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  Veja seus pedidos em qualquer dispositivo usando o mesmo e-mail da compra.
                </p>
                {googleConfigured && googleOriginAllowed ? (
                  <div id="google-signin" className="mt-5" />
                ) : (
                  <p className="mt-5 border border-gold/30 bg-gold/10 p-3 text-xs leading-5">
                    {!googleConfigured
                      ? "Login Google aguardando a configuração do Google Cloud."
                      : "Login Google indisponível neste domínio. Ele precisa ser autorizado no Google Cloud."}
                  </p>
                )}
                {googleError && <p className="mt-3 text-sm text-red-700">{googleError}</p>}
              </>
            )}
          </aside>

          <div>
            {orders.length === 0 ? (
              <div className="flex min-h-72 flex-col items-center justify-center border border-ink/10 px-6 text-center">
                <PackageCheck className="size-8 text-jungle" />
                <p className="display mt-5 text-3xl">Nenhum pedido encontrado</p>
                <p className="mt-2 max-w-md text-sm text-muted">
                  Se fez uma compra em outro dispositivo, entre com o Google ou abra o link completo recebido no e-mail.
                </p>
                <Link
                  to="/loja"
                  className="label mt-7 flex items-center gap-3 border border-ink px-6 py-3 hover:bg-ink hover:text-cream"
                >
                  Escolher cafés <ArrowRight className="size-4" />
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                {orders.map((order) => (
                  <article key={order.reference} className="border border-ink/10 p-5 md:p-7">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="label text-muted">{order.reference}</p>
                        <p className="display mt-2 text-2xl">
                          {STATUS[order.status] ?? "Pedido registrado"}
                        </p>
                      </div>
                      <p className="display text-xl">{brl(order.totalCents)}</p>
                    </div>

                    <div className="mt-6 divide-y divide-ink/10 border-y border-ink/10">
                      {order.items.map((item, index) => (
                        <div key={`${order.reference}-${index}`} className="flex justify-between gap-4 py-3">
                          <div>
                            <p className="font-medium">{item.name}</p>
                            <p className="mt-1 text-xs text-muted">{item.grind}</p>
                          </div>
                          <span className="label">× {item.quantity}</span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="label text-muted">Envio</p>
                        <p className="mt-1 text-sm">{order.shippingMethod}</p>
                      </div>
                      {order.shippingTrackingCode ? (
                        <div className="flex items-center gap-2">
                          <div>
                            <p className="label text-muted">Código de rastreio</p>
                            <p className="mt-1 font-mono text-sm">{order.shippingTrackingCode}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => copyTracking(order.shippingTrackingCode!)}
                            className="border border-ink/20 p-2.5 hover:border-jungle"
                            aria-label="Copiar código de rastreio"
                          >
                            {copied === order.shippingTrackingCode
                              ? <PackageCheck className="size-4 text-jungle" />
                              : <Copy className="size-4" />}
                          </button>
                        </div>
                      ) : (
                        <span className="flex items-center gap-2 text-sm text-muted">
                          <Search className="size-4" /> Código ainda não disponível
                        </span>
                      )}
                    </div>

                    <Link
                      to={`/pedido/${order.reference}`}
                      className="label mt-6 inline-flex items-center gap-2 text-jungle"
                    >
                      Ver detalhes <ArrowRight className="size-4" />
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

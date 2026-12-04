import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useRef, useState } from "react";
import { useFetcher, useRouteLoaderData } from "react-router";
import { Button } from "~/components/button";
import { Input } from "~/components/input";
import type { RootLoader } from "~/root";
import { usePrefixPathWithLocale } from "~/utils/locale";

type BackInStockResponse = { ok: boolean; error?: string };

export function BackInStockForm({
  variantId,
  availableForSale,
  enabled = true,
}: {
  variantId?: string | null;
  availableForSale?: boolean | null;
  enabled?: boolean;
}) {
  const { t } = useTranslation();
  const rootData = useRouteLoaderData<RootLoader>("root");
  const action = usePrefixPathWithLocale("/api/back-in-stock");
  const fetcher = useFetcher<BackInStockResponse>();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submittedVariantIdRef = useRef<string | null>(null);
  const currentVariantId = variantId ?? null;
  const showForm =
    enabled &&
    Boolean(rootData?.integrations?.klaviyo) &&
    Boolean(variantId) &&
    availableForSale === false;

  useEffect(() => {
    if (!fetcher.data || submittedVariantIdRef.current !== currentVariantId) {
      return;
    }
    if (fetcher.data.ok) {
      setError("");
      setMessage(t("product.backInStockSuccess"));
    } else {
      setMessage("");
      setError(fetcher.data.error || t("product.backInStockError"));
    }
  }, [currentVariantId, fetcher.data, t]);

  useEffect(() => {
    if (submittedVariantIdRef.current !== currentVariantId) {
      submittedVariantIdRef.current = null;
      setMessage("");
      setError("");
    }
  }, [currentVariantId]);

  if (!showForm) {
    return null;
  }

  return (
    <div className="space-y-3 rounded-lg border border-border p-4">
      <div>
        <p className="font-heading text-lg">{t("product.backInStockTitle")}</p>
        <p className="mt-1 text-sm text-text-subtle">
          {t("product.backInStockDescription")}
        </p>
      </div>
      <fetcher.Form
        method="POST"
        action={action}
        encType="multipart/form-data"
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={() => {
          submittedVariantIdRef.current = currentVariantId;
          setMessage("");
          setError("");
        }}
      >
        <input type="hidden" name="variantId" value={variantId ?? ""} />
        <Input
          required
          type="email"
          name="email"
          aria-label={t("product.backInStockEmail")}
          placeholder={t("product.backInStockEmail")}
          className="min-w-0 flex-1 border-border bg-background text-base focus-visible:ring-2 focus-visible:ring-text-primary"
        />
        <Button
          type="submit"
          className="shrink-0 px-5 font-normal"
          loading={fetcher.state === "submitting"}
          disabled={fetcher.state !== "idle"}
        >
          {t("product.backInStockNotify")}
        </Button>
      </fetcher.Form>
      {error || message ? (
        <div className="text-sm" aria-live="polite">
          {error ? <p className="text-red-700">{error}</p> : null}
          {message ? <p>{message}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

import { CircleNotchIcon, XIcon } from "@phosphor-icons/react";
import * as Dialog from "@radix-ui/react-dialog";
import { useLocale } from "@shopify/hydrogen/react";
import {
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { type SyntheticEvent, useCallback, useState } from "react";
import { useLocation } from "react-router";
import { Button, buttonVariants } from "~/components/button";
import { Input } from "~/components/input";
import { Link } from "~/components/link";
import { Money } from "~/components/money";
import { trackCheckoutStarted } from "~/components/root/analytics";
import {
  CART_CODES_PATH,
  CART_GIFT_CARDS_PATH,
  getLocalizedCartPath,
} from "~/utils/cart-code";
import { cn } from "~/utils/cn";
import {
  CartActionBanner,
  DiscountDialog,
  GiftCardDialog,
  NoteDialog,
  postGiftCards,
} from "./cart-summary-actions";
import { useCart, useCartActions, useCartForm } from "./cart-store";
import type { CartLayout, CartWithOptimistic } from "./cart-types";
import { useCartStore } from "./store";

export function CartSummary({
  cart,
  layout,
}: {
  cart: CartWithOptimistic;
  layout: CartLayout;
}) {
  const [customActionCount, setCustomActionCount] = useState(0);
  const handleCustomActionPending = useCallback((pending: boolean) => {
    setCustomActionCount((count) => Math.max(0, count + (pending ? 1 : -1)));
  }, []);
  const customActionPending = customActionCount > 0;

  return layout === "page" ? (
    <CartPageSummary
      cart={cart}
      customActionPending={customActionPending}
      onCustomActionPending={handleCustomActionPending}
    />
  ) : (
    <CartAsideSummary
      cart={cart}
      customActionPending={customActionPending}
      onCustomActionPending={handleCustomActionPending}
    />
  );
}

function useCartActionSettings() {
  const {
    enableCartNote,
    cartNoteButtonText,
    enableDiscountCode,
    discountCodeButtonText,
    enableGiftCard,
    giftCardButtonText,
  } = useThemeSettings();
  return {
    enableCartNote,
    cartNoteButtonText,
    enableDiscountCode,
    discountCodeButtonText,
    enableGiftCard,
    giftCardButtonText,
  };
}

function getCartDiscountSummary(cart: CartWithOptimistic) {
  const lineDiscountAmount = cart.lines.nodes.reduce(
    (total, line) =>
      total +
      (line.discountAllocations ?? []).reduce(
        (lineTotal, allocation) =>
          lineTotal + Number(allocation.discountedAmount.amount),
        0,
      ),
    0,
  );
  const discountAmount = cart.lines.nodes.reduce(
    (total, line) =>
      total +
      (line.allDiscountAllocations ?? []).reduce(
        (lineTotal, allocation) =>
          lineTotal + Number(allocation.discountedAmount.amount),
        0,
      ),
    0,
  );

  return {
    discountAmount,
    subtotalBeforeDiscounts: {
      amount: String(
        Number(cart.cost.subtotalAmount.amount) + lineDiscountAmount,
      ),
      currencyCode: cart.cost.subtotalAmount.currencyCode,
    },
    discountMoney: {
      amount: String(-discountAmount),
      currencyCode: cart.cost.subtotalAmount.currencyCode,
    },
  };
}

function handleCheckoutClick(
  event: SyntheticEvent<HTMLAnchorElement>,
  isCartUpdating: boolean,
) {
  if (isCartUpdating) {
    event.preventDefault();
    return;
  }

  trackCheckoutStarted();
}

function CartPageSummary({
  cart,
  customActionPending,
  onCustomActionPending,
}: {
  cart: CartWithOptimistic;
  customActionPending: boolean;
  onCustomActionPending: (pending: boolean) => void;
}) {
  const { t } = useTranslation();
  const settings = useCartActionSettings();
  const isStoreUpdating = useCart(
    (state) => state.pending.cost === true || state.revalidating === true,
  );
  const isCartUpdating = isStoreUpdating || customActionPending;
  const { cost, discountCodes, checkoutUrl, appliedGiftCards, note } = cart;
  const { discountAmount, subtotalBeforeDiscounts, discountMoney } =
    getCartDiscountSummary(cart);
  const hasApplicableDiscountCode = discountCodes.some(
    (discount) => discount.applicable,
  );

  return (
    <section
      aria-labelledby="cart-summary"
      className="flex w-full flex-col gap-4 rounded-xl bg-background-basic p-5 md:p-6"
    >
      <h2 id="cart-summary" className="sr-only">
        {t("cart.orderSummary")}
      </h2>
      <div className="flex items-center justify-between text-sm">
        <span className="font-body text-base leading-[160%] font-semibold tracking-[-0.16px] text-text">
          {t("cart.subtotal")}
        </span>
        <Money
          data={subtotalBeforeDiscounts}
          className={cn("transition-opacity", isCartUpdating && "opacity-50")}
        />
      </div>

      <PageCartCodeForm
        enabled={settings.enableDiscountCode || settings.enableGiftCard}
        label={
          settings.enableDiscountCode && settings.enableGiftCard
            ? t("cart.code")
            : settings.enableDiscountCode
              ? settings.discountCodeButtonText || t("cart.discountCode")
              : settings.giftCardButtonText || t("cart.giftCardCode")
        }
        allowDiscountCode={Boolean(settings.enableDiscountCode)}
        allowGiftCard={Boolean(settings.enableGiftCard)}
        onPendingChange={onCustomActionPending}
      />
      <AppliedCartCodes
        className="justify-end gap-3"
        appliedGiftCards={appliedGiftCards}
        discountCodes={discountCodes}
        onPendingChange={onCustomActionPending}
      />
      <div
        className={cn(
          "flex items-center justify-between gap-4 font-body text-base leading-none font-normal tracking-[-0.16px] text-text transition-opacity",
          isCartUpdating && "opacity-50",
        )}
      >
        <span>{t("cart.discount")}</span>
        {discountAmount > 0 ? (
          <Money data={discountMoney} />
        ) : hasApplicableDiscountCode ? (
          <span className="text-text-subtle">
            {t("cart.discountAppliedAtCheckout")}
          </span>
        ) : (
          <span className="text-text-subtle">
            {t("cart.noDiscountApplied")}
          </span>
        )}
      </div>

      <div
        aria-hidden="true"
        className="h-px w-full bg-text-subtle opacity-20"
      />
      <div className="flex items-center justify-between">
        <span className="font-heading text-[26px] leading-[110%] font-normal text-text">
          {t("cart.total")}
        </span>
        <Money
          data={cost.totalAmount}
          className={cn(
            "font-heading text-[31px] leading-[110%] font-normal text-text transition-opacity",
            isCartUpdating && "opacity-50",
          )}
        />
      </div>
      <p className="font-body text-sm leading-none font-normal tracking-[-0.14px] text-text-subtle">
        {t("cart.shippingTaxesCheckout")}
      </p>

      {settings.enableCartNote ? (
        <Dialog.Root>
          <Dialog.Trigger asChild>
            <button
              type="button"
              className="self-start text-left font-body text-base leading-[160%] font-normal tracking-[-0.16px] text-text-subtle underline"
            >
              {settings.cartNoteButtonText || t("cart.noteTitle")}
            </button>
          </Dialog.Trigger>
          <NoteDialog cartNote={note} layout="page" />
        </Dialog.Root>
      ) : null}

      {checkoutUrl ? (
        <a
          href={checkoutUrl}
          className={cn(
            buttonVariants(),
            "w-full py-3 text-base leading-[160%] tracking-[-0.16px]",
            isCartUpdating && "pointer-events-none opacity-50",
          )}
          aria-disabled={isCartUpdating || undefined}
          aria-busy={isCartUpdating || undefined}
          tabIndex={isCartUpdating ? -1 : undefined}
          onClick={(event) => handleCheckoutClick(event, isCartUpdating)}
        >
          {t("cart.checkout")}
        </a>
      ) : null}
      <p className="text-center font-body text-sm leading-none font-normal tracking-[-0.14px] text-text-subtle">
        {t("cart.or")}{" "}
        <Link to="/collections">{t("cart.continueShopping")}</Link>
      </p>
    </section>
  );
}

function CartAsideSummary({
  cart,
  customActionPending,
  onCustomActionPending,
}: {
  cart: CartWithOptimistic;
  customActionPending: boolean;
  onCustomActionPending: (pending: boolean) => void;
}) {
  const { t } = useTranslation();
  const closeCart = useCartStore((state) => state.close);
  const settings = useCartActionSettings();
  const isStoreUpdating = useCart(
    (state) => state.pending.cost === true || state.revalidating === true,
  );
  const isCartUpdating = isStoreUpdating || customActionPending;
  const { cost, discountCodes, checkoutUrl, appliedGiftCards } = cart;

  return (
    <section
      aria-labelledby="cart-summary"
      className="flex shrink-0 flex-col gap-3 border-border-subtle border-t pt-3"
    >
      <h2 id="cart-summary" className="sr-only">
        {t("cart.orderSummary")}
      </h2>
      <AppliedCartCodes
        className="justify-end gap-3"
        appliedGiftCards={appliedGiftCards}
        discountCodes={discountCodes}
        onPendingChange={onCustomActionPending}
      />
      <div className="flex items-center justify-between font-body text-base leading-[160%] tracking-[-0.16px] text-text">
        <span className="font-semibold">{t("cart.total")}</span>
        <span
          className={cn(
            "font-semibold transition-opacity",
            isCartUpdating && "opacity-50",
          )}
        >
          {cost.totalAmount.amount ? <Money data={cost.totalAmount} /> : "-"}
        </span>
      </div>
      <p className="font-body text-sm leading-[160%] font-normal tracking-[-0.14px] text-text-subtle">
        {t("cart.shippingTaxesCheckout")}
      </p>
      <CartActionLinks
        cart={cart}
        layout="aside"
        settings={settings}
        onPendingChange={onCustomActionPending}
      />
      {checkoutUrl ? (
        <div className="flex w-full gap-2.5">
          <Link
            to="/cart"
            onClick={closeCart}
            className={cn(
              buttonVariants({ variant: "secondary" }),
              "min-w-0 flex-1 py-3 text-base leading-[160%] tracking-[-0.16px]",
            )}
          >
            {t("cart.viewCart")}
          </Link>
          <a
            href={checkoutUrl}
            className={cn(
              buttonVariants(),
              "min-w-0 flex-1 py-3 text-base leading-[160%] tracking-[-0.16px]",
              isCartUpdating && "pointer-events-none opacity-50",
            )}
            aria-disabled={isCartUpdating || undefined}
            aria-busy={isCartUpdating || undefined}
            tabIndex={isCartUpdating ? -1 : undefined}
            onClick={(event) => handleCheckoutClick(event, isCartUpdating)}
          >
            {t("cart.checkout")}
          </a>
        </div>
      ) : null}
    </section>
  );
}

function CartActionLinks({
  cart,
  layout,
  settings,
  onPendingChange,
}: {
  cart: CartWithOptimistic;
  layout: CartLayout;
  settings: ReturnType<typeof useCartActionSettings>;
  onPendingChange: (pending: boolean) => void;
}) {
  const { t } = useTranslation();
  const { enableCartNote, enableDiscountCode, enableGiftCard } = settings;
  if (!(enableCartNote || enableDiscountCode || enableGiftCard)) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-x-2 font-body text-base leading-none font-normal tracking-[-0.16px] text-text">
      {enableCartNote ? (
        <Dialog.Root>
          <Dialog.Trigger asChild>
            <button type="button" className="underline underline-offset-2">
              {settings.cartNoteButtonText || t("cart.noteTitle")}
            </button>
          </Dialog.Trigger>
          <NoteDialog cartNote={cart.note} layout={layout} />
        </Dialog.Root>
      ) : null}
      {enableCartNote && (enableDiscountCode || enableGiftCard) ? (
        <span className="text-text-subtle">/</span>
      ) : null}
      {enableDiscountCode ? (
        <Dialog.Root>
          <Dialog.Trigger asChild>
            <button type="button" className="underline underline-offset-2">
              {settings.discountCodeButtonText || t("cart.discountCode")}
            </button>
          </Dialog.Trigger>
          <DiscountDialog layout={layout} />
        </Dialog.Root>
      ) : null}
      {enableDiscountCode && enableGiftCard ? (
        <span className="text-text-subtle">/</span>
      ) : null}
      {enableGiftCard ? (
        <Dialog.Root>
          <Dialog.Trigger asChild>
            <button type="button" className="underline underline-offset-2">
              {settings.giftCardButtonText || t("cart.giftCard")}
            </button>
          </Dialog.Trigger>
          <GiftCardDialog
            appliedGiftCards={cart.appliedGiftCards}
            layout={layout}
            onPendingChange={onPendingChange}
          />
        </Dialog.Root>
      ) : null}
    </div>
  );
}

function PageCartCodeForm({
  enabled,
  label,
  allowDiscountCode,
  allowGiftCard,
  onPendingChange,
}: {
  enabled?: boolean;
  label?: string;
  allowDiscountCode: boolean;
  allowGiftCard: boolean;
  onPendingChange: (pending: boolean) => void;
}) {
  const { t } = useTranslation();
  const { pathPrefix } = useLocale();
  const { refresh } = useCartActions();
  const { pathname, search } = useLocation();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "discount" | "gift-card" | "error"
  >("idle");
  const cartCodesPath = getLocalizedCartPath(pathPrefix, CART_CODES_PATH);

  if (!enabled) {
    return null;
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const cartCode = code.trim();
    if (!cartCode) {
      return;
    }

    setStatus("loading");
    onPendingChange(true);
    try {
      const response = await fetch(cartCodesPath, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cartCode,
          allowDiscountCode,
          allowGiftCard,
        }),
      });
      const result = (await response.json().catch((): null => null)) as {
        codeApplied?: boolean;
        codeType?: "discount" | "gift-card";
      } | null;
      if (response.ok && result) {
        refresh();
      }
      setStatus(
        response.ok && result?.codeApplied && result.codeType
          ? result.codeType
          : "error",
      );
    } catch {
      setStatus("error");
    } finally {
      onPendingChange(false);
    }
  }

  return (
    <form
      method="post"
      action={cartCodesPath}
      className="flex flex-col gap-2"
      onSubmit={handleSubmit}
    >
      <input
        type="hidden"
        name="allowDiscountCode"
        value={String(allowDiscountCode)}
      />
      <input type="hidden" name="allowGiftCard" value={String(allowGiftCard)} />
      <input type="hidden" name="redirectTo" value={pathname + search} />
      <label
        htmlFor="cart-code"
        className="font-body text-sm leading-none font-normal tracking-[-0.14px] text-text-subtle"
      >
        {label || t("cart.code")}
      </label>
      <div className="flex w-full gap-2">
        <Input
          id="cart-code"
          name="code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setStatus("idle");
          }}
          placeholder={t("cart.enterCode")}
          className="min-w-0 flex-1 rounded-xl border-border bg-background font-body text-sm leading-none font-normal tracking-[-0.14px] text-text-subtle placeholder:text-text-subtle"
          required
        />
        <Button
          type="submit"
          disabled={!code.trim() || status === "loading"}
          loading={status === "loading"}
          className="text-base leading-[160%] tracking-[-0.16px]"
        >
          {t("cart.apply")}
        </Button>
      </div>
      {status === "discount" || status === "gift-card" ? (
        <CartActionBanner variant="success">
          {status === "gift-card"
            ? t("cart.giftCardApplied")
            : t("cart.discountApplied")}
        </CartActionBanner>
      ) : null}
      {status === "error" ? (
        <CartActionBanner variant="error">
          {t("cart.invalidCode")}
        </CartActionBanner>
      ) : null}
    </form>
  );
}

function AppliedCartCodes({
  className,
  appliedGiftCards,
  discountCodes,
  onPendingChange,
}: {
  className?: string;
  appliedGiftCards: CartWithOptimistic["appliedGiftCards"];
  discountCodes: CartWithOptimistic["discountCodes"];
  onPendingChange: (pending: boolean) => void;
}) {
  const giftCards = appliedGiftCards ?? [];
  const applicableCodes = (discountCodes ?? []).filter(
    (discount) => discount.applicable,
  );
  if (!(giftCards.length || applicableCodes.length)) {
    return null;
  }

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {giftCards.map((giftCard) => (
        <GiftCardChip
          key={giftCard.id}
          giftCard={giftCard}
          onPendingChange={onPendingChange}
        />
      ))}
      {applicableCodes.map((discount) => (
        <DiscountCodeChip key={discount.code} code={discount.code} />
      ))}
    </div>
  );
}

function DiscountCodeChip({ code }: { code: string }) {
  const { t } = useTranslation();
  const { formProps, register } = useCartForm();
  const pending = useCart((state) => state.pending.discountCodes.has(code));
  return (
    <div className="flex items-center gap-2 rounded-lg bg-background-subtle-2 px-2 py-1 text-xs leading-none tracking-[0.24px] text-text-subtle [&>form]:flex">
      <span>{code}</span>
      <form {...formProps()}>
        <input type="hidden" {...register("discountCode", { value: code })} />
        <button
          type="submit"
          {...register("discount-remove")}
          className="flex size-4 items-center justify-center"
          aria-label={t("cart.removeDiscountCode", { code })}
        >
          {pending ? (
            <CircleNotchIcon size={12} className="animate-spin" />
          ) : (
            <XIcon size={12} />
          )}
        </button>
      </form>
    </div>
  );
}

function GiftCardChip({
  giftCard,
  onPendingChange,
}: {
  giftCard: CartWithOptimistic["appliedGiftCards"][number];
  onPendingChange: (pending: boolean) => void;
}) {
  const { t } = useTranslation();
  const { pathPrefix } = useLocale();
  const { refresh } = useCartActions();
  const { pathname, search } = useLocation();
  const [removing, setRemoving] = useState(false);
  const giftCardsPath = getLocalizedCartPath(pathPrefix, CART_GIFT_CARDS_PATH);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setRemoving(true);
    onPendingChange(true);
    try {
      const errors = await postGiftCards(giftCardsPath, {
        intent: "remove",
        appliedGiftCardIds: [giftCard.id],
      });
      if (errors.length === 0) {
        refresh();
      }
    } finally {
      setRemoving(false);
      onPendingChange(false);
    }
  }

  return (
    <div className="flex items-center gap-2 rounded-lg bg-background-subtle-2 px-2 py-1 text-xs leading-none tracking-[0.24px] text-text-subtle [&>form]:flex">
      <span>***{giftCard.lastCharacters}</span>
      <form method="post" action={giftCardsPath} onSubmit={handleSubmit}>
        <input type="hidden" name="intent" value="remove" />
        <input type="hidden" name="appliedGiftCardIds" value={giftCard.id} />
        <input type="hidden" name="redirectTo" value={pathname + search} />
        <button
          type="submit"
          className="flex size-4 items-center justify-center"
          aria-label={t("cart.removeGiftCard", {
            digits: giftCard.lastCharacters,
          })}
          disabled={removing}
        >
          {removing ? (
            <CircleNotchIcon size={12} className="animate-spin" />
          ) : (
            <XIcon size={12} />
          )}
        </button>
      </form>
    </div>
  );
}

import { CircleNotchIcon, WarningCircleIcon } from "@phosphor-icons/react";
import {
  useThemeSettings,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "~/components/button";
import { PaymentMethods } from "~/components/layout/footer/payment-methods";
import { Link } from "~/components/link";
import { Money } from "~/components/money";
import { ShopifyImage as Image } from "~/components/shopify-image";
import {
  getCartMutationError,
  getCartMutationWarning,
  getCartQuantityError,
  getCartQuantityWarning,
} from "~/utils/cart-error";
import { cn } from "~/utils/cn";
import { useVariantUrl } from "~/utils/variants";
import { IconLock, IconRemove } from "../icon";
import { CartPopularCollections } from "./cart-popular-collections";
import { CartSummary } from "./cart-summary";
import type { CartLayout, CartLine, CartWithOptimistic } from "./cart-types";
import { getCartLineRenderKeys } from "./optimistic-cart";
import { useCart, useCartStore } from "./store";

type CartMainProps = {
  initialCart?: CartWithOptimistic | null;
  layout: CartLayout;
  onClose?: () => void;
};

export function CartMain({ initialCart, layout, onClose }: CartMainProps) {
  const liveCart = useCart();
  const cart = liveCart ?? initialCart ?? null;
  const linesCount = Boolean(cart?.lines?.nodes?.length || 0);
  const cartHasItems = Boolean(cart) && (cart?.totalQuantity ?? 0) > 0;

  return (
    <div
      className={cn(
        layout === "page" && "cart-main container",
        layout === "aside" && "relative flex min-h-0 flex-1 flex-col",
      )}
    >
      <CartEmpty
        visible={!(cartHasItems || linesCount)}
        layout={layout}
        onClose={onClose}
      />
      {cartHasItems && cart && (
        <CartDetails cart={cart} layout={layout} onClose={onClose} />
      )}
    </div>
  );
}

function CartDetails({
  layout,
  cart,
  onClose,
}: {
  layout: CartLayout;
  cart: CartWithOptimistic;
  onClose?: () => void;
}) {
  const paymentSettings = useThemeSettings();
  const {
    showVisa,
    showMastercard,
    showAmericanExpress,
    showPayPal,
    showDiners,
  } = paymentSettings;
  const hasPaymentMethods =
    showVisa !== false ||
    showMastercard !== false ||
    showAmericanExpress !== false ||
    showPayPal !== false ||
    showDiners === true;

  if (layout === "page") {
    return (
      <div className="flex w-full max-w-page flex-col items-start gap-10 px-4 pb-12 md:px-6 lg:flex-row lg:px-0 lg:pb-20">
        <div className="mx-auto w-full min-w-0 flex-1">
          <CartLines lines={cart?.lines} layout={layout} onClose={onClose} />
        </div>

        <div
          className={cn(
            "grid w-full shrink-0 grid-cols-1 items-center gap-y-4 [grid-template-areas:'summary'_'secure'] lg:ml-auto lg:w-auto",
            hasPaymentMethods
              ? "md:grid-cols-2 md:[grid-template-areas:'payments_summary'_'._secure'] lg:grid-cols-1 lg:[grid-template-areas:'summary'_'payments'_'secure']"
              : "md:ml-auto md:w-1/2 lg:w-auto",
          )}
        >
          {hasPaymentMethods && (
            <CartAcceptedPayments
              showVisa={showVisa}
              showMastercard={showMastercard}
              showAmericanExpress={showAmericanExpress}
              showPayPal={showPayPal}
              showDiners={showDiners}
            />
          )}
          <div className="flex flex-col gap-4 [grid-area:summary]">
            <CartSummary cart={cart} layout={layout} />
          </div>
          <SecureCheckoutNotice className="rounded-xl bg-background px-4 py-2 [grid-area:secure]" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col justify-between gap-4">
      <CartLines lines={cart?.lines} layout={layout} onClose={onClose} />
      <CartSummary cart={cart} layout={layout} />
    </div>
  );
}

function CartAcceptedPayments({
  showVisa,
  showMastercard,
  showAmericanExpress,
  showPayPal,
  showDiners,
}: {
  showVisa?: boolean;
  showMastercard?: boolean;
  showAmericanExpress?: boolean;
  showPayPal?: boolean;
  showDiners?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="hidden w-full flex-col items-center justify-center gap-4 px-6 py-4 md:flex [grid-area:payments] [&>div]:gap-5">
      <p className="text-center font-body text-sm leading-none font-normal tracking-[-0.14px] text-text-subtle">
        {t("cart.acceptedPayments")}
      </p>
      <PaymentMethods
        showVisa={showVisa}
        showMastercard={showMastercard}
        showAmericanExpress={showAmericanExpress}
        showPayPal={showPayPal}
        showDiners={showDiners}
      />
    </div>
  );
}

function SecureCheckoutNotice({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <p
      className={cn(
        "flex w-full items-center justify-center gap-2 px-4 py-2 text-center font-body text-sm leading-none font-normal tracking-[-0.14px] text-text-subtle",
        className,
      )}
    >
      <IconLock className="size-3.5 shrink-0" aria-hidden="true" />
      <span>{t("cart.secureCheckout")}</span>
    </p>
  );
}

function CartLines({
  lines,
  layout,
  onClose,
}: {
  layout: CartLayout;
  lines: CartWithOptimistic["lines"] | undefined;
  onClose?: () => void;
}) {
  const { t } = useTranslation();
  if (!lines) {
    return null;
  }

  const renderKeys = getCartLineRenderKeys(lines.nodes);

  return (
    <section
      aria-label={t("cart.items")}
      className={cn(
        layout === "aside" &&
          "hiddenScroll min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto",
      )}
    >
      {layout === "page" && (
        <>
          <div className="border-border-subtle border-b pb-4 font-heading text-xl leading-[150%] font-normal tracking-[-0.2px] text-text md:hidden">
            {t("account.product")}
          </div>
          <div className="hidden grid-cols-[minmax(0,2fr)_0.8fr_1fr_0.8fr_32px] gap-3 border-border-subtle border-b pb-4 font-heading text-xl leading-[150%] font-normal tracking-[-0.2px] text-text md:grid lg:grid-cols-[298px_repeat(3,minmax(0,1fr))_16px] lg:gap-2.5 lg:pr-5">
            <span>{t("account.product")}</span>
            <span className="text-center">{t("product.price")}</span>
            <span className="text-center">{t("product.quantity")}</span>
            <span className="text-center">{t("cart.total")}</span>
            <span className="sr-only">{t("cart.remove")}</span>
          </div>
        </>
      )}
      <ul
        className={cn(
          "grid border-border-subtle",
          layout === "page" && "border-b lg:gap-4 lg:border-0 lg:pt-4",
          layout === "aside" && "border-t",
          layout === "aside" && "pb-4",
        )}
      >
        {lines.nodes.map((line, index) => (
          <CartLineItem
            key={renderKeys[index]}
            line={line}
            layout={layout}
            onClose={onClose}
          />
        ))}
      </ul>
    </section>
  );
}

function CartLineItem({
  line,
  layout,
  onClose,
}: {
  layout: CartLayout;
  line: CartLine;
  onClose?: () => void;
}) {
  const { id, merchandise } = line;
  const lineItemUrl = useVariantUrl(
    merchandise.product.handle,
    merchandise.selectedOptions,
  );
  const variantSummary = getVariantSummary(merchandise.selectedOptions);

  const isLineRemoving = useCartStore((state) =>
    state.pendingLineRemovals.has(id),
  );
  const removalError = useCartStore((state) => state.lineRemovalErrors.get(id));
  const removalWarning = useCartStore((state) =>
    state.lineRemovalWarnings.get(id),
  );
  const removalErrorMessage = getCartMutationError(removalError);
  const removalWarningMessage = getCartMutationWarning(removalWarning);

  if (layout === "page") {
    return (
      <li
        className="grid grid-cols-[5rem_minmax(0,1fr)_auto] items-start gap-x-2 gap-y-3 border-border-subtle border-b py-4 last:border-b-0 md:grid-cols-[minmax(0,2fr)_0.8fr_1fr_0.8fr_32px] md:items-center md:gap-3 lg:grid-cols-[305px_repeat(3,minmax(0,1fr))_20px] lg:gap-2.5 lg:border-0 lg:px-0 lg:py-1 lg:pr-5"
        hidden={isLineRemoving}
      >
        <div className="contents md:flex md:min-w-0 md:items-center md:gap-4 lg:gap-2.5">
          {merchandise.image && (
            <Link
              to={lineItemUrl}
              prefetch="intent"
              onClick={onClose}
              className="col-start-1 row-span-2 row-start-1 size-20 shrink-0 overflow-hidden rounded-sm bg-background-basic md:size-16 lg:size-24 lg:rounded-xl"
            >
              <Image
                alt={merchandise.product.title}
                data={merchandise.image}
                width={128}
                height={128}
                loading="lazy"
                className="size-full object-contain"
              />
            </Link>
          )}
          <div className="col-start-2 row-start-1 min-w-0">
            <Link prefetch="intent" to={lineItemUrl} onClick={onClose}>
              <p className="font-body text-base leading-[160%] font-normal tracking-[-0.16px] text-text">
                {merchandise.product.title}
              </p>
            </Link>
            {variantSummary && (
              <p className="font-body text-base leading-[160%] font-normal text-text-subtle">
                {variantSummary}
              </p>
            )}
          </div>
        </div>
        <div className="hidden font-body text-base leading-[160%] font-normal tracking-[-0.16px] text-text md:block md:text-center">
          <CartLineUnitPrice line={line} />
        </div>
        <div className="col-start-2 row-start-2 flex w-fit items-center gap-2 md:contents">
          <div className="md:col-start-3 md:row-start-1 md:flex md:self-stretch md:justify-center">
            <CartLineQuantity line={line} layout={layout} />
          </div>
          <CartLineRemoveButton
            lineId={id}
            className="shrink-0 md:col-start-5 md:row-start-1"
          />
        </div>
        <div className="col-start-3 row-start-1 font-semibold md:col-start-4 md:row-start-1 md:text-center">
          <CartLinePrice line={line} />
        </div>
        <CartLineFeedback
          error={removalErrorMessage}
          warning={removalWarningMessage}
          className="col-span-3 md:col-span-5"
        />
      </li>
    );
  }

  return (
    <li
      className="flex items-center gap-4 border-border-subtle border-b py-6"
      hidden={isLineRemoving}
    >
      {merchandise.image && (
        <Link
          to={lineItemUrl}
          prefetch="intent"
          onClick={onClose}
          className="size-26 shrink-0 self-start overflow-hidden rounded-sm bg-background-subtle-1"
        >
          <Image
            alt={merchandise.product.title}
            data={merchandise.image}
            width={250}
            height={250}
            loading="lazy"
            className="size-full object-contain"
          />
        </Link>
      )}
      <div className="flex min-w-0 flex-1 flex-col justify-center gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link prefetch="intent" to={lineItemUrl} onClick={onClose}>
              <p className="line-clamp-1 font-body text-base leading-[160%] font-semibold tracking-[-0.16px] text-text">
                {merchandise.product.title}
              </p>
            </Link>
            {variantSummary && (
              <p className="font-body text-sm leading-[160%] font-normal tracking-[-0.14px] text-text-subtle">
                {variantSummary}
              </p>
            )}
            {line.sellingPlanAllocation?.sellingPlan?.name && (
              <p className="mt-2 w-fit rounded-full bg-background-subtle-2 px-2.5 py-1 text-text-subtle text-xs">
                {line.sellingPlanAllocation.sellingPlan.name}
              </p>
            )}
          </div>
          <CartLineRemoveButton lineId={id} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <CartLineQuantity line={line} layout={layout} />
          <CartLinePrice line={line} />
        </div>
        <CartLineFeedback
          error={removalErrorMessage}
          warning={removalWarningMessage}
        />
      </div>
    </li>
  );
}

function CartLineUnitPrice({ line }: { line: CartLine }) {
  if (!line?.cost?.amountPerQuantity) {
    return null;
  }

  return <Money withoutTrailingZeros data={line.cost.amountPerQuantity} />;
}

function getVariantSummary(
  selectedOptions:
    | {
        name?: string;
        value?: string;
      }[]
    | undefined,
) {
  if (!selectedOptions?.length) {
    return null;
  }

  const meaningfulOptions = selectedOptions.filter(
    (option) =>
      option.name !== undefined &&
      option.value !== undefined &&
      !(option.name === "Title" && option.value === "Default Title"),
  );

  if (!meaningfulOptions.length) {
    return null;
  }

  return meaningfulOptions.map((option) => `${option.value}`).join(" / ");
}

function CartLineRemoveButton({
  lineId,
  className,
}: {
  lineId: CartLine["id"];
  className?: string;
}) {
  const { t } = useTranslation();
  const isPendingRemoval = useCartStore((state) =>
    state.pendingLineRemovals.has(lineId),
  );
  const isPendingUpdate = useCartStore((state) =>
    state.pendingLineUpdates.has(lineId),
  );
  const isUpdateInFlight = useCartStore((state) =>
    state.lineUpdatesInFlight.has(lineId),
  );
  const isOptimistic = isPendingRemoval || isPendingUpdate || isUpdateInFlight;

  return (
    <button
      type="button"
      className={cn(
        "flex size-8 shrink-0 items-center justify-center",
        className,
      )}
      aria-label={t("cart.remove")}
      onClick={() => {
        if (!isOptimistic) {
          useCartStore.getState().stageLineRemoval(lineId);
        }
      }}
      disabled={isOptimistic}
    >
      <IconRemove className="size-5" />
    </button>
  );
}

const quantityMessageClass =
  "flex items-center gap-2 font-body text-sm leading-[160%] font-normal tracking-[-0.14px] text-red-600";

function CartLineQuantity({
  line,
  layout,
}: {
  line: CartLine;
  layout: CartLayout;
}) {
  const { t } = useTranslation();
  const { id: lineId, isOptimistic } = line;
  const quantity = line.quantity;
  const pendingQuantity = useCartStore((state) =>
    state.pendingLineUpdates.get(lineId),
  );
  const inFlightQuantity = useCartStore((state) =>
    state.lineUpdatesInFlight.get(lineId),
  );
  const isLineRemoving = useCartStore((state) =>
    state.pendingLineRemovals.has(lineId),
  );
  const updateError = useCartStore((state) =>
    state.lineUpdateErrors.get(lineId),
  );
  const updateWarning = useCartStore((state) =>
    state.lineUpdateWarnings.get(lineId),
  );
  const errorMessage = getCartQuantityError(updateError);
  const warningMessage = getCartQuantityWarning(
    updateWarning,
    t("cart.outOfPurchaseLimit"),
  );
  const quantityMessage = errorMessage || warningMessage;

  const optimisticQuantity = pendingQuantity ?? inFlightQuantity ?? quantity;
  const [quantityInput, setQuantityInput] = useState(
    String(optimisticQuantity),
  );
  const isEditingInputRef = useRef(false);
  const isQuantityUpdating = Boolean(
    pendingQuantity || inFlightQuantity || isLineRemoving,
  );

  useEffect(() => {
    if (!isEditingInputRef.current) {
      setQuantityInput(String(optimisticQuantity));
    }
  }, [optimisticQuantity]);

  useEffect(() => {
    if (!updateWarning) {
      return;
    }
    const timeout = window.setTimeout(() => {
      useCartStore.getState().clearLineUpdateWarning(lineId);
    }, 3000);
    return () => window.clearTimeout(timeout);
  }, [lineId, updateWarning]);

  function updateQuantity(targetQuantity: number) {
    if (
      isOptimistic ||
      isQuantityUpdating ||
      targetQuantity <= 0 ||
      targetQuantity === optimisticQuantity
    ) {
      return;
    }
    useCartStore.getState().stageLineUpdate(lineId, targetQuantity);
  }

  function getValidInputQuantity() {
    const parsedQuantity = Number(quantityInput);
    return Number.isInteger(parsedQuantity) && parsedQuantity > 0
      ? parsedQuantity
      : optimisticQuantity;
  }

  function commitInputQuantity() {
    isEditingInputRef.current = false;
    const nextQuantity = getValidInputQuantity();
    setQuantityInput(String(nextQuantity));
    updateQuantity(nextQuantity);
  }

  function stepQuantity(change: number) {
    isEditingInputRef.current = false;
    const nextQuantity = Math.max(1, getValidInputQuantity() + change);
    setQuantityInput(String(nextQuantity));
    updateQuantity(nextQuantity);
  }

  return (
    <div
      className={cn(
        "flex flex-col items-start gap-2",
        layout === "page" &&
          "md:grid md:h-full md:w-full md:min-w-0 md:grid-cols-[minmax(0,1fr)] md:grid-rows-[1fr_auto_1fr] md:justify-items-center md:gap-0.5",
      )}
    >
      <fieldset
        aria-label={`${t("product.quantity")}, ${optimisticQuantity}`}
        className={cn(
          "flex h-10 w-fit items-center gap-1 rounded-2xl border border-border bg-background-basic",
          layout === "page" && "md:row-start-2",
        )}
      >
        <button
          type="button"
          className="flex h-10 shrink-0 items-center justify-center px-3.5 py-2.5 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={t("product.decreaseQuantity")}
          disabled={
            getValidInputQuantity() <= 1 || isOptimistic || isQuantityUpdating
          }
          name="decrease-quantity"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => stepQuantity(-1)}
        >
          <span className="flex size-4 items-center justify-center leading-none">
            &#8722;
          </span>
        </button>
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={t("product.quantity")}
          className="field-sizing-content h-10 min-w-7 max-w-12 appearance-none border-0 bg-transparent p-0 text-center font-body !text-[14px] leading-none font-normal tracking-[-0.14px] text-text outline-none focus:ring-0 disabled:cursor-not-allowed"
          value={quantityInput}
          disabled={isOptimistic || isQuantityUpdating}
          onChange={(event) => {
            const nextValue = event.target.value;
            if (nextValue === "" || /^\d+$/.test(nextValue)) {
              isEditingInputRef.current = true;
              setQuantityInput(nextValue);
            }
          }}
          onBlur={commitInputQuantity}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          data-test="item-quantity"
        />
        <button
          type="button"
          className="flex h-10 shrink-0 items-center justify-center px-3.5 py-2.5 disabled:cursor-not-allowed disabled:opacity-50"
          aria-label={t("product.increaseQuantity")}
          disabled={isOptimistic || isQuantityUpdating}
          name="increase-quantity"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => stepQuantity(1)}
        >
          <span className="flex size-4 items-center justify-center leading-none">
            &#43;
          </span>
        </button>
      </fieldset>
      {quantityMessage && (
        <p
          role="alert"
          className={cn(
            quantityMessageClass,
            "min-w-0 max-w-full",
            layout === "page" &&
              "md:row-start-3 md:self-start md:justify-center md:text-center",
          )}
        >
          <WarningCircleIcon className="size-5 shrink-0" aria-hidden="true" />
          <span className="min-w-0 wrap-anywhere">{quantityMessage}</span>
        </p>
      )}
    </div>
  );
}

function CartLineFeedback({
  error,
  warning,
  className,
}: {
  error: string | null;
  warning: string | null;
  className?: string;
}) {
  if (!(error || warning)) {
    return null;
  }

  return (
    <div className={cn("space-y-1", className)}>
      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 font-body text-sm leading-[160%] font-normal text-red-600"
        >
          <WarningCircleIcon className="size-5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {warning && (
        <p
          role="status"
          className="font-body text-sm leading-[160%] font-normal text-text-subtle"
        >
          {warning}
        </p>
      )}
    </div>
  );
}

function CartLinePrice({ line }: { line: CartLine }) {
  if (line.isOptimistic) {
    return <CircleNotchIcon size={18} className="animate-spin" />;
  }

  if (!line?.cost?.amountPerQuantity || !line?.cost?.totalAmount) {
    return null;
  }

  return (
    <Money
      withoutTrailingZeros
      as="span"
      data={line.cost.totalAmount}
      className="font-body text-base leading-[160%] font-semibold tracking-[-0.16px] text-text"
    />
  );
}

export function CartEmpty({
  visible = true,
  layout = "aside",
  onClose,
}: {
  visible?: boolean;
  layout?: CartLayout;
  onClose?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div hidden={!visible} className={cn(layout === "aside" && "px-0 py-2")}>
      <p className="mb-4">{t("cart.emptyDescription")}</p>
      <Button to="/collections" onClick={onClose} variant="primary">
        {t("cart.continueShopping")} →
      </Button>
      {visible ? <CartPopularCollections layout={layout} /> : null}
    </div>
  );
}

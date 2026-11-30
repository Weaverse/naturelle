import * as Dialog from "@radix-ui/react-dialog";
import { CartForm } from "@shopify/hydrogen";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { useFetcher } from "react-router";
import type { CartApiQueryFragment } from "storefront-api.generated";
import { Button } from "~/components/button";
import { IconCheckSquare, IconClose, IconXSquare } from "~/components/icon";
import { Input } from "~/components/input";
import { CART_CODE_APPLY_ACTION } from "~/utils/cart-code";
import { getCartMutationError } from "~/utils/cart-error";
import { cn } from "~/utils/cn";
import { usePrefixPathWithLocale } from "~/utils/locale";

type CartLayout = "page" | "aside";

const dialogTitleBaseClass = "font-semibold tracking-[-0.16px] text-text";
const dialogInputClass =
  "rounded-lg text-base font-normal tracking-[-0.16px] text-text placeholder:text-text";
const dialogTextareaClass =
  "w-full rounded-lg border border-border-subtle p-3 font-normal tracking-[-0.16px] text-text placeholder:text-text";
const dialogButtonClass = "w-full rounded-lg tracking-[-0.16px]";

export function CartActionBanner({
  variant,
  children,
}: {
  variant: "success" | "error";
  children: React.ReactNode;
}) {
  const Icon = variant === "success" ? IconCheckSquare : IconXSquare;

  return (
    <div
      className="flex w-full items-start justify-center gap-2 rounded-xl bg-background-subtle-1 px-6 py-[18px] text-left font-body text-base leading-none font-normal tracking-[-0.16px] text-text"
      role={variant === "error" ? "alert" : "status"}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

function dialogOverlayClass(layout: CartLayout) {
  return cn(
    "fixed z-[60] bg-black/50 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in",
    layout === "aside" ? "inset-y-0 right-0 w-full max-w-[460px]" : "inset-0",
  );
}

function dialogContentClass(layout: CartLayout) {
  return cn(
    "fixed z-[60] w-full overflow-hidden bg-(--color-drawer-bg) px-5 py-4 shadow-xl",
    "data-[state=open]:animate-slide-up data-[state=closed]:animate-slide-down",
    layout === "aside"
      ? "right-0 bottom-0 max-w-[460px] [--slide-down-to:100%] [--slide-up-from:100%]"
      : "top-1/2 left-1/2 max-w-[400px] -translate-x-1/2 -translate-y-1/2 rounded-xl md:max-w-[420px] [--slide-down-to:40px] [--slide-up-from:40px]",
  );
}

export function NoteDialog({
  cartNote: currentNote,
  layout = "aside",
}: {
  cartNote: string;
  layout?: CartLayout;
}) {
  const { t } = useTranslation();
  const [note, setNote] = useState(currentNote);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const fetcher = useFetcher();
  const lastProcessedData = useRef(fetcher.data);
  const noteId = useId();
  const cartRoute = usePrefixPathWithLocale("/cart");

  useEffect(() => {
    if (
      fetcher.state !== "idle" ||
      !fetcher.data ||
      fetcher.data === lastProcessedData.current
    ) {
      return;
    }
    lastProcessedData.current = fetcher.data;
    const error = getCartMutationError(fetcher.data);
    const responseNote = (
      fetcher.data as { cart?: { id?: unknown; note?: unknown } }
    ).cart;
    const responseNoteValue = responseNote?.note;
    if (
      error ||
      typeof responseNote?.id !== "string" ||
      (responseNoteValue !== null && typeof responseNoteValue !== "string")
    ) {
      setSubmitted(false);
      setSubmitError(error || t("cart.noteSaveError"));
      return;
    }
    setNote(typeof responseNoteValue === "string" ? responseNoteValue : "");
    setSubmitted(true);
    setSubmitError(null);
  }, [fetcher.data, fetcher.state, t]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const formCartNote = formData.get("cartNote") as string;
    setSubmitted(false);
    setSubmitError(null);
    fetcher.submit(
      {
        [CartForm.INPUT_NAME]: JSON.stringify({
          action: CartForm.ACTIONS.NoteUpdate,
          inputs: { cartNote: formCartNote },
        }),
      },
      { method: "POST", action: cartRoute },
    );
    setNote(formCartNote);
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className={dialogOverlayClass(layout)} />
      <Dialog.Content
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          setNote(currentNote);
          setSubmitted(false);
          setSubmitError(null);
        }}
        className={dialogContentClass(layout)}
        aria-describedby={undefined}
      >
        <Dialog.Close asChild>
          <button
            type="button"
            className="absolute top-2 right-2 z-10 flex size-8 items-center justify-center"
            aria-label={t("accessibility.close")}
          >
            <IconClose aria-hidden="true" className="size-4" />
          </button>
        </Dialog.Close>
        <form className="flex flex-col gap-2" onSubmit={handleSubmit}>
          <Dialog.Title asChild>
            <p className={dialogTitleBaseClass}>{t("cart.noteDialogTitle")}</p>
          </Dialog.Title>
          <label htmlFor={noteId} className="sr-only">
            {t("cart.noteTitle")}
          </label>
          <textarea
            id={noteId}
            className={cn(dialogTextareaClass, "min-h-[92px] resize-none")}
            placeholder={t("cart.notePlaceholder")}
            rows={3}
            name="cartNote"
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setSubmitted(false);
              setSubmitError(null);
            }}
          />
          {submitted && (
            <CartActionBanner variant="success">
              {t("cart.noteSaved")}
            </CartActionBanner>
          )}
          {submitError && (
            <CartActionBanner variant="error">{submitError}</CartActionBanner>
          )}
          <Button
            type="submit"
            loading={fetcher.state !== "idle"}
            disabled={fetcher.state !== "idle"}
            className={dialogButtonClass}
          >
            {t("cart.addNote")}
          </Button>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

export function DiscountDialog({ layout = "aside" }: { layout?: CartLayout }) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const fetcher = useFetcher<{ codeApplied?: boolean }>();
  const discountCodeId = useId();
  const cartRoute = usePrefixPathWithLocale("/cart");
  const submitted = Boolean(code && fetcher.state === "idle" && fetcher.data);
  const success = Boolean(submitted && fetcher.data?.codeApplied);
  const error = submitted && !success;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const discountCode = formData.get("discountCode") as string;
    if (discountCode) {
      fetcher.submit(
        {
          [CartForm.INPUT_NAME]: JSON.stringify({
            action: CART_CODE_APPLY_ACTION,
            inputs: {
              code: discountCode,
              allowDiscountCode: true,
              allowGiftCard: false,
            },
          }),
        },
        { method: "POST", action: cartRoute },
      );
    }
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className={dialogOverlayClass(layout)} />
      <Dialog.Content
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          setCode("");
          fetcher.data = null;
        }}
        className={dialogContentClass(layout)}
        aria-describedby={undefined}
      >
        <Dialog.Close asChild>
          <button
            type="button"
            className="absolute top-2 right-2 z-10 flex size-8 items-center justify-center"
            aria-label={t("accessibility.close")}
          >
            <IconClose aria-hidden="true" className="size-4" />
          </button>
        </Dialog.Close>
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <Dialog.Title asChild>
            <p className={dialogTitleBaseClass}>{t("cart.discountTitle")}</p>
          </Dialog.Title>
          <label htmlFor={discountCodeId} className="sr-only">
            {t("cart.discountCode")}
          </label>
          <Input
            id={discountCodeId}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              fetcher.data = null;
            }}
            className={dialogInputClass}
            type="text"
            name="discountCode"
            placeholder={t("cart.discountCode")}
            required
          />
          {success && (
            <CartActionBanner variant="success">
              {t("cart.discountApplied")}
            </CartActionBanner>
          )}
          {error && (
            <CartActionBanner variant="error">
              {t("cart.invalidDiscount")}
            </CartActionBanner>
          )}
          <Button
            type="submit"
            className={dialogButtonClass}
            loading={fetcher.state !== "idle"}
            disabled={fetcher.state !== "idle"}
          >
            {t("cart.apply")}
          </Button>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

export function GiftCardDialog({
  appliedGiftCards = [],
  layout = "aside",
}: {
  appliedGiftCards: CartApiQueryFragment["appliedGiftCards"];
  layout?: CartLayout;
}) {
  const { t } = useTranslation();
  const [code, setCode] = useState("");
  const fetcher = useFetcher();
  const giftCardCodeId = useId();
  const cartRoute = usePrefixPathWithLocale("/cart");
  const submitted = Boolean(code && fetcher.state === "idle" && fetcher.data);
  const success = Boolean(
    submitted &&
    appliedGiftCards?.find((gc) =>
      code.toLowerCase().endsWith(gc.lastCharacters),
    ),
  );
  const error = submitted && !success;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const giftCardCode = String(formData.get("giftCardCode") || "").trim();
    if (giftCardCode) {
      fetcher.submit(
        {
          [CartForm.INPUT_NAME]: JSON.stringify({
            action: CartForm.ACTIONS.GiftCardCodesAdd,
            inputs: {
              giftCardCodes: [giftCardCode],
            },
          }),
        },
        { method: "POST", action: cartRoute },
      );
    }
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className={dialogOverlayClass(layout)} />
      <Dialog.Content
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          setCode("");
          fetcher.data = null;
        }}
        className={dialogContentClass(layout)}
        aria-describedby={undefined}
      >
        <Dialog.Close asChild>
          <button
            type="button"
            className="absolute top-2 right-2 z-10 flex size-8 items-center justify-center"
            aria-label={t("accessibility.close")}
          >
            <IconClose aria-hidden="true" className="size-4" />
          </button>
        </Dialog.Close>
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <Dialog.Title asChild>
            <p className={dialogTitleBaseClass}>{t("cart.giftCardTitle")}</p>
          </Dialog.Title>
          <label htmlFor={giftCardCodeId} className="sr-only">
            {t("cart.giftCardCode")}
          </label>
          <Input
            id={giftCardCodeId}
            className={dialogInputClass}
            type="text"
            name="giftCardCode"
            placeholder={t("cart.giftCardCode")}
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              fetcher.data = null;
            }}
            required
          />
          {success && (
            <CartActionBanner variant="success">
              {t("cart.giftCardApplied")}
            </CartActionBanner>
          )}
          {error && (
            <CartActionBanner variant="error">
              {t("cart.invalidGiftCard")}
            </CartActionBanner>
          )}
          <Button
            type="submit"
            className={dialogButtonClass}
            loading={fetcher.state !== "idle"}
            disabled={fetcher.state !== "idle"}
          >
            {t("cart.apply")}
          </Button>
        </form>
      </Dialog.Content>
    </Dialog.Portal>
  );
}

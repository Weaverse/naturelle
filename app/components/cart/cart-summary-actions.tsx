import * as Dialog from "@radix-ui/react-dialog";
import { useLocale } from "@shopify/hydrogen/react";
import { useTranslation } from "@weaverse/hydrogen/react-router";
import { type FormEvent, useEffect, useId, useState } from "react";
import { useLocation } from "react-router";
import { Button } from "~/components/button";
import { IconCheckSquare, IconClose, IconXSquare } from "~/components/icon";
import { Input } from "~/components/input";
import { CART_GIFT_CARDS_PATH, getLocalizedCartPath } from "~/utils/cart-code";
import { cn } from "~/utils/cn";
import {
  type CartData,
  useCart,
  useCartActions,
  useCartForm,
} from "./cart-store";

type CartLayout = "page" | "aside";
type GiftCardsRequest =
  | { intent: "add"; giftCardCodes: string[] }
  | { intent: "remove"; appliedGiftCardIds: string[] };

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

export async function postGiftCards(path: string, body: GiftCardsRequest) {
  try {
    const response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const result = (await response.json().catch((): null => null)) as {
      userErrors?: { message: string }[];
    } | null;
    if (response.ok && result) {
      return result.userErrors ?? [];
    }
  } catch {
    // Returned as a regular form error below.
  }
  return [{ message: "The gift card request failed." }];
}

function useSubmissionPhase(pending: boolean) {
  const [phase, setPhase] = useState<"idle" | "sent" | "pending" | "done">(
    "idle",
  );
  useEffect(() => {
    if (phase === "sent" && pending) {
      setPhase("pending");
    } else if (phase === "pending" && !pending) {
      setPhase("done");
    }
  }, [pending, phase]);
  return [phase, setPhase] as const;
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

function DialogFrame({
  title,
  layout,
  children,
}: {
  title: string;
  layout: CartLayout;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Dialog.Portal>
      <Dialog.Overlay className={dialogOverlayClass(layout)} />
      <Dialog.Content
        onCloseAutoFocus={(event) => event.preventDefault()}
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
        <Dialog.Title asChild>
          <p className={dialogTitleBaseClass}>{title}</p>
        </Dialog.Title>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  );
}

export function NoteDialog({
  cartNote,
  layout = "aside",
}: {
  cartNote: string | null;
  layout?: CartLayout;
}) {
  const { t } = useTranslation();
  const { formProps, register } = useCartForm();
  const pending = useCart((state) => state.pending.note);
  const errors = useCart((state) => state.errors.note.userErrors);
  const [note, setNote] = useState(cartNote ?? "");
  const [phase, setPhase] = useSubmissionPhase(pending);
  const noteId = useId();
  const submitted = phase === "done" && errors.length === 0;

  return (
    <DialogFrame title={t("cart.noteDialogTitle")} layout={layout}>
      <form
        className="flex flex-col gap-2"
        {...formProps({ afterSubmit: () => setPhase("sent") })}
      >
        <label htmlFor={noteId} className="sr-only">
          {t("cart.noteTitle")}
        </label>
        <textarea
          id={noteId}
          className={cn(dialogTextareaClass, "min-h-[92px] resize-none")}
          placeholder={t("cart.notePlaceholder")}
          rows={3}
          {...register("note", { value: note })}
          onChange={(event) => {
            setNote(event.target.value);
            setPhase("idle");
          }}
        />
        {submitted ? (
          <CartActionBanner variant="success">
            {t("cart.noteSaved")}
          </CartActionBanner>
        ) : null}
        {phase === "done" && errors[0] ? (
          <CartActionBanner variant="error">
            {errors[0].message}
          </CartActionBanner>
        ) : null}
        <Button
          type="submit"
          {...register("note-update")}
          loading={phase === "sent" || pending}
          disabled={phase === "sent" || pending}
          className={dialogButtonClass}
        >
          {t("cart.addNote")}
        </Button>
      </form>
    </DialogFrame>
  );
}

export function DiscountDialog({ layout = "aside" }: { layout?: CartLayout }) {
  const { t } = useTranslation();
  const { formProps, register } = useCartForm();
  const discountCodes = useCart((state) => state.data.discountCodes);
  const [code, setCode] = useState("");
  const [submittedCode, setSubmittedCode] = useState("");
  const pending = useCart((state) =>
    state.pending.discountCodes.has(submittedCode),
  );
  const codeError = useCart((state) =>
    state.errors.discountCodes.get(submittedCode),
  );
  const [phase, setPhase] = useSubmissionPhase(pending);
  const success =
    phase === "done" &&
    discountCodes.some(
      (discount) => discount.code === submittedCode && discount.applicable,
    );

  return (
    <DialogFrame title={t("cart.discountTitle")} layout={layout}>
      <form
        className="flex flex-col gap-2"
        {...formProps({
          afterSubmit: () => {
            setSubmittedCode(code.trim());
            setPhase("sent");
          },
        })}
      >
        <Input
          {...register("discountCode", { value: code })}
          onChange={(event) => {
            setCode(event.target.value);
            setPhase("idle");
          }}
          className={dialogInputClass}
          type="text"
          placeholder={t("cart.discountCode")}
          required
        />
        {success ? (
          <CartActionBanner variant="success">
            {t("cart.discountApplied")}
          </CartActionBanner>
        ) : null}
        {phase === "done" && !success ? (
          <CartActionBanner variant="error">
            {codeError?.userErrors[0]?.message || t("cart.invalidDiscount")}
          </CartActionBanner>
        ) : null}
        <Button
          type="submit"
          {...register("discount-apply")}
          className={dialogButtonClass}
          loading={phase === "sent" || pending}
          disabled={phase === "sent" || pending}
        >
          {t("cart.apply")}
        </Button>
      </form>
    </DialogFrame>
  );
}

export function GiftCardDialog({
  appliedGiftCards: _appliedGiftCards,
  layout = "aside",
  onPendingChange,
}: {
  appliedGiftCards: CartData["appliedGiftCards"];
  layout?: CartLayout;
  onPendingChange?: (pending: boolean) => void;
}) {
  const { t } = useTranslation();
  const { pathPrefix } = useLocale();
  const { refresh } = useCartActions();
  const { pathname, search } = useLocation();
  const [code, setCode] = useState("");
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const giftCardsPath = getLocalizedCartPath(pathPrefix, CART_GIFT_CARDS_PATH);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const giftCardCode = code.trim();
    if (!giftCardCode) {
      return;
    }
    setStatus("loading");
    onPendingChange?.(true);
    try {
      const errors = await postGiftCards(giftCardsPath, {
        intent: "add",
        giftCardCodes: [giftCardCode],
      });
      if (errors.length === 0) {
        refresh();
      }
      setStatus(errors.length === 0 ? "success" : "error");
    } finally {
      onPendingChange?.(false);
    }
  }

  return (
    <DialogFrame title={t("cart.giftCardTitle")} layout={layout}>
      <form
        method="post"
        action={giftCardsPath}
        onSubmit={handleSubmit}
        className="flex flex-col gap-2"
      >
        <input type="hidden" name="intent" value="add" />
        <input type="hidden" name="redirectTo" value={pathname + search} />
        <Input
          className={dialogInputClass}
          type="text"
          name="giftCardCodes"
          placeholder={t("cart.giftCardCode")}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setStatus("idle");
          }}
          required
        />
        {status === "success" ? (
          <CartActionBanner variant="success">
            {t("cart.giftCardApplied")}
          </CartActionBanner>
        ) : null}
        {status === "error" ? (
          <CartActionBanner variant="error">
            {t("cart.invalidGiftCard")}
          </CartActionBanner>
        ) : null}
        <Button
          type="submit"
          className={dialogButtonClass}
          loading={status === "loading"}
          disabled={status === "loading"}
        >
          {t("cart.apply")}
        </Button>
      </form>
    </DialogFrame>
  );
}

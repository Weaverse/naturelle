import { useEffect, useState } from "react";
import { Button } from "~/components/button";
import { useCart, useCartForm } from "~/components/cart/cart-store";
import { useCartStore } from "~/components/cart/store";
import { cn } from "~/utils/cn";

type AddLine = {
  merchandiseId?: string;
  quantity?: number;
  sellingPlanId?: string;
  attributes?: { key: string; value: string }[];
  selectedVariant?: unknown;
};

export function AddToCartButton({
  children,
  lines,
  className = "",
  variant = "primary",
  width = "full",
  disabled,
  onFetchingStateChange,
  onAdded,
  ...props
}: {
  children: React.ReactNode;
  lines: AddLine[];
  className?: string;
  variant?: "primary" | "secondary" | "outline";
  width?: "auto" | "full";
  disabled?: boolean;
  analytics?: unknown;
  onFetchingStateChange?: (state: string) => void;
  onAdded?: () => void;
  [key: string]: any;
}) {
  const line = lines[0];
  const { formProps, register } = useCartForm();
  const pending = useCart((state) => state.pending.cost === true);
  const errors = useCart((state) => state.errors);
  const [submitted, setSubmitted] = useState(false);
  const hasValidLine = Boolean(
    line?.merchandiseId &&
    Number.isInteger(line.quantity ?? 1) &&
    Number(line.quantity ?? 1) > 0,
  );

  useEffect(() => {
    if (!submitted || pending) {
      return;
    }
    setSubmitted(false);
    onFetchingStateChange?.("idle");
    if (errors.cart.userErrors.length === 0 && errors.network.length === 0) {
      onAdded?.();
    }
  }, [errors, onAdded, onFetchingStateChange, pending, submitted]);

  if (!line) {
    return null;
  }

  return (
    <form
      {...formProps({
        afterSubmit: () => {
          setSubmitted(true);
          onFetchingStateChange?.("submitting");
          useCartStore.getState().open();
        },
      })}
    >
      <input
        type="hidden"
        {...register("merchandiseId", { value: line.merchandiseId ?? "" })}
      />
      <input
        type="hidden"
        {...register("quantity", { value: line.quantity ?? 1 })}
      />
      {line.sellingPlanId ? (
        <input
          type="hidden"
          {...register("sellingPlanId", { value: line.sellingPlanId })}
        />
      ) : null}
      {line.attributes?.map((attribute) => (
        <input
          key={attribute.key}
          type="hidden"
          {...register("attributeValue", {
            key: attribute.key,
            value: attribute.value,
          })}
        />
      ))}
      <Button
        as="button"
        type="submit"
        {...register("add")}
        className={cn(
          width === "full" ? "w-full" : "w-auto",
          "text-base",
          className,
        )}
        disabled={Boolean(disabled || submitted || !hasValidLine)}
        loading={submitted}
        variant={variant}
        {...props}
      >
        {children}
      </Button>
    </form>
  );
}

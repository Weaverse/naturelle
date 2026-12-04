import type { ProductInput, ProductVariantInput } from "@shopify/hydrogen";
import { createProductComponents } from "@shopify/hydrogen/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "~/components/button";
import { useCart, useCartForm } from "~/components/cart/cart-store";
import { useCartStore } from "~/components/cart/store";
import { completeAddToCartAttempt } from "~/utils/add-to-cart-error";
import { cn } from "~/utils/cn";

type AddLine = {
  merchandiseId?: string;
  quantity?: number;
  sellingPlanId?: string;
  attributes?: { key: string; value: string }[];
  selectedVariant?: ProductVariantInput | null;
};

type AddToCartButtonProps = {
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
};

const {
  ProductProvider: OptimisticProductProvider,
  useProductForm: useOptimisticProductForm,
} = createProductComponents<ProductInput>();

function buildOptimisticProduct(variant: ProductVariantInput): ProductInput {
  const handle = variant.product?.handle || variant.id;

  return {
    id: handle,
    title: variant.product?.title || variant.title,
    handle,
    options: variant.selectedOptions.map(({ name, value }) => ({
      name,
      optionValues: [{ name: value, firstSelectableVariant: variant }],
    })),
    selectedOrFirstAvailableVariant: variant,
    adjacentVariants: [],
  };
}

export function AddToCartButton(props: AddToCartButtonProps) {
  const line = props.lines[0];
  const selectedVariant = line?.selectedVariant;

  if (selectedVariant && line.merchandiseId === selectedVariant.id) {
    return (
      <OptimisticProductProvider
        key={selectedVariant.id}
        product={buildOptimisticProduct(selectedVariant)}
      >
        <OptimisticAddToCartButton {...props} />
      </OptimisticProductProvider>
    );
  }

  return <CartAddToCartButton {...props} />;
}

function OptimisticAddToCartButton({
  children,
  lines,
  className = "",
  variant = "primary",
  width = "full",
  disabled,
  onFetchingStateChange,
  onAdded,
  ...props
}: AddToCartButtonProps) {
  const line = lines[0];
  const { errors, formProps, pending, register } = useOptimisticProductForm();
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const observedPending = useRef(false);
  const hasValidLine = Boolean(
    line?.merchandiseId &&
    Number.isInteger(line.quantity ?? 1) &&
    Number(line.quantity ?? 1) > 0,
  );

  useEffect(() => {
    if (!submitted) {
      return;
    }
    if (pending) {
      observedPending.current = true;
      return;
    }
    if (!observedPending.current) {
      return;
    }

    observedPending.current = false;
    setSubmitted(false);
    onFetchingStateChange?.("idle");
    completeAddToCartAttempt(errors.userErrors, errors.networkErrors, {
      onMessage: setErrorMessage,
      onSuccess: onAdded,
    });
  }, [errors, onAdded, onFetchingStateChange, pending, submitted]);

  if (!line) {
    return null;
  }

  return (
    <form
      {...formProps({
        beforeSubmit: () => {
          setErrorMessage(null);
          setSubmitted(true);
          onFetchingStateChange?.("submitting");
          useCartStore.getState().open();
        },
      })}
    >
      <input type="hidden" {...register("merchandiseId", {})} />
      <input
        type="hidden"
        {...register("quantity", { value: line.quantity ?? 1 })}
      />
      {line.sellingPlanId ? (
        <input type="hidden" name="sellingPlanId" value={line.sellingPlanId} />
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
        {...register("addToCart", {})}
        className={cn(
          width === "full" ? "w-full" : "w-auto",
          "text-base",
          className,
        )}
        disabled={Boolean(disabled || pending || !hasValidLine)}
        loading={pending}
        variant={variant}
        {...props}
      >
        {children}
      </Button>
      {errorMessage ? (
        <p
          role="alert"
          className="mt-2 font-body text-sm leading-[160%] text-red-600"
        >
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}

function CartAddToCartButton({
  children,
  lines,
  className = "",
  variant = "primary",
  width = "full",
  disabled,
  onFetchingStateChange,
  onAdded,
  ...props
}: AddToCartButtonProps) {
  const line = lines[0];
  const { formProps, register } = useCartForm();
  const pending = useCart((state) => state.pending.cost === true);
  const errors = useCart((state) => state.errors);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const observedPending = useRef(false);
  const hasValidLine = Boolean(
    line?.merchandiseId &&
    Number.isInteger(line.quantity ?? 1) &&
    Number(line.quantity ?? 1) > 0,
  );

  useEffect(() => {
    if (!submitted) {
      return;
    }
    if (pending) {
      observedPending.current = true;
      return;
    }
    if (!observedPending.current) {
      return;
    }

    observedPending.current = false;
    setSubmitted(false);
    onFetchingStateChange?.("idle");
    completeAddToCartAttempt(errors.cart.userErrors, errors.network, {
      onMessage: setErrorMessage,
      onSuccess: onAdded,
    });
  }, [errors, onAdded, onFetchingStateChange, pending, submitted]);

  if (!line) {
    return null;
  }

  return (
    <form
      {...formProps({
        afterSubmit: () => {
          setErrorMessage(null);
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
      {errorMessage ? (
        <p
          role="alert"
          className="mt-2 font-body text-sm leading-[160%] text-red-600"
        >
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}

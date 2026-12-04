import {
  ShopPayButton,
  type ShopPayButtonProps,
} from "@shopify/hydrogen/react";
import { useLayoutEffect, useRef } from "react";
import { cn } from "~/utils/cn";

type ProductShopPayButtonProps = ShopPayButtonProps & {
  className?: string;
  "data-motion"?: string;
};

export function ProductShopPayButton({
  className,
  "data-motion": dataMotion,
  ...props
}: ProductShopPayButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    // Hydrogen v6 keeps the branded button inside an open shadow root and does
    // not expose a height prop, so the outer h-13.5 alone cannot size it.
    const shopPayElement = containerRef.current?.querySelector(
      "hydrogen-shop-pay-button",
    );
    const button =
      shopPayElement?.shadowRoot?.querySelector<HTMLElement>(
        ".shop-pay-button",
      );

    if (button) {
      button.style.height = "var(--shop-pay-button-height)";
    }
  });

  return (
    <div
      className={cn("h-(--shop-pay-button-height)", className)}
      data-motion={dataMotion}
      ref={containerRef}
    >
      <ShopPayButton {...props} />
    </div>
  );
}

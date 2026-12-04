import assert from "node:assert/strict";
import test from "node:test";
import { LocaleProvider } from "@shopify/hydrogen/react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  CartProvider,
  useCartForm,
} from "../app/components/cart/cart-store.ts";

function CartForm() {
  const { formProps } = useCartForm();
  return createElement("form", formProps());
}

test("Hydrogen cart forms keep the selected market prefix", () => {
  const html = renderToStaticMarkup(
    createElement(
      LocaleProvider,
      {
        locale: { language: "FR", country: "CA", pathPrefix: "/fr-ca" },
      },
      createElement(CartProvider, null, createElement(CartForm)),
    ),
  );

  assert.match(html, /action="\/fr-ca\/api\/cart"/);
});

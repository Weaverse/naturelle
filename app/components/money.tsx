import { formatMoney, type MoneyV2 } from "@shopify/hydrogen";
import type {
  ComponentPropsWithoutRef,
  ElementType,
  JSX,
  ReactNode,
} from "react";
import { useRouteLoaderData } from "react-router";
import type { RootLoader } from "~/root";
import { DEFAULT_LOCALE } from "~/utils/const";
import { intlLocale } from "~/utils/locale";

type MoneyData = Partial<Pick<MoneyV2, "amount" | "currencyCode">>;

type MoneyPropsBase<T extends ElementType> = {
  as?: T;
  data: MoneyData;
  measurement?: { referenceUnit?: string | null };
  measurementSeparator?: ReactNode;
  withoutCurrency?: boolean;
  withoutTrailingZeros?: boolean;
};

export type MoneyProps<T extends ElementType = "div"> = MoneyPropsBase<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof MoneyPropsBase<T>>;

export function Money<T extends ElementType = "div">({
  as,
  data,
  measurement,
  measurementSeparator = "/",
  withoutCurrency,
  withoutTrailingZeros,
  ...props
}: MoneyProps<T>): JSX.Element | null {
  const rootData = useRouteLoaderData<RootLoader>("root");
  if (!(data.amount && data.currencyCode)) {
    return null;
  }
  const locale = rootData?.selectedLocale ?? DEFAULT_LOCALE;
  const formatted = formatMoney(data as MoneyV2, {
    locale: intlLocale(locale),
  });
  let output = formatted.localizedString;
  if (withoutCurrency && withoutTrailingZeros) {
    output = formatted.withoutTrailingZerosAndCurrency;
  } else if (withoutCurrency) {
    output = formatted.amount;
  } else if (withoutTrailingZeros) {
    output = formatted.withoutTrailingZeros;
  }
  const Wrapper: ElementType = as ?? "div";
  return (
    <Wrapper {...props}>
      {output}
      {measurement?.referenceUnit ? (
        <>
          {measurementSeparator}
          {measurement.referenceUnit}
        </>
      ) : null}
    </Wrapper>
  );
}

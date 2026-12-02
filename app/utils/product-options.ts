import type {
  ProductOptionFragment,
  ProductQuery,
  ProductVariantFragmentFragment,
} from "storefront-api.generated";

type SelectedOption = { name: string; value: string };
type Product = NonNullable<ProductQuery["product"]> & {
  selectedOrFirstAvailableVariant?: ProductVariantFragmentFragment | null;
  adjacentVariants: ProductVariantFragmentFragment[];
};

export type MappedProductOptions = Omit<
  ProductOptionFragment,
  "optionValues"
> & {
  optionValues: (ProductOptionFragment["optionValues"][number] & {
    variant?: ProductVariantFragmentFragment | null;
    handle: string;
    variantUriQuery: string;
    selected: boolean;
    exists: boolean;
    available: boolean;
    isDifferentProduct: boolean;
  })[];
};

const decodedVariantCache = new Map<string, Set<string>>();

export function decodeEncodedVariant(encoded: string) {
  if (!encoded) {
    return [];
  }
  if (!encoded.startsWith("v1_")) {
    throw new Error("Unsupported option value encoding");
  }

  const value = encoded.replace(/^v1_/, "");
  const tokenizer = /[ :,-]/g;
  const combinations: number[][] = [];
  const current: number[] = [];
  let index = 0;
  let depth = 0;
  let rangeStart: number | null = null;
  let token = tokenizer.exec(value);

  while (token) {
    const operation = token[0];
    const optionValueIndex =
      Number.parseInt(value.slice(index, token.index), 10) || 0;
    if (rangeStart !== null) {
      for (; rangeStart < optionValueIndex; rangeStart += 1) {
        current[depth] = rangeStart;
        combinations.push([...current]);
      }
      rangeStart = null;
    }
    current[depth] = optionValueIndex;
    if (operation === "-") {
      rangeStart = optionValueIndex;
    } else if (operation === ":") {
      depth += 1;
    } else {
      if (
        operation === " " ||
        (operation === "," && value[token.index - 1] !== ",")
      ) {
        combinations.push([...current]);
      }
      if (operation === ",") {
        current.pop();
        depth -= 1;
      }
    }
    index = tokenizer.lastIndex;
    token = tokenizer.exec(value);
  }

  const finalIndex = value.match(/\d+$/)?.[0];
  if (finalIndex) {
    const finalValueIndex = Number.parseInt(finalIndex, 10);
    if (rangeStart !== null) {
      for (; rangeStart <= finalValueIndex; rangeStart += 1) {
        current[depth] = rangeStart;
        combinations.push([...current]);
      }
    } else {
      current[depth] = finalValueIndex;
      combinations.push([...current]);
    }
  }
  return combinations;
}

function hasEncodedCombination(target: number[], encoded: string) {
  if (!target.length) {
    return false;
  }
  if (!decodedVariantCache.has(encoded)) {
    const combinations = new Set<string>();
    for (const values of decodeEncodedVariant(encoded)) {
      for (let index = 0; index < values.length; index += 1) {
        combinations.add(values.slice(0, index + 1).join(","));
      }
    }
    decodedVariantCache.set(encoded, combinations);
  }
  return decodedVariantCache.get(encoded)?.has(target.join(",")) ?? false;
}

function selectedOptionsToObject(options: SelectedOption[] = []) {
  return Object.fromEntries(options.map(({ name, value }) => [name, value]));
}

/** Compatibility port of Hydrogen 2026.4's removed getProductOptions helper. */
export function getProductOptions(product: Product): MappedProductOptions[] {
  const selectedVariant = product.selectedOrFirstAvailableVariant;
  const selectedOptions = selectedOptionsToObject(
    selectedVariant?.selectedOptions,
  );
  const selectedOptionNames = new Set(
    selectedVariant?.selectedOptions.map(({ name }) => name),
  );
  const optionIndexes = Object.fromEntries(
    product.options.map((option) => [
      option.name,
      Object.fromEntries(
        option.optionValues.map((value, index) => [value.name, index]),
      ),
    ]),
  );
  const variants = new Map<string, ProductVariantFragmentFragment>();
  for (const variant of [
    ...(selectedVariant ? [selectedVariant] : []),
    ...product.adjacentVariants,
  ]) {
    variants.set(
      JSON.stringify(selectedOptionsToObject(variant.selectedOptions)),
      variant,
    );
  }

  return product.options
    .filter((option) => selectedOptionNames.has(option.name))
    .map((option, optionIndex) => ({
      ...option,
      optionValues: option.optionValues.map((value) => {
        const targetOptions = { ...selectedOptions, [option.name]: value.name };
        const targetIndexes = Object.entries(targetOptions)
          .map(([name, selectedValue]) => optionIndexes[name]?.[selectedValue])
          .filter((index): index is number => typeof index === "number")
          .slice(0, optionIndex + 1);
        const variant =
          variants.get(JSON.stringify(targetOptions)) ??
          value.firstSelectableVariant;
        const variantOptions = selectedOptionsToObject(
          variant?.selectedOptions,
        );
        const handle = variant?.product?.handle ?? product.handle;

        return {
          ...value,
          variant,
          handle,
          variantUriQuery: new URLSearchParams(variantOptions).toString(),
          selected: selectedOptions[option.name] === value.name,
          exists: hasEncodedCombination(
            targetIndexes,
            product.encodedVariantExistence,
          ),
          available: hasEncodedCombination(
            targetIndexes,
            product.encodedVariantAvailability,
          ),
          isDifferentProduct: handle !== product.handle,
        };
      }),
    }));
}

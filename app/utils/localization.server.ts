import { Cache, gql } from "@shopify/hydrogen";
import type {
  CountryCode,
  CurrencyCode,
  LanguageCode,
} from "@shopify/hydrogen/storefront-api-types";
import type { I18nLocale, StoreLocalization } from "~/types/type-locale";
import type { Storefront } from "~/.server/storefront";
import { DEFAULT_LOCALE } from "~/utils/const";
import {
  getLocaleSegment,
  includeDefaultLocale,
  localeCode,
  localePathPrefix,
  shouldResolveStoreLocalization,
  storefrontLanguageCode,
} from "~/utils/locale";

type Language = {
  isoCode: LanguageCode;
  name: string;
  endonymName?: string | null;
};

type LocalizationQueryData = {
  localization: {
    country: {
      isoCode: CountryCode;
      name: string;
      currency: { isoCode: CurrencyCode };
    };
    language: Language;
    availableLanguages: Language[];
    availableCountries: {
      isoCode: CountryCode;
      name: string;
      currency: { isoCode: CurrencyCode };
      availableLanguages: Language[];
    }[];
  };
};

export async function loadStoreLocalization(
  storefront: Storefront,
  request: Request,
): Promise<StoreLocalization> {
  try {
    const { data, errors } = await storefront.graphql(LOCALIZATION_QUERY, {
      cache: Cache({
        maxAge: 10,
        staleWhileRevalidate: 0,
      }),
    });
    if (errors?.length || !data?.localization) {
      throw new Error(errors?.[0]?.message ?? "Missing localization data");
    }
    const { localization } = data as LocalizationQueryData;

    const liveLocales = localization.availableCountries.flatMap((country) => {
      const languages =
        country.isoCode === localization.country.isoCode
          ? mergeLanguages(
              country.availableLanguages,
              localization.availableLanguages,
            )
          : country.availableLanguages;

      return languages.map<I18nLocale>((language) => ({
        label: `${country.name} · ${country.currency.isoCode}`,
        language: language.isoCode as I18nLocale["language"],
        country: country.isoCode as I18nLocale["country"],
        currency: country.currency.isoCode,
        pathPrefix: localePathPrefix({
          language: language.isoCode as I18nLocale["language"],
          country: country.isoCode as I18nLocale["country"],
        }),
        countryName: country.name,
        languageName: language.endonymName || language.name,
      }));
    });

    const defaultLocale =
      liveLocales.find(
        (locale) => localeCode(locale) === localeCode(DEFAULT_LOCALE),
      ) ??
      liveLocales[0] ??
      DEFAULT_LOCALE;
    const availableLocales = includeDefaultLocale(liveLocales, defaultLocale);
    const requestedCode = getLocaleSegment(new URL(request.url).pathname);
    const selectedLocale =
      availableLocales.find((locale) => localeCode(locale) === requestedCode) ??
      defaultLocale;

    return {
      availableLocales,
      defaultLocale,
      selectedLocale,
    };
  } catch (error) {
    console.warn("Unable to load Shopify Markets localization", error);
    return getFallbackLocalization(request);
  }
}

export function shouldLoadStoreLocalization(request: Request) {
  const url = new URL(request.url);
  return shouldResolveStoreLocalization(request.method, url.pathname);
}

export function getFallbackLocalization(_request: Request): StoreLocalization {
  // Fail closed when Markets metadata is unavailable. An arbitrary
  // language-country URL must never become a trusted Storefront API locale.
  // Keep the request parameter for callers that use this fallback uniformly.
  return {
    availableLocales: [DEFAULT_LOCALE],
    defaultLocale: DEFAULT_LOCALE,
    selectedLocale: DEFAULT_LOCALE,
  };
}

export function getRequestI18n(request: Request): I18nLocale {
  const segment = getLocaleSegment(new URL(request.url).pathname);
  if (!segment) {
    return DEFAULT_LOCALE;
  }

  const [language, country] = segment.split("-");
  return {
    ...DEFAULT_LOCALE,
    language: storefrontLanguageCode(
      language,
      country,
    ) as I18nLocale["language"],
    country: country.toUpperCase() as I18nLocale["country"],
    pathPrefix: `/${segment}`,
  };
}

function mergeLanguages(...groups: Language[][]) {
  return Array.from(
    new Map(
      groups.flat().map((language) => [language.isoCode, language]),
    ).values(),
  );
}

const LOCALIZATION_QUERY = gql(`
  query StoreLocalization(
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    localization {
      country {
        isoCode
        name
        currency { isoCode }
      }
      language {
        isoCode
        name
        endonymName
      }
      availableLanguages {
        isoCode
        name
        endonymName
      }
      availableCountries {
        isoCode
        name
        currency { isoCode }
        availableLanguages {
          isoCode
          name
          endonymName
        }
      }
    }
  }
`);

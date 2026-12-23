import { gql } from "@shopify/hydrogen";
import {
  ARTICLE_FRAGMENT,
  COLLECTION_FRAGMENT,
  FEATURED_COLLECTION_FRAGMENT,
  MEDIA_FRAGMENT,
  PRODUCT_CARD_FRAGMENT,
  PRODUCT_OPTION_FRAGMENT,
  PRODUCT_VARIANT_FRAGMENT,
  SELLING_PLAN_GROUP_FRAGMENT,
} from "./fragments";

export const BLOG_QUERY = gql(
  `
query BlogSingle(
    $language: LanguageCode
    $blogHandle: String!
  ) @inContext(language: $language) {
    blog(handle: $blogHandle) {
      articles(first: 4) {
        nodes {
          ...Article
        }
      }
    }
  }
`,
  [ARTICLE_FRAGMENT],
);

export const FEATURED_PRODUCTS_QUERY = gql(
  `
  query Collection(
    $country: CountryCode
    $language: LanguageCode
    $handle: String!
    $totalProduct: Int!
  )
  @inContext(country: $country, language: $language) {
      collection(handle: $handle){
        id
        title
        handle
        products(first: $totalProduct) {
        nodes {
          ...ProductCard
        }
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

export const ALL_PRODUCTS_QUERY = gql(
  `
  query AllProducts(
    $country: CountryCode
    $language: LanguageCode
    $first: Int
    $last: Int
    $startCursor: String
    $endCursor: String
  ) @inContext(country: $country, language: $language) {
    products(first: $first, last: $last, before: $startCursor, after: $endCursor) {
      nodes {
        ...ProductCard
      }
      pageInfo {
        hasPreviousPage
        hasNextPage
        startCursor
        endCursor
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

export const PRODUCT_QUERY = gql(
  `
  query Product(
    $country: CountryCode
    $language: LanguageCode
    $handle: String!
    $namespace: String!
    $key: String!
    $selectedOptions: [SelectedOptionInput!]!
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      id
      title
      publishedAt
      vendor
      productType
      handle
      featuredImage {
        id
        url
        altText
        width
        height
      }
      descriptionHtml
      description
      encodedVariantExistence
      encodedVariantAvailability
      collections(first: 1) {
        nodes {
          id
          title
          handle
        }
      }
      rating: metafield(namespace: "reviews", key: "rating") {
        value
      }
      ratingCount: metafield(namespace: "reviews", key: "rating_count") {
        value
      }
      vegan: metafield(namespace: "info", key: "vegan") {
        value
      }
      summary: metafield(namespace: "info", key: "summary") {
        type
        value
      }
      overview: metafield(namespace: "info", key: "productDetails") {
        type
        value
      }
      ingredients: metafield(namespace: "info", key: "ingredients") {
        type
        value
      }
      instructions: metafield(namespace: "info", key: "instructions") {
        type
        value
      }
      options {
        ...ProductOption
      }
      metafield(namespace: $namespace, key: $key) {
        key
        id
        description
        namespace
        type
        value
        reference {
          __typename
          ... on Metaobject {
            id
            type
            fields {
              key
              value
            }
          }
        }
      } 
      selectedVariant: variantBySelectedOptions(selectedOptions: $selectedOptions, ignoreUnknownOptions: true, caseInsensitiveMatch: true) {
        ...ProductVariantFragment
      }
      media(first: 7) {
        nodes {
          ...Media
        }
      }
      variants(first: 1) {
        nodes {
          ...ProductVariantFragment
        }
      }
      requiresSellingPlan
      sellingPlanGroups(first: 5) {
        nodes {
          ...SellingPlanGroup
        }
      }
      seo {
        description
        title
      }
    }
    shop {
      name
      primaryDomain {
        url
      }
      shippingPolicy {
        body
        handle
      }
      refundPolicy {
        body
        handle
      }
    }
  }
`,
  [MEDIA_FRAGMENT, PRODUCT_OPTION_FRAGMENT, SELLING_PLAN_GROUP_FRAGMENT],
);

export const RECOMMENDED_PRODUCTS_QUERY = gql(
  `
  query productRecommendations(
    $productId: ID!
    $count: Int
    $country: CountryCode
    $language: LanguageCode
  ) @inContext(country: $country, language: $language) {
    recommended: productRecommendations(productId: $productId) {
      ...ProductCard
    }
    additional: products(first: $count, sortKey: BEST_SELLING) {
      nodes {
        ...ProductCard
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);

export const VARIANTS_QUERY = gql(
  `
  query variants(
    $country: CountryCode
    $language: LanguageCode
    $handle: String!
  ) @inContext(country: $country, language: $language) {
    product(handle: $handle) {
      variants(first: 250) {
        nodes {
          ...ProductVariantFragment
        }
      }
    }
  }
`,
  [PRODUCT_VARIANT_FRAGMENT],
);

export const COLLECTION_QUERY = gql(
  `
  query CollectionDetails(
    $handle: String!
    $country: CountryCode
    $language: LanguageCode
    $filters: [ProductFilter!]
    $priceRangeFilters: [ProductFilter!]
    $sortKey: ProductCollectionSortKeys!
    $reverse: Boolean
    $first: Int
    $last: Int
    $startCursor: String
    $endCursor: String
  ) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      id
      handle
      title
      description
      ...Collection
      products(
        first: $first,
        last: $last,
        before: $startCursor,
        after: $endCursor,
        filters: $filters,
        sortKey: $sortKey,
        reverse: $reverse
      ) {
        filters {
          id
          label
          type
          values {
            id
            label
            count
            input
          }
        }
        nodes {
          ...ProductCard
        }
        pageInfo {
          hasPreviousPage
          hasNextPage
          endCursor
          startCursor
        }
      }
      lowestPriceProduct: products(
        first: 1
        filters: $priceRangeFilters
        sortKey: PRICE
        reverse: false
      ) {
        nodes {
          priceRange {
            minVariantPrice { amount currencyCode }
          }
        }
      }
      highestPriceProduct: products(
        first: 1
        filters: $priceRangeFilters
        sortKey: PRICE
        reverse: true
      ) {
        nodes {
          priceRange {
            maxVariantPrice { amount currencyCode }
          }
        }
      }
    }
    collections(first: 100) {
      edges {
        node {
          title
          handle
        }
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT, COLLECTION_FRAGMENT],
);

export const COLLECTIONS_QUERY = gql(
  `
  query StoreCollections(
    $country: CountryCode
    $endCursor: String
    $first: Int
    $language: LanguageCode
    $last: Int
    $startCursor: String
  ) @inContext(country: $country, language: $language) {
    collections(
      first: $first,
      last: $last,
      before: $startCursor,
      after: $endCursor
    ) {
      nodes {
        ...Collection
      }
      pageInfo {
        hasNextPage
        hasPreviousPage
        startCursor
        endCursor
      }
    }
  }
`,
  [COLLECTION_FRAGMENT],
);

export const BLOGS_PAGE_QUERY = gql(
  `
  query Blog(
    $language: LanguageCode
    $blogHandle: String!
    $pageBy: Int!
    $cursor: String
  ) @inContext(language: $language) {
    shop {
      name
    }
    blog(handle: $blogHandle) {
      title
      handle
      seo {
        title
        description
      }
      articles(first: $pageBy, after: $cursor) {
        edges {
          node {
            ...Article
          }
        }
      }
    }
  }
`,
  [ARTICLE_FRAGMENT],
);

export const ARTICLE_QUERY = gql(
  `
  query ArticleDetails(
    $language: LanguageCode
    $blogHandle: String!
    $articleHandle: String!
  ) @inContext(language: $language) {
    blog(handle: $blogHandle) {
      handle
      articleByHandle(handle: $articleHandle) {
        ...Article
      }
      articles (first: 20) {
        nodes {
            ...Article
        }
      }
    }
  }
`,
  [ARTICLE_FRAGMENT],
);

export const SEARCH_QUERY = gql(
  `
  query PaginatedSearch(
    $country: CountryCode
    $endCursor: String
    $first: Int
    $language: LanguageCode
    $last: Int
    $searchTerm: String!
    $sortKey: SearchSortKeys!
    $reverse: Boolean
    $productFilters: [ProductFilter!]
    $priceRangeFilters: [ProductFilter!]
    $startCursor: String
  ) @inContext(country: $country, language: $language) {
    search(
      first: $first
      last: $last
      before: $startCursor
      after: $endCursor
      sortKey: $sortKey
      reverse: $reverse
      query: $searchTerm
      types: [PRODUCT]
      productFilters: $productFilters
    ) {
      productFilters {
        id
        label
        type
        values {
          id
          label
          count
          input
        }
      }
      nodes {
        ...ProductCard
      }
      pageInfo {
        startCursor
        endCursor
        hasNextPage
        hasPreviousPage
      }
      totalCount
    }
    lowestPriceProduct: search(
      first: 1
      query: $searchTerm
      productFilters: $priceRangeFilters
      sortKey: PRICE
      reverse: false
      types: [PRODUCT]
    ) {
      nodes {
        ... on Product {
          priceRange {
            minVariantPrice {
              amount
              currencyCode
            }
          }
        }
      }
    }
    highestPriceProduct: search(
      first: 1
      query: $searchTerm
      productFilters: $priceRangeFilters
      sortKey: PRICE
      reverse: true
      types: [PRODUCT]
    ) {
      nodes {
        ... on Product {
          priceRange {
            maxVariantPrice {
              amount
              currencyCode
            }
          }
        }
      }
    }
  }

`,
  [PRODUCT_CARD_FRAGMENT],
);

export const FEATURED_ITEMS_QUERY = gql(
  `
  query FeaturedItems(
    $country: CountryCode
    $language: LanguageCode
    $pageBy: Int = 12
  ) @inContext(country: $country, language: $language) {
    featuredCollections: collections(first: 3, sortKey: UPDATED_AT) {
      nodes {
        ...FeaturedCollectionDetails
      }
    }
    featuredProducts: products(first: $pageBy) {
      nodes {
        ...ProductCard
      }
    }
  }

`,
  [PRODUCT_CARD_FRAGMENT, FEATURED_COLLECTION_FRAGMENT],
);

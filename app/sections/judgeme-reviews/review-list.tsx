import { useTranslation } from "@weaverse/hydrogen";
import { CircleCheck } from "lucide-react";
import { Fragment, useEffect, useRef, useState } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { Button } from "~/components/button";
import { StarRating } from "~/components/star-rating";
import { useRootLoaderData } from "~/root";
import type { ProductLoaderType } from "~/routes/($locale).products.$handle";
import type { JudgeMeReviewType, JudgemeReviewsData } from "~/types/judgeme";
import type { I18nLocale } from "~/types/type-locale";
import { DEFAULT_LOCALE } from "~/utils/const";
import {
  formatDate,
  formatNumber,
  usePrefixPathWithLocale,
} from "~/utils/locale";

const REVIEWS_PER_PAGE = 5;

type ReviewsApiResponse = JudgemeReviewsData & {
  productHandle: string;
};

function formatReviewDate(dateString: string, locale: I18nLocale) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return dateString;
  }
  return formatDate(date, locale);
}

export function ReviewList({
  judgemeReviews,
  emptyReviewsText,
}: {
  judgemeReviews: JudgemeReviewsData;
  emptyReviewsText: string;
}) {
  const { t } = useTranslation();
  const locale = useRootLoaderData()?.selectedLocale ?? DEFAULT_LOCALE;
  const { product } = useLoaderData<ProductLoaderType>();
  const fetcher = useFetcher<ReviewsApiResponse>();
  const [reviews, setReviews] = useState(judgemeReviews.reviews);
  const [currentPage, setCurrentPage] = useState(judgemeReviews.currentPage);
  const [totalPage, setTotalPage] = useState(judgemeReviews.totalPage);
  const processedData = useRef<JudgemeReviewsData | undefined>(undefined);
  const reviewsApi = usePrefixPathWithLocale(`/api/review/${product.handle}`);

  useEffect(() => {
    setReviews(judgemeReviews.reviews);
    setCurrentPage(judgemeReviews.currentPage);
    setTotalPage(judgemeReviews.totalPage);
    processedData.current = undefined;
  }, [judgemeReviews]);

  useEffect(() => {
    const nextData = fetcher.data;
    if (
      fetcher.state !== "idle" ||
      !nextData ||
      processedData.current === nextData
    ) {
      return;
    }
    processedData.current = nextData;
    if (nextData.productHandle !== product.handle) {
      return;
    }
    setReviews((current) => {
      const byId = new Map<string, JudgeMeReviewType>();
      for (const review of [...current, ...nextData.reviews]) {
        byId.set(review.id, review);
      }
      return [...byId.values()];
    });
    setCurrentPage(nextData.currentPage);
    setTotalPage(nextData.totalPage);
  }, [fetcher.data, fetcher.state, product.handle]);

  const loadMore = () => {
    if (fetcher.state !== "idle" || currentPage >= totalPage) {
      return;
    }
    fetcher.load(
      `${reviewsApi}?page=${currentPage + 1}&per_page=${REVIEWS_PER_PAGE}`,
    );
  };

  return (
    <section className="min-w-0 rounded-2xl bg-background-basic p-6 text-text md:p-8">
      <p className="text-center font-heading text-xl font-normal leading-normal tracking-[-0.01em] text-text uppercase">
        {t("reviews.title")} (
        {formatNumber(judgemeReviews.reviewNumber, locale)})
      </p>
      <div className="mx-auto mt-4 h-px w-12 bg-border-subtle" />

      {reviews.length === 0 ? (
        <p className="py-12 text-center text-text-subtle">{emptyReviewsText}</p>
      ) : (
        <div className="mt-6 flex flex-col gap-8" aria-live="polite">
          {reviews.map((review, index) => (
            <Fragment key={review.id}>
              <article
                data-motion="fade-up"
                className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6"
              >
                <div className="flex flex-col gap-3">
                  <StarRating rating={review.rating} className="gap-1" />
                  <div className="flex flex-col gap-1">
                    <p className="text-base font-semibold leading-[1.5] tracking-[-0.01em]">
                      {review.reviewer.name}
                    </p>
                    {review.verified && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-text-subtle">
                        <CircleCheck aria-hidden="true" className="size-3" />
                        {t("reviews.verifiedPurchase")}
                      </p>
                    )}
                  </div>
                </div>
                <div className="min-w-0 space-y-3">
                  {review.title && (
                    <p className="font-heading text-xl font-normal leading-normal tracking-[-0.01em] text-text">
                      {review.title}
                    </p>
                  )}
                  <time className="block text-[13px] leading-[1.6] tracking-[-0.01em] text-text-subtle">
                    {formatReviewDate(review.created_at, locale)}
                  </time>
                  <p className="text-[15px] leading-[1.6] tracking-[-0.01em]">
                    {review.body}
                  </p>
                </div>
              </article>
              {index < reviews.length - 1 && (
                <div
                  aria-hidden="true"
                  className="border-border-subtle border-t"
                />
              )}
            </Fragment>
          ))}
        </div>
      )}

      {currentPage < totalPage && (
        <div className="mt-6 flex justify-center border-border-subtle border-t pt-6">
          <Button
            variant="outline"
            fontFamily="body"
            className="rounded-xl text-base font-medium leading-[1.6] tracking-[-0.01em]"
            loading={fetcher.state !== "idle"}
            disabled={fetcher.state !== "idle"}
            onClick={loadMore}
          >
            {t("reviews.loadMore")}
          </Button>
        </div>
      )}
    </section>
  );
}

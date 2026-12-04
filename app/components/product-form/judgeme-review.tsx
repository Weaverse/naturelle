import type { WeaverseComponentProps } from "@weaverse/hydrogen/react-router";
import {
  createSchema,
  useParentInstance,
  useTranslation,
} from "@weaverse/hydrogen/react-router";
import { type RefObject, useEffect } from "react";
import { useFetcher, useLoaderData } from "react-router";
import { usePrefixPathWithLocale } from "~/utils/locale";
import { StarRating } from "../star-rating";

type JudgemeReviewsData = {
  rating: number;
  reviewNumber: number;
  error?: string;
};

let JudgemeReview = ({
  ref,
  ...props
}: WeaverseComponentProps & { ref?: RefObject<HTMLDivElement | null> }) => {
  const { t } = useTranslation();
  let loaderData = useLoaderData<{
    judgemeReviews: JudgemeReviewsData;
  }>();
  let judgemeReviews = loaderData?.judgemeReviews;
  let { load, data: fetchData } = useFetcher<JudgemeReviewsData>();
  let context = useParentInstance();
  let handle = context?.data?.product?.handle;
  let api = usePrefixPathWithLocale(`/api/review/${handle}`);

  useEffect(() => {
    if (judgemeReviews || !handle) {
      return;
    }
    load(api);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handle, api, load, judgemeReviews]);
  let data = judgemeReviews || fetchData;
  if (!data) {
    return null;
  }
  if (data.error) {
    return (
      <div {...props} ref={ref}>
        {data.error}
      </div>
    );
  }

  let reviewNumber = data.reviewNumber || 0;
  if (reviewNumber === 0) {
    return (
      <div {...props} ref={ref}>
        <span className="text-text-subtle text-sm">{t("reviews.noneYet")}</span>
      </div>
    );
  }

  let rating = Math.round((data.rating || 0) * 100) / 100;

  return (
    <div {...props} ref={ref}>
      <div className="space-x-2">
        <StarRating rating={rating} />
        <span className="align-top">({reviewNumber})</span>
      </div>
    </div>
  );
};

export default JudgemeReview;

export const schema = createSchema({
  type: "judgeme",
  title: "Judgeme review",
  settings: [],
});

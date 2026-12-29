import { ShopifyImage as Image } from "~/components/shopify-image";
import type { ArticleDetailsQuery } from "storefront-api.generated";
import { createSchema, useTranslation } from "@weaverse/hydrogen/react-router";
import type { RefObject } from "react";
import { useLoaderData } from "react-router";
import { IconArrowLeft, IconArrowRight } from "~/components/icon";
import { Link } from "~/components/link";
import { ProductShareLinks } from "~/components/product-form/pdp-form";
import { layoutInputs, Section, type SectionProps } from "~/components/section";
import { cn } from "~/utils/cn";
import { usePrefixClassNames } from "~/utils/misc";

type BlogPostProps = SectionProps;

let BlogPost = ({
  ref,
  ...props
}: BlogPostProps & { ref?: RefObject<HTMLElement | null> }) => {
  let { width = "fixed", className, ...rest } = props;
  const { t } = useTranslation();
  let {
    article,
    articleUrl,
    blog,
    formattedDate,
    previousArticle,
    nextArticle,
  } = useLoaderData<{
    article: NonNullable<ArticleDetailsQuery["blog"]["articleByHandle"]>;
    articleUrl: string;
    blog: { handle: string };
    formattedDate: string;
    previousArticle: NonNullable<
      ArticleDetailsQuery["blog"]["articles"]["nodes"][number]
    > | null;
    nextArticle: NonNullable<
      ArticleDetailsQuery["blog"]["articles"]["nodes"][number]
    > | null;
  }>();
  let { title, image, contentHtml, author, tags } = article;

  let articleContent = usePrefixClassNames(contentHtml, "wv-");

  if (article) {
    return (
      <Section
        ref={ref}
        {...rest}
        width={width}
        verticalPadding="none"
        className={cn(
          className,
          "h-fit py-10",
          width === "fixed" && "max-w-230",
        )}
      >
        <div className="flex flex-col h-fit gap-6">
          <div className="h-full flex flex-col">
            <div className="h-full flex items-center py-6 flex-col gap-4 mx-auto">
              {tags[0] && (
                <span className="rounded-sm bg-background-subtle-2 px-3.75 py-1 font-heading text-xl leading-[150%] font-normal tracking-[-0.2px] text-text">
                  {t("blog.productGuide")}
                </span>
              )}
              <h2 className="text-center text-text">{title}</h2>
              <p className="font-semibold text-text-subtle">
                {formattedDate}
                {author?.name && ` - ${author.name}`}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-9">
            {image && (
              <Image
                data={image}
                className="w-full h-[330px] sm:h-[720px] object-cover"
              />
            )}
            <article
              className="prose-lg"
              dangerouslySetInnerHTML={{ __html: articleContent }}
            />
            <div className="flex flex-col gap-2 py-0.5 sm:flex-row sm:items-center sm:justify-between">
              {tags.length > 0 && (
                <p className="font-body text-base leading-[160%] tracking-[-0.16px] text-text-subtle">
                  <span className="font-semibold">{t("blog.tags")}</span>{" "}
                  <span className="font-normal">{tags.join(", ")}</span>
                </p>
              )}
              <ProductShareLinks
                productUrl={articleUrl}
                title={title}
                className="gap-2 pt-0 text-base sm:ml-auto [&_a]:size-6 [&_svg]:size-6"
              />
            </div>
            <div aria-hidden="true" className="h-px w-full bg-border-subtle" />
            {(previousArticle || nextArticle) && (
              <nav
                aria-label={t("blog.articleNavigation")}
                className="grid grid-cols-2 gap-6"
              >
                <div>
                  {previousArticle && (
                    <Link
                      to={`/blogs/${blog.handle}/${previousArticle.handle}`}
                      className="group flex flex-col gap-2 text-text"
                    >
                      <span className="flex items-center gap-2 font-body text-base leading-[160%] font-semibold tracking-[-0.16px] text-text-subtle">
                        <IconArrowLeft className="size-5" />
                        {t("blog.previous")}
                      </span>
                      <span className="block font-heading text-xl leading-[150%] font-normal tracking-[-0.2px] text-text group-hover:underline">
                        {previousArticle.title}
                      </span>
                    </Link>
                  )}
                </div>
                <div className="text-right">
                  {nextArticle && (
                    <Link
                      to={`/blogs/${blog.handle}/${nextArticle.handle}`}
                      className="group flex flex-col gap-2 text-text"
                    >
                      <span className="flex items-center justify-end gap-2 text-right font-body text-base leading-[160%] font-semibold tracking-[-0.16px] text-text-subtle">
                        {t("blog.next")}
                        <IconArrowRight className="size-5" />
                      </span>
                      <span className="block font-heading text-xl leading-[150%] font-normal tracking-[-0.2px] text-text group-hover:underline">
                        {nextArticle.title}
                      </span>
                    </Link>
                  )}
                </div>
              </nav>
            )}
          </div>
        </div>
      </Section>
    );
  }
  return <section ref={ref} {...rest} />;
};

export default BlogPost;

export const schema = createSchema({
  type: "blog-post",
  previewImage:
    "https://cdn.shopify.com/s/files/1/0652/5888/1081/files/naturelle-blog-post.v1.webp?v=1798171403",
  title: "Blog post",
  limit: 1,
  enabled: ({ page }) => page.type === "ARTICLE",
  settings: [
    {
      group: "Blog post",
      inputs: layoutInputs.filter(
        ({ name }) =>
          name !== "divider" &&
          name !== "borderRadius" &&
          name !== "gap" &&
          name !== "verticalPadding",
      ),
    },
  ],
});

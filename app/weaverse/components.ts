import type { WeaverseComponent } from "@weaverse/hydrogen/react-router";
import * as ButtonCustom from "~/components/button-custom";
import * as Heading from "~/components/heading";
import * as Paragraph from "~/components/paragraph";
import * as SubHeading from "~/components/subheading";
import * as AllProducts from "~/sections/all-products/index";
import * as BeforeAndAfter from "~/sections/before-and-after/index";
import * as BeforeAndAfterSlide from "~/sections/before-and-after/slider";
import * as BlogPost from "~/sections/blog-post/blog-post";
import * as Blogs from "~/sections/blogs/index";
import * as CollectionBanner from "~/sections/collection-banner/collection-banner";
import * as CollectionFilters from "~/sections/collection-filters/index";
import * as CollectionListItem from "~/sections/collection-list/collection-list";
import * as CollectionList from "~/sections/collection-list/index";
import * as Collections from "~/sections/collections/index";
import * as ContactForm from "~/sections/contact-form/contact-form";
import * as ContactHighlightsContent from "~/sections/contact-highlights/content-item";
import * as ContactHighlights from "~/sections/contact-highlights/index";
import * as ContactHighlightItem from "~/sections/contact-highlights/item";
import * as Countdown from "~/sections/countdown/index";
import * as CountdownTimer from "~/sections/countdown/timer";
import * as FaqItem from "~/sections/faqs/faq-item";
import * as Faqs from "~/sections/faqs/index";
import * as FeaturedProducts from "~/sections/feature-product/index";
import * as FeaturedProductsList from "~/sections/feature-product/list-products";
import * as HeroStory from "~/sections/hero-story";
import * as HighlightContent from "~/sections/highlight/content-item";
import * as Highlights from "~/sections/highlight/index";
import * as HightlightItem from "~/sections/highlight/item";
import * as HeaderImage from "~/sections/image-banner/index";
import * as HotspotsItem from "~/sections/image-hotspots/hotspot-item";
import * as HotspotsImage from "~/sections/image-hotspots/image-item";
import * as Hotspots from "~/sections/image-hotspots/index";
import * as ImageWithTextContent from "~/sections/image-with-text/content";
import * as ImageWithTextImage from "~/sections/image-with-text/image";
import * as ImageWithText from "~/sections/image-with-text/index";
import * as ImageWithTextList from "~/sections/image-with-text-list";
import * as Instagram from "~/sections/instagram";
import * as InstagramItem from "~/sections/instagram/item";
import * as JudgemeReviewSection from "~/sections/judgeme-reviews/index";
import * as JudgemeReviewIndex from "~/sections/judgeme-reviews/review-index";
import * as MapSection from "~/sections/map";
import * as MapItem from "~/sections/map/item";
import * as Newsletter from "~/sections/newsletter/index";
import * as NewsletterInput from "~/sections/newsletter/input-email";
import * as NewsletterIcon from "~/sections/newsletter/newsletter-icon";
import * as Page from "~/sections/page/page";
import * as ProductDetailBadges from "~/sections/product-details/badges";
import * as ProductDetailBenefits from "~/sections/product-details/benefits";
import * as ProductDetailHowToUse from "~/sections/product-details/how-to-use";
import * as ProductDetails from "~/sections/product-details/index";
import * as ProductDetailIngredients from "~/sections/product-details/ingredients";
import * as ProductDetailResults from "~/sections/product-details/results";
import * as ProductDetailStory from "~/sections/product-details/story";
import * as ProductGrid from "~/sections/product-grid/index";
import * as ProductGridList from "~/sections/product-grid/list-products";
import * as ProductInformation from "~/sections/product-information/index";
import * as ProductPlacement from "~/sections/product-placement/index";
import * as ProductPlacementItems from "~/sections/product-placement/items";
import * as ProductPlacementItem from "~/sections/product-placement/product-item";
import * as PromotionGrid from "~/sections/promotion-grid";
import * as RelatedArticles from "~/sections/related-articles/related-articles";
import * as ScrollingText from "~/sections/scrolling-text/index";
import * as SingleProduct from "~/sections/single-product/index";
import * as SlideHeading from "~/sections/slides/heading";
import * as Slides from "~/sections/slides/index";
import * as SlideParagraph from "~/sections/slides/paragraph";
import * as Slide from "~/sections/slides/slide";
import * as SlideShowBanner from "~/sections/slideshow-banner/index";
import * as SlideShowBannerItem from "~/sections/slideshow-banner/slide-items";
import * as Spacer from "~/sections/spacer";
import * as StyleGuide from "~/sections/style-guide";
import * as Testimonials from "~/sections/testimonials/index";
import * as TestimonialReview from "~/sections/testimonials/review";
import * as VideoBanner from "~/sections/video-banner";

export const components: WeaverseComponent[] = [
  Heading,
  SubHeading,
  Paragraph,
  ButtonCustom,

  VideoBanner,
  ContactHighlights,
  ContactHighlightsContent,
  ContactHighlightItem,
  Highlights,
  HightlightItem,
  HighlightContent,
  HeroStory,
  ImageWithTextList,
  ImageWithText,
  ImageWithTextImage,
  ImageWithTextContent,
  ScrollingText,
  Testimonials,
  TestimonialReview,
  Slides,
  Slide,
  SlideHeading,
  SlideParagraph,
  Blogs,
  Instagram,
  InstagramItem,
  MapSection,
  MapItem,
  BeforeAndAfter,
  BeforeAndAfterSlide,
  FeaturedProducts,
  FeaturedProductsList,
  Faqs,
  FaqItem,
  CollectionList,
  CollectionListItem,
  Collections,
  AllProducts,
  ProductInformation,
  ProductDetails,
  ProductDetailBenefits,
  ProductDetailStory,
  ProductDetailIngredients,
  ProductDetailHowToUse,
  ProductDetailResults,
  ProductDetailBadges,
  SingleProduct,
  HeaderImage,
  CollectionFilters,
  Page,
  RelatedArticles,
  BlogPost,
  CollectionBanner,
  Newsletter,
  NewsletterInput,
  NewsletterIcon,
  SlideShowBanner,
  SlideShowBannerItem,
  ContactForm,
  Countdown,
  CountdownTimer,
  ProductPlacement,
  ProductPlacementItems,
  ProductPlacementItem,
  PromotionGrid,
  ProductGrid,
  ProductGridList,
  Hotspots,
  HotspotsItem,
  HotspotsImage,
  Spacer,
  JudgemeReviewSection,
  JudgemeReviewIndex,
  StyleGuide,
];

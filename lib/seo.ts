import type { Metadata } from "next";

export const SITE_URL = "https://ihealthpharmacy.ca";
export const SITE_NAME = "iHealth Pharmacy";
export const DEFAULT_OG_IMAGE = {
  url: "/services/all-services.jpg",
  width: 1200,
  height: 630,
  alt: "iHealth Pharmacy Chilliwack, BC",
};

interface PageMetaInput {
  /** Page title without the brand; the root layout's template appends " | iHealth Pharmacy". */
  title: string;
  description: string;
  /** Path of this page, e.g. "/about". Becomes its canonical URL and og:url. */
  path: string;
  image?: string;
  type?: "website" | "article";
}

/**
 * Metadata for one page: title, description, its own canonical, and Open Graph / Twitter
 * tags that describe this page rather than the homepage. Next merges metadata shallowly,
 * so a page that sets openGraph must set all of it; this helper keeps that in one place.
 */
export function pageMetadata({ title, description, path, image, type = "website" }: PageMetaInput): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const images = image ? [{ url: image, alt: title }] : [DEFAULT_OG_IMAGE];
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: SITE_NAME,
      locale: "en_CA",
      type,
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: images.map((i) => i.url),
    },
  };
}

/** schema.org BreadcrumbList for a page, from Home down to the page itself. */
export function breadcrumbJsonLd(trail: { name: string; path: string }[]) {
  const items = [{ name: "Home", path: "/" }, ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

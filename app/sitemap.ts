import { MetadataRoute } from "next";
import { getPublishedPosts } from "@/lib/content";
import { SITE_URL } from "@/lib/seo";

export const revalidate = 3600;

type Freq = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

// Public pages, most important first. Static pages carry no lastModified: a date that
// changes on every build tells search engines nothing and teaches them to ignore it.
// Only blog posts, which have real publish dates, include one.
const PAGES: [path: string, changeFrequency: Freq, priority: number][] = [
  ["/", "weekly", 1.0],
  ["/book", "weekly", 0.95],
  ["/prescription-refills", "monthly", 0.95],
  ["/new-prescription", "monthly", 0.9],
  ["/transfer", "monthly", 0.9],
  ["/services", "monthly", 0.9],
  ["/services/minor-ailments", "monthly", 0.9],
  ["/vaccinations", "monthly", 0.85],
  ["/services/med-review", "monthly", 0.85],
  ["/services/compounding", "monthly", 0.8],
  ["/services/delivery", "monthly", 0.8],
  ["/health-tips", "weekly", 0.8],
  ["/about", "monthly", 0.8],
  ["/contact", "monthly", 0.8],
  ["/careers", "monthly", 0.5],
  ["/subscribe", "yearly", 0.4],
  ["/privacy", "yearly", 0.3],
  ["/terms", "yearly", 0.3],
  ["/cookies", "yearly", 0.2],
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = PAGES.map(([path, changeFrequency, priority]) => ({
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
    changeFrequency,
    priority,
  }));

  const publishedPosts = await getPublishedPosts();
  const blogRoutes: MetadataRoute.Sitemap = publishedPosts.map((post) => ({
    url: `${SITE_URL}/blog/${post.slug}`,
    // YYYY-MM-DD publish date, passed through as-is (no Date round trip)
    ...(post.publishedAt ? { lastModified: post.publishedAt } : {}),
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...blogRoutes];
}

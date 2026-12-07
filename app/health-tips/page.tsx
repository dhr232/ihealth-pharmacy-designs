import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import Header from "../components/Header";
import Footer from "../components/Footer";
import HealthTipsDirectory from "./HealthTipsDirectory";
import { getPublishedPosts } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

// Refreshed on save from the admin panel, and every 5 minutes for scheduled posts.
export const revalidate = 300;

export const metadata: Metadata = pageMetadata({
  title: "Health Tips from Chilliwack Pharmacists",
  description:
    "Evidence-based health advice, BC PharmaCare guidance, vaccine updates, and senior care recommendations from your local Chilliwack pharmacists.",
  path: "/health-tips",
});

export default async function HealthTipsPage() {
  const publishedPosts = await getPublishedPosts();

  return (
    <div className="min-h-screen bg-white text-[var(--foreground)] antialiased">
      <Header />
      <main>
        <Suspense
          fallback={
            // Server-rendered heading and article links, so search engines see them before the
            // interactive directory loads.
            <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                Health tips from your local pharmacist.
              </h1>
              <ul className="mt-8 space-y-6">
                {publishedPosts.map((post) => (
                  <li key={post.slug}>
                    <Link href={`/blog/${post.slug}`} className="text-lg font-semibold text-[var(--brand)] hover:underline">
                      {post.title}
                    </Link>
                    <p className="mt-1 text-base text-[var(--muted)]">{post.excerpt}</p>
                  </li>
                ))}
              </ul>
            </div>
          }
        >
          <HealthTipsDirectory initialPosts={publishedPosts} />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
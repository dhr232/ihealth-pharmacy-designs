import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Book a Pharmacist Appointment in Chilliwack",
  description:
    "Book a minor ailment assessment, a vaccine or a one-on-one medication review with a pharmacist at iHealth Pharmacy in Chilliwack.",
  path: "/book",
});

export default function BookLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

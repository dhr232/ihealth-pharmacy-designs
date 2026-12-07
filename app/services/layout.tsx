import type { Metadata } from "next";

// The page is a client component, so its canonical lives in this segment layout.
export const metadata: Metadata = {
  alternates: { canonical: "/services" },
};

export default function ServicesLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

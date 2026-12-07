import type { Metadata } from "next";
import HomePage from "./HomePage";

// The homepage keeps the root layout's default title and description; it only adds its own
// canonical. (Canonicals are set per page: a root-level canonical would be inherited by
// every page and tell Google they are all copies of the homepage.)
export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default function Page() {
  return <HomePage />;
}

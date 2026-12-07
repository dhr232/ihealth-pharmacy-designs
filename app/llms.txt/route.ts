import { PHARMACY_INFO } from "@/data/pharmacy-info";
import { getPublishedPosts } from "@/lib/content";
import { SITE_URL } from "@/lib/seo";

// /llms.txt: a plain-text summary of the pharmacy for AI assistants (llmstxt.org format).
// Built from PHARMACY_INFO so phone, address, hours and email never drift from the site.
// Refreshed hourly so new health-tips articles appear.
export const revalidate = 3600;

// NIHB is in the billing data but is not offered (see .agents/product-marketing.md).
const NOT_OFFERED = /NIHB|Non-Insured/i;

export async function GET() {
  const info = PHARMACY_INFO;
  const plans = info.accreditation.directBilling.filter((p) => !NOT_OFFERED.test(p));
  let posts: { slug: string; title: string; excerpt: string }[] = [];
  try {
    posts = await getPublishedPosts();
  } catch {
    // The summary is still useful without the article list
  }

  const page = (path: string, title: string, note: string) => `- [${title}](${SITE_URL}${path}): ${note}`;

  const body = `# ${info.name}

> ${info.name} is an independent, family-run community pharmacy at ${info.address.full}, Canada. It is licensed by the ${info.accreditation.college}. Pharmacists fill and refill prescriptions, assess and prescribe for BC minor ailments and contraception, give vaccines, do medication reviews, and offer free same-day prescription delivery across Chilliwack.

Not to be confused with other businesses named "iHealth Pharmacy" elsewhere in Canada: this one is in Chilliwack, British Columbia.

## Key facts

- Address: ${info.address.full}
- Phone: ${info.phoneDisplay}
- Email: ${info.email}
- Website: ${SITE_URL}
- Store hours: ${info.hours.map((h) => `${h.days} ${h.time}`).join("; ")}
- Online appointment booking: ${info.onlineBooking.summary}, at ${SITE_URL}/book
- Languages: ${info.languagesSummary}
- Delivery: free same-day prescription delivery across Chilliwack, no minimum order
- Refills: many in-stock prescription refills are ready in under 30 minutes; refills can also be requested by WhatsApp photo
- Transfers: free; the pharmacy contacts the previous pharmacy to move prescriptions
- Google rating: ${info.address.googleRating} stars
- Direct billing: ${plans.join(", ")}, and more
- Flu and COVID-19 vaccines are booked through the BC Government (Get Vaccinated) site, not on this website

## Services

${[
    page("/prescription-refills", "Prescription refills", "request a refill online"),
    page("/new-prescription", "New prescriptions", "send a photo of a new prescription"),
    page("/transfer", "Prescription transfers", "switch your prescriptions to iHealth Pharmacy"),
    page("/services/minor-ailments", "Minor ailments", "pharmacist assessment and prescribing for common conditions in BC"),
    page("/vaccinations", "Vaccinations", "shingles, travel and routine vaccines given by a pharmacist"),
    page("/services/med-review", "Medication review", "one-on-one review of everything you take"),
    page("/services/compounding", "Compounding", "medications prepared to your prescription"),
    page("/services/delivery", "Free delivery", "same-day prescription delivery across Chilliwack"),
    page("/book", "Book an appointment", `online booking, ${info.onlineBooking.summary}`),
  ].join("\n")}

## About

${[
    page("/about", "About us", "the family-run team and how they look after patients"),
    page("/contact", "Hours and location", "address, map, parking and hours"),
    page("/careers", "Careers", "current openings and how to apply"),
    page("/health-tips", "Health tips", "articles written by the pharmacy team"),
  ].join("\n")}
${
    posts.length
      ? `
## Health tips articles

${posts.map((p) => page(`/blog/${p.slug}`, p.title, p.excerpt)).join("\n")}
`
      : ""
  }
## Optional

${[page("/privacy", "Privacy policy", "how personal information is handled"), page("/terms", "Terms of use", "website terms")].join("\n")}
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}

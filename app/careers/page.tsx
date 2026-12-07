import type { Metadata } from "next";
import Link from "next/link";
import { Check, ChevronRight, Lock } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { BlurReveal } from "../components/MotionKit";
import CareersForm from "./CareersForm";
import { PHARMACY_INFO } from "@/data/pharmacy-info";
import { OPEN_ROLES } from "@/data/careers";

export const metadata: Metadata = {
  title: "Careers — iHealth Pharmacy Chilliwack",
  description:
    "Join the team at iHealth Pharmacy, an independent, family-run pharmacy on Yale Road in Chilliwack. Send us your resume online.",
  alternates: { canonical: "/careers" },
};

const DUTIES = [
  "Looking after patients at the counter and on the phone",
  "Preparing prescriptions and MyHealthPack blister packs as a team",
  "Getting orders out for our free same-day delivery across Chilliwack",
];

export default function CareersPage() {
  return (
    <div className="min-h-screen bg-white text-[var(--foreground)] antialiased">
      <Header />

      <main>
        {/* Intro */}
        <section className="bg-[var(--surface)]">
          <div className="mx-auto max-w-7xl px-4 pb-14 pt-8 sm:px-6 lg:px-8 lg:pb-20 lg:pt-10">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-[var(--muted)]">
              <Link href="/" className="inline-flex min-h-11 items-center transition hover:text-[var(--brand)]">
                Home
              </Link>
              <ChevronRight size={16} aria-hidden="true" />
              <span aria-current="page" className="font-semibold text-[var(--foreground)]">
                Careers
              </span>
            </nav>

            <BlurReveal className="mt-6 lg:mt-10">
              <h1 className="max-w-3xl text-balance text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Work at iHealth Pharmacy <span className="text-[var(--brand)]">in Chilliwack.</span>
              </h1>
            </BlurReveal>
            <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-[var(--muted)]">
              We are an independent, family-run pharmacy on Yale Road, and we are growing our team. Send us
              your resume and a few details, and we will be in touch.
            </p>
          </div>
        </section>

        {/* Apply */}
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-16">
            <div className="lg:col-span-5 lg:row-start-1">
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Send us your application.</h2>
              <p className="mt-3 text-pretty text-base leading-relaxed text-[var(--muted)]">
                It takes a few minutes. Every field is needed unless it says optional.
              </p>

              <dl className="mt-8 grid gap-4 border-y border-[var(--border)] py-6 text-base">
                <div className="grid grid-cols-[6.5rem_1fr] gap-3">
                  <dt className="text-[var(--muted)]">{OPEN_ROLES.length > 1 ? "Roles" : "Role"}</dt>
                  <dd className="font-semibold">
                    {OPEN_ROLES.map((r) => (
                      <span key={r} className="block">
                        {r}
                      </span>
                    ))}
                  </dd>
                </div>
                <div className="grid grid-cols-[6.5rem_1fr] gap-3">
                  <dt className="text-[var(--muted)]">Where</dt>
                  <dd>{PHARMACY_INFO.address.full}</dd>
                </div>
                <div className="grid grid-cols-[6.5rem_1fr] gap-3">
                  <dt className="text-[var(--muted)]">Hours</dt>
                  <dd>
                    Shifts within our store hours:
                    {PHARMACY_INFO.hours
                      .filter((h) => !/closed/i.test(h.time) && !/holiday/i.test(h.days))
                      .map((h) => (
                      <span key={h.days} className="block">
                        {h.days}, {h.time}
                      </span>
                    ))}
                  </dd>
                </div>
              </dl>

              <h3 className="mt-8 text-base font-semibold">The work we do together</h3>
              <ul className="mt-3 space-y-3">
                {DUTIES.map((duty) => (
                  <li key={duty} className="flex gap-3 text-base leading-relaxed">
                    <Check size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--brand-secondary)]" />
                    <span>{duty}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7 lg:row-span-2 lg:row-start-1">
              <CareersForm roles={[...OPEN_ROLES]} />
            </div>

            {/* Privacy note: after the form on phones, under the role details on desktop */}
            <aside
              aria-labelledby="careers-privacy"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 lg:col-span-5 lg:row-start-2 lg:self-start"
            >
              <h3 id="careers-privacy" className="flex items-center gap-2 text-base font-semibold">
                <Lock size={18} aria-hidden="true" className="text-[var(--brand)]" />
                Privacy note
              </h3>
              <p className="mt-3 text-base leading-relaxed text-[var(--muted)]">
                We use what you send only to review your application for a job at {PHARMACY_INFO.name}. Your
                details and resume are emailed to our pharmacy team and kept in our staff-only system, never on
                a public page. Please do not include health information. To withdraw your application or ask us
                to delete it, call{" "}
                <a
                  href={`tel:+1${PHARMACY_INFO.phoneRaw}`}
                  className="font-medium text-[var(--brand)] underline underline-offset-4"
                >
                  {PHARMACY_INFO.phoneDisplay}
                </a>
                . Read our{" "}
                <Link href="/privacy" className="font-medium text-[var(--brand)] underline underline-offset-4">
                  privacy policy
                </Link>
                .
              </p>
            </aside>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

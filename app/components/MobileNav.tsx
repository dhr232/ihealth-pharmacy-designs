"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowLeftRight,
  Briefcase,
  CalendarCheck,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Home,
  MapPin,
  Phone,
  RefreshCw,
  Stethoscope,
} from "lucide-react";
import type { MegaMenuItem } from "@/components/ui/mega-menu";
import { PHARMACY_INFO, getOpenStatus } from "@/data/pharmacy-info";
import { getBookingUrl } from "@/lib/routes";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type SubItem = NonNullable<MegaMenuItem["subMenus"]>[number]["items"][number];

interface MobileNavProps {
  items: MegaMenuItem[];
  /** Pixel offset of the header's bottom edge, so the sheet starts right under it. */
  top: number;
  homeHref: string;
  onHomeClick: (e: React.MouseEvent<HTMLAnchorElement>) => void;
  onClose: () => void;
}

/** "/about#team" is current on /about; plain "/services/x" must match exactly. */
function isCurrent(pathname: string, href?: string): boolean {
  if (!href || href.startsWith("http")) return false;
  const path = href.split("#")[0].split("?")[0] || "/";
  return path === pathname;
}

/** Section links, plus the feature card as an overview link when it is not already listed. */
function sectionGroups(item: MegaMenuItem) {
  const groups = (item.subMenus ?? []).map((g) => ({ title: g.title, items: g.items as SubItem[] }));
  const card = item.featureCard;
  const listed = groups.some((g) => g.items.some((i) => i.href?.split("#")[0] === card?.href));
  if (card && !listed && groups[0]) {
    groups[0] = {
      ...groups[0],
      items: [{ label: card.title, description: card.description, icon: Stethoscope, href: card.href }, ...groups[0].items],
    };
  }
  return groups;
}

export default function MobileNav({ items, top, homeHref, onHomeClick, onClose }: MobileNavProps) {
  const pathname = usePathname() || "/";
  const reduceMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  const [status] = useState(() => getOpenStatus());

  // Open the section that holds the current page, so people see where they are.
  const [openId, setOpenId] = useState<number | null>(
    () => items.find((i) => sectionGroups(i).some((g) => g.items.some((s) => isCurrent(pathname, s.href))))?.id ?? null
  );

  // Lock page scroll behind the sheet, focus into it, close on Escape, keep Tab inside.
  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>("a, button")?.focus({ preventScroll: true });

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"));
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const rowBase =
    "flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--brand)]";
  const currentRow = "bg-[var(--brand-subtle)] text-[var(--brand)]";
  const idleRow = "text-[var(--foreground)] active:bg-[var(--surface)] hover:bg-[var(--surface)]";

  // Rendered into <body>: the sticky header uses backdrop-blur, which would otherwise
  // make this fixed sheet position against the header instead of the screen.
  return createPortal(
    <motion.div
      ref={panelRef}
      id="mobile-nav"
      role="dialog"
      aria-modal="true"
      aria-label="Site menu"
      initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, transition: { duration: 0.16 } }}
      transition={{ duration: 0.32, ease: EASE }}
      style={{ top }}
      className="fixed inset-x-0 bottom-0 z-[70] flex flex-col border-t border-[var(--border)] bg-white xl:hidden"
    >
      <nav aria-label="Main" className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
        {/* Most-used tasks first, in thumb reach of the top of the sheet */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/prescription-refills"
            onClick={onClose}
            className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[var(--brand)] px-3 text-base font-semibold text-white shadow-[0_6px_14px_-8px_rgba(61,95,224,0.8)] transition hover:bg-[var(--brand-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
          >
            <RefreshCw size={18} aria-hidden="true" />
            Refill
          </Link>
          <Link
            href={getBookingUrl()}
            onClick={onClose}
            className="flex min-h-14 items-center justify-center gap-2 rounded-xl bg-[var(--brand-secondary)] px-3 text-base font-semibold text-white shadow-[0_6px_14px_-8px_rgba(76,175,125,0.9)] transition hover:bg-[var(--brand-secondary-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-secondary)]"
          >
            <CalendarCheck size={18} aria-hidden="true" />
            Book online
          </Link>
          <Link
            href="/transfer"
            onClick={onClose}
            className="col-span-2 flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[var(--brand-secondary)]/50 bg-[var(--brand-secondary-subtle)] px-3 text-base font-semibold text-[#2c7a54] transition hover:border-[var(--brand-secondary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-secondary)]"
          >
            <ArrowLeftRight size={18} aria-hidden="true" />
            Transfer your prescriptions to us
          </Link>
        </div>

        <ul className="mt-5 space-y-1">
          <li>
            <Link
              href={homeHref}
              onClick={(e) => {
                onClose();
                onHomeClick(e);
              }}
              aria-current={pathname === "/" ? "page" : undefined}
              className={`${rowBase} text-lg font-semibold ${pathname === "/" ? currentRow : idleRow}`}
            >
              <Home size={20} aria-hidden="true" className="shrink-0 text-[var(--muted)]" />
              Home
            </Link>
          </li>

          {items.map((item) => {
            if (item.link) {
              const current = isCurrent(pathname, item.link);
              const Icon = item.external ? Stethoscope : item.link === "/careers" ? Briefcase : MapPin;
              return (
                <li key={item.id}>
                  <Link
                    href={item.link}
                    onClick={onClose}
                    {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    aria-current={current ? "page" : undefined}
                    className={`${rowBase} text-lg font-semibold ${current ? currentRow : idleRow}`}
                  >
                    <Icon size={20} aria-hidden="true" className="shrink-0 text-[var(--muted)]" />
                    <span className="flex-1">{item.external ? "Book a doctor" : item.label}</span>
                    {item.external ? (
                      <span className="flex items-center gap-1 text-sm font-normal text-[var(--muted)]">
                        Opens new tab
                        <ExternalLink size={14} aria-hidden="true" />
                      </span>
                    ) : null}
                  </Link>
                </li>
              );
            }

            const groups = sectionGroups(item);
            const open = openId === item.id;
            const panelId = `mobile-nav-section-${item.id}`;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : item.id)}
                  aria-expanded={open}
                  aria-controls={panelId}
                  className={`${rowBase} text-lg font-semibold ${idleRow}`}
                >
                  <span className="flex-1">{item.label}</span>
                  <ChevronDown
                    size={20}
                    aria-hidden="true"
                    className={`shrink-0 text-[var(--muted)] transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {open ? (
                    <motion.div
                      id={panelId}
                      initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      animate={reduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                      exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <div className="pb-3 pl-1 pt-1">
                        {groups.map((group) => (
                          <div key={group.title} className="mt-1 first:mt-0">
                            {groups.length > 1 ? (
                              <p className="px-3 pb-1 pt-3 text-sm font-semibold text-[var(--muted)]">{group.title}</p>
                            ) : null}
                            <ul>
                              {group.items.map((sub) => {
                                const current = isCurrent(pathname, sub.href);
                                const SubIcon = sub.icon;
                                return (
                                  <li key={sub.label}>
                                    <Link
                                      href={sub.href || "#"}
                                      onClick={onClose}
                                      {...(sub.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                                      aria-current={current ? "page" : undefined}
                                      className={`${rowBase} py-2.5 ${current ? currentRow : idleRow}`}
                                    >
                                      <span
                                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                                          sub.iconClass?.split(" group-hover")[0] ?? "border-[var(--border)] bg-[var(--surface)] text-[var(--brand)]"
                                        }`}
                                      >
                                        <SubIcon className="h-[18px] w-[18px]" />
                                      </span>
                                      <span className="min-w-0 flex-1">
                                        <span className="block text-base font-semibold leading-snug">{sub.label}</span>
                                        <span className="mt-0.5 block text-sm leading-snug text-[var(--muted)]">
                                          {sub.description}
                                        </span>
                                      </span>
                                      {sub.external ? (
                                        <ExternalLink size={16} aria-label="Opens in a new tab" className="shrink-0 text-[var(--muted)]" />
                                      ) : (
                                        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-[var(--border)]" />
                                      )}
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Always-visible way to reach a person */}
      <div className="border-t border-[var(--border)] bg-white px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_20px_-16px_rgba(30,42,68,0.4)]">
        <p className="mb-2.5 flex items-center gap-2 text-sm text-[var(--muted)]">
          <Clock size={16} aria-hidden="true" />
          <span className={`font-semibold ${status.isOpen ? "text-[#2c7a54]" : "text-[var(--foreground)]"}`}>
            {status.isOpen ? "Open now" : "Closed now"}
          </span>
          <span aria-hidden="true">·</span>
          <span>{status.detail}</span>
        </p>
        <a
          href={`tel:+1${PHARMACY_INFO.phoneRaw}`}
          className="flex min-h-14 w-full items-center justify-center gap-2.5 rounded-xl border-2 border-[var(--brand)] text-lg font-semibold text-[var(--brand)] transition hover:bg-[var(--brand-subtle)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
        >
          <Phone size={20} aria-hidden="true" />
          Call <span className="tabular-nums">{PHARMACY_INFO.phoneDisplay}</span>
        </a>
      </div>
    </motion.div>,
    document.body
  );
}

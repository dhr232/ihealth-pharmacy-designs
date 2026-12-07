"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, ArrowRight, CheckCircle2, ChevronDown, FileText, Loader2, Upload, X } from "lucide-react";
import { PHARMACY_INFO } from "@/data/pharmacy-info";
import { formatPhoneNumber, isValidEmail, isValidPhone } from "@/lib/validation";
import {
  NOTE_MAX_CHARS,
  RESUME_ACCEPT,
  RESUME_MAX_BYTES,
  RESUME_MAX_LABEL,
  resumeKindFromName,
} from "@/data/careers";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

type Field = "fullName" | "email" | "phone" | "role" | "resume" | "consent";
type Errors = Partial<Record<Field, string>>;

const FIELD_ORDER: Field[] = ["fullName", "email", "phone", "role", "resume", "consent"];

const inputBase =
  "block w-full rounded-lg border bg-white px-4 py-3 text-base text-[var(--foreground)] outline-none transition placeholder:text-[var(--muted)]/70 focus:ring-4";
const inputOk = "border-[var(--border)] focus:border-[var(--brand)] focus:ring-[var(--brand)]/15";
const inputBad = "border-red-600 focus:border-red-600 focus:ring-red-600/15";

function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function checkResume(file: File | null): string | undefined {
  if (!file) return "Please attach your resume.";
  if (!resumeKindFromName(file.name)) return "Please choose a PDF or Word file (.pdf, .doc or .docx).";
  if (file.size > RESUME_MAX_BYTES) return `This file is ${formatSize(file.size)}. Please choose one under ${RESUME_MAX_LABEL}.`;
  if (file.size === 0) return "This file is empty. Please choose another one.";
  return undefined;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-sm font-medium text-red-700">
      <AlertCircle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export default function CareersForm({ roles }: { roles: string[] }) {
  const reduceMotion = useReducedMotion();
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState(roles.length === 1 ? roles[0] : "");
  const [note, setNote] = useState("");
  const [consent, setConsent] = useState(false);
  const [resume, setResume] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [serverError, setServerError] = useState("");
  const [sentTo, setSentTo] = useState({ name: "", email: "" });

  function validate(): Errors {
    const next: Errors = {};
    if (fullName.trim().length < 2) next.fullName = "Please enter your full name.";
    if (!isValidEmail(email)) next.email = "Please enter an email address like name@example.com.";
    if (!isValidPhone(phone)) next.phone = "Please enter a 10-digit phone number.";
    if (!role) next.role = "Please choose the role you are applying for.";
    const resumeError = checkResume(resume);
    if (resumeError) next.resume = resumeError;
    if (!consent) next.consent = "Please tick this box so we can review your application.";
    return next;
  }

  function clearError(field: Field) {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function pickFile(file: File | null) {
    setResume(file);
    setErrors((prev) => ({ ...prev, resume: file ? checkResume(file) : undefined }));
  }

  function removeFile() {
    setResume(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    // The picker is shown again on the next render; move focus there for keyboard users.
    requestAnimationFrame(() => fileInputRef.current?.focus());
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    const firstBad = FIELD_ORDER.find((f) => found[f]);
    if (firstBad) {
      formRef.current?.querySelector<HTMLElement>(`[data-field="${firstBad}"]`)?.focus();
      return;
    }

    setStatus("sending");
    setServerError("");

    const body = new FormData();
    body.set("fullName", fullName.trim());
    body.set("email", email.trim());
    body.set("phone", phone);
    body.set("role", role);
    body.set("note", note.trim());
    body.set("consent", "yes");
    body.set("botcheck", String(new FormData(e.currentTarget).get("botcheck") ?? ""));
    if (resume) body.set("resume", resume, resume.name);

    try {
      const res = await fetch("/api/careers", { method: "POST", body });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; message?: string };
      if (res.ok && data.success) {
        setSentTo({ name: fullName.trim().split(" ")[0], email: email.trim() });
        setStatus("success");
        return;
      }
      setStatus("error");
      setServerError(data.message ?? `Something went wrong. Please try again, or call us at ${PHARMACY_INFO.phoneDisplay}.`);
    } catch {
      setStatus("error");
      setServerError(`We could not reach our server. Check your connection and try again, or call us at ${PHARMACY_INFO.phoneDisplay}.`);
    }
  }

  const sending = status === "sending";
  const describedBy = (field: Field, extra?: string) =>
    [errors[field] ? `careers-${field}-error` : "", extra ?? ""].filter(Boolean).join(" ") || undefined;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white p-5 shadow-[0_12px_32px_-20px_rgba(30,42,68,0.35)] sm:p-8">
      <AnimatePresence mode="wait" initial={false}>
        {status === "success" ? (
          <motion.div
            key="done"
            role="status"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: EASE }}
            className="py-6 sm:py-10"
          >
            <CheckCircle2 size={44} aria-hidden="true" className="text-[var(--brand-secondary)]" />
            <h3 className="mt-5 text-2xl font-semibold tracking-tight sm:text-3xl">
              Thank you, {sentTo.name}. Your application is in.
            </h3>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-[var(--muted)]">
              We sent a confirmation to <strong className="font-semibold text-[var(--foreground)]">{sentTo.email}</strong>.
              Our team will review your resume, and if your experience is a good fit we will contact you by phone
              or email.
            </p>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-[var(--muted)]">
              Questions in the meantime? Call us at{" "}
              <a href={`tel:+1${PHARMACY_INFO.phoneRaw}`} className="font-medium text-[var(--brand)] underline underline-offset-4">
                {PHARMACY_INFO.phoneDisplay}
              </a>
              .
            </p>
            <Link
              href="/"
              className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-lg border border-[var(--border)] px-5 text-base font-semibold transition hover:border-[var(--brand)] hover:text-[var(--brand)]"
            >
              Back to the home page
            </Link>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            ref={formRef}
            onSubmit={handleSubmit}
            noValidate
            exit={reduceMotion ? undefined : { opacity: 0, y: -8, transition: { duration: 0.2 } }}
            // grid-cols-1 = minmax(0, 1fr): without it the column grows to fit a long resume
            // file name and pushes every field past the card's edge
            className="grid grid-cols-1 gap-6"
            aria-describedby={status === "error" ? "careers-server-error" : undefined}
          >
            {/* Honeypot for bots; hidden from people and screen readers */}
            <input type="text" name="botcheck" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

            <div>
              <label htmlFor="careers-fullName" className="mb-2 block text-base font-semibold">
                Full name
              </label>
              <input
                id="careers-fullName"
                data-field="fullName"
                type="text"
                autoComplete="name"
                value={fullName}
                maxLength={120}
                onChange={(e) => {
                  setFullName(e.target.value);
                  clearError("fullName");
                }}
                aria-invalid={!!errors.fullName}
                aria-describedby={describedBy("fullName")}
                className={`${inputBase} ${errors.fullName ? inputBad : inputOk}`}
              />
              <FieldError id="careers-fullName-error" message={errors.fullName} />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label htmlFor="careers-email" className="mb-2 block text-base font-semibold">
                  Email
                </label>
                <input
                  id="careers-email"
                  data-field="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError("email");
                  }}
                  aria-invalid={!!errors.email}
                  aria-describedby={describedBy("email")}
                  className={`${inputBase} ${errors.email ? inputBad : inputOk}`}
                />
                <FieldError id="careers-email-error" message={errors.email} />
              </div>
              <div>
                <label htmlFor="careers-phone" className="mb-2 block text-base font-semibold">
                  Phone
                </label>
                <input
                  id="careers-phone"
                  data-field="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(formatPhoneNumber(e.target.value));
                    clearError("phone");
                  }}
                  aria-invalid={!!errors.phone}
                  aria-describedby={describedBy("phone")}
                  className={`${inputBase} tabular-nums ${errors.phone ? inputBad : inputOk}`}
                />
                <FieldError id="careers-phone-error" message={errors.phone} />
              </div>
            </div>

            <div>
              {roles.length === 1 ? (
                <>
                  <p id="careers-role-label" className="mb-2 block text-base font-semibold">
                    Role you are applying for
                  </p>
                  <p
                    aria-labelledby="careers-role-label"
                    className="flex min-h-12 items-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 text-base"
                  >
                    {roles[0]}
                  </p>
                </>
              ) : (
                <>
                  <label htmlFor="careers-role" className="mb-2 block text-base font-semibold">
                    Role you are applying for
                  </label>
                  <div className="relative">
                    <select
                      id="careers-role"
                      data-field="role"
                      value={role}
                      onChange={(e) => {
                        setRole(e.target.value);
                        clearError("role");
                      }}
                      aria-invalid={!!errors.role}
                      aria-describedby={describedBy("role")}
                      className={`${inputBase} min-h-12 cursor-pointer appearance-none pr-12 ${role ? "" : "text-[var(--muted)]"} ${errors.role ? inputBad : inputOk}`}
                    >
                      <option value="" disabled>
                        Choose a role
                      </option>
                      {roles.map((r) => (
                        <option key={r} value={r} className="text-[var(--foreground)]">
                          {r}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={20}
                      aria-hidden="true"
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                    />
                  </div>
                  <FieldError id="careers-role-error" message={errors.role} />
                </>
              )}
            </div>

            {/* Resume */}
            <div>
              <p id="careers-resume-label" className="mb-2 block text-base font-semibold">
                Resume
              </p>
              {resume && !errors.resume ? (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-[var(--brand)]/40 bg-[var(--brand-subtle)] p-3 sm:flex-nowrap sm:p-4">
                  <FileText size={24} aria-hidden="true" className="shrink-0 text-[var(--brand)]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-semibold" title={resume.name}>
                      {resume.name}
                    </p>
                    <p className="text-sm text-[var(--muted)]">{formatSize(resume.size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-3 text-sm font-semibold text-[var(--brand)] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-[var(--foreground)] transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]"
                  >
                    <X size={16} aria-hidden="true" />
                    Remove
                  </button>
                </div>
              ) : null}
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  pickFile(e.dataTransfer.files?.[0] ?? null);
                }}
                className={`group relative flex cursor-pointer items-center gap-4 rounded-lg border-2 border-dashed p-4 transition focus-within:border-[var(--brand)] focus-within:ring-4 focus-within:ring-[var(--brand)]/15 sm:p-5 ${
                  resume && !errors.resume ? "hidden" : ""
                } ${
                  errors.resume
                    ? "border-red-600 bg-red-50/40"
                    : dragging
                      ? "border-[var(--brand)] bg-[var(--brand-subtle)]"
                      : "border-[var(--border)] hover:border-[var(--brand)] hover:bg-[var(--brand-subtle)]/50"
                }`}
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--brand-subtle)] text-[var(--brand)]">
                  <Upload size={20} aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-base font-semibold text-[var(--brand)] underline decoration-[var(--brand)]/40 underline-offset-4 group-hover:decoration-[var(--brand)]">
                    Choose your resume
                  </span>
                  <span className="mt-0.5 block text-sm text-[var(--muted)]">
                    PDF or Word file, up to {RESUME_MAX_LABEL}
                    <span className="hidden sm:inline">. You can also drag it here.</span>
                  </span>
                </span>
                <input
                  ref={fileInputRef}
                  data-field="resume"
                  type="file"
                  accept={RESUME_ACCEPT}
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                  aria-labelledby="careers-resume-label"
                  aria-invalid={!!errors.resume}
                  aria-describedby={describedBy("resume")}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
              <FieldError id="careers-resume-error" message={errors.resume} />
            </div>

            <div>
              <label htmlFor="careers-note" className="mb-2 flex items-baseline gap-2 text-base font-semibold">
                A short note about you
                <span className="text-sm font-normal text-[var(--muted)]">optional</span>
              </label>
              <textarea
                id="careers-note"
                rows={5}
                value={note}
                maxLength={NOTE_MAX_CHARS}
                onChange={(e) => setNote(e.target.value)}
                aria-describedby="careers-note-hint"
                className={`${inputBase} ${inputOk} resize-y`}
              />
              <p id="careers-note-hint" className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                Your experience, when you can start, and anything else we should know. No health information,
                please.
              </p>
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  data-field="consent"
                  checked={consent}
                  onChange={(e) => {
                    setConsent(e.target.checked);
                    clearError("consent");
                  }}
                  aria-invalid={!!errors.consent}
                  aria-describedby={describedBy("consent")}
                  className="mt-0.5 h-6 w-6 shrink-0 cursor-pointer rounded accent-[var(--brand)]"
                />
                <span className="text-base leading-relaxed">
                  I agree that {PHARMACY_INFO.name} may use these details to review my application, as set out
                  in the privacy note.
                </span>
              </label>
              <FieldError id="careers-consent-error" message={errors.consent} />
            </div>

            {status === "error" && serverError ? (
              <div
                id="careers-server-error"
                role="alert"
                className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-800"
              >
                <AlertCircle size={20} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span>{serverError}</span>
              </div>
            ) : null}

            <div>
              <button
                type="submit"
                disabled={sending}
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-[var(--brand)] px-7 py-3 text-base font-semibold text-white shadow-[0_6px_16px_-8px_rgba(61,95,224,0.7)] transition hover:bg-[var(--brand-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
              >
                {sending ? (
                  <>
                    <Loader2 size={18} aria-hidden="true" className="motion-safe:animate-spin" />
                    Sending your application...
                  </>
                ) : (
                  <>
                    Send my application
                    <ArrowRight size={18} aria-hidden="true" className="transition-transform motion-safe:group-hover:translate-x-0.5" />
                  </>
                )}
              </button>
              <p className="mt-3 text-sm text-[var(--muted)]" aria-live="polite">
                {sending ? "Uploading your resume. This can take a few seconds." : ""}
              </p>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

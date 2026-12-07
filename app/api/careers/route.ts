import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendApplicationConfirmationEmail, sendStaffFormAlert } from "@/lib/resend";
import { deleteResume, saveResume } from "@/lib/uploads";
import { isValidEmail, isValidPhone } from "@/lib/validation";
import { PHARMACY_INFO } from "@/data/pharmacy-info";
import {
  NOTE_MAX_CHARS,
  OPEN_ROLES,
  RESUME_KINDS,
  RESUME_MAX_BYTES,
  RESUME_MAX_LABEL,
  resumeBytesMatch,
  resumeKindFromName,
} from "@/data/careers";

// Light per-IP throttle (per server process) so the form cannot be used to flood info@.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recentByIp = new Map<string, number[]>();

function isThrottled(ip: string): boolean {
  const now = Date.now();
  const hits = (recentByIp.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    recentByIp.set(ip, hits);
    return true;
  }
  hits.push(now);
  recentByIp.set(ip, hits);
  if (recentByIp.size > 5000) recentByIp.clear();
  return false;
}

function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

function text(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: NextRequest) {
  if (!(request.headers.get("content-type") || "").includes("multipart/form-data")) {
    return fail("Invalid request.");
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail(`We could not read your application. Please try again, or call us at ${PHARMACY_INFO.phoneDisplay}.`);
  }

  // Honeypot: bots fill the hidden field. Pretend success so they do not retry.
  if (text(form, "botcheck")) {
    return NextResponse.json({ success: true });
  }

  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
  if (isThrottled(ip)) {
    return fail(`You have sent several applications in a short time. Please wait a few minutes, or call us at ${PHARMACY_INFO.phoneDisplay}.`, 429);
  }

  const fullName = text(form, "fullName").replace(/\s+/g, " ");
  const email = text(form, "email").toLowerCase();
  const phone = text(form, "phone");
  const role = text(form, "role");
  const note = text(form, "note");
  const consent = text(form, "consent") === "yes";
  const resume = form.get("resume");

  if (fullName.length < 2 || fullName.length > 120) return fail("Please enter your full name.");
  if (!isValidEmail(email)) return fail("Please enter a valid email address.");
  if (!isValidPhone(phone)) return fail("Please enter a valid 10-digit phone number.");
  if (!(OPEN_ROLES as readonly string[]).includes(role)) return fail("Please choose the role you are applying for.");
  if (note.length > NOTE_MAX_CHARS) return fail(`Please keep your note under ${NOTE_MAX_CHARS} characters.`);
  if (!consent) return fail("Please tick the box to agree to how we use your application.");

  if (!(resume instanceof File) || resume.size === 0) return fail("Please attach your resume.");
  if (resume.size > RESUME_MAX_BYTES) return fail(`Your resume is larger than ${RESUME_MAX_LABEL}. Please attach a smaller file.`);
  const kind = resumeKindFromName(resume.name);
  if (!kind) return fail("Please attach your resume as a PDF or Word file.");
  const bytes = Buffer.from(await resume.arrayBuffer());
  if (!resumeBytesMatch(kind, bytes)) {
    return fail("That file does not look like a PDF or Word document. Please save your resume as a PDF and try again.");
  }

  const { ext, mime } = RESUME_KINDS[kind];
  const originalName =
    resume.name.replace(/[^\w.\- ()]+/g, "_").replace(/^\.+/, "").slice(-120) || `resume${ext}`;
  const attachmentName = `Resume - ${fullName.replace(/[^\w\- ]+/g, "").trim() || "applicant"}${ext}`;

  // 1. Keep a private copy for the admin page. Email is the source of truth, so a storage
  //    or database problem is logged but does not block the application.
  let storedFile: string | null = null;
  try {
    storedFile = await saveResume(bytes, ext as ".pdf" | ".doc" | ".docx");
  } catch (err) {
    console.error("[Careers] Resume storage failed:", err);
  }

  let savedId: string | null = null;
  try {
    const row = await prisma.jobApplication.create({
      data: {
        fullName,
        email,
        phone,
        role,
        note: note || null,
        resumeFile: storedFile,
        resumeOriginalName: originalName,
        resumeMimeType: mime,
        resumeSize: resume.size,
      },
    });
    savedId = row.id;
  } catch (err) {
    console.error("[Careers] Saving application failed:", err);
    if (storedFile) await deleteResume(storedFile);
  }

  // 2. Alert info@ with the resume attached (every form emails the pharmacy inbox).
  const alert = await sendStaffFormAlert({
    title: `Job application: ${role} - ${fullName}`,
    replyTo: email,
    fields: [
      ["Role", role],
      ["Name", fullName],
      ["Email", email],
      ["Phone", phone],
      ["Note", note],
      ["Resume", `${originalName} (attached)`],
      ["Admin", savedId ? "Also saved under Applications in /admin" : "Not saved in /admin (storage problem) - keep this email"],
    ],
    attachments: [{ filename: attachmentName, content: bytes }],
  });

  if (!alert.success && !savedId) {
    return fail(`We could not send your application. Please try again, or call us at ${PHARMACY_INFO.phoneDisplay}.`, 502);
  }

  // 3. Confirmation to the applicant. A failure here does not undo the application.
  await sendApplicationConfirmationEmail({ to: email, firstName: fullName.split(" ")[0], role });

  return NextResponse.json({ success: true });
}

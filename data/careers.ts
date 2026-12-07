// Careers page settings, shared by the public form (app/careers) and the API route
// (app/api/careers). To open or close a role, edit OPEN_ROLES. With a single role the
// form shows it as fixed text; with two or more it shows a dropdown.

export const OPEN_ROLES = [
  "Pharmacy assistant",
  "Pharmacist",
  "Licensed Practical Nurse (LPN)",
  "Front store staff",
  "Delivery driver",
] as const;

export const RESUME_MAX_BYTES = 4 * 1024 * 1024; // 4 MB
export const RESUME_MAX_LABEL = "4 MB";
export const NOTE_MAX_CHARS = 2000;

/** File-picker filter. Extensions as well as MIME types: some phones report Word files with no type. */
export const RESUME_ACCEPT =
  ".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export type ResumeKind = "pdf" | "doc" | "docx";

export const RESUME_KINDS: Record<ResumeKind, { ext: string; mime: string }> = {
  pdf: { ext: ".pdf", mime: "application/pdf" },
  doc: { ext: ".doc", mime: "application/msword" },
  docx: {
    ext: ".docx",
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
};

/** Resume kind from the file name's extension, or null when it is not PDF or Word. */
export function resumeKindFromName(name: string): ResumeKind | null {
  const ext = name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  return ext === "pdf" || ext === "doc" || ext === "docx" ? ext : null;
}

/**
 * Confirms the file's first bytes match its extension, so a renamed executable or image
 * is refused. PDF starts with "%PDF-", .docx is a ZIP ("PK\x03\x04"), .doc is an OLE
 * compound file (D0 CF 11 E0 A1 B1 1A E1).
 */
export function resumeBytesMatch(kind: ResumeKind, bytes: Uint8Array): boolean {
  const starts = (sig: number[]) => sig.every((b, i) => bytes[i] === b);
  switch (kind) {
    case "pdf":
      return starts([0x25, 0x50, 0x44, 0x46, 0x2d]);
    case "docx":
      return starts([0x50, 0x4b, 0x03, 0x04]);
    case "doc":
      return starts([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]);
  }
}

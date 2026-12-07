import { promises as fs } from "fs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentStaffSession } from "@/lib/auth";
import { resolveResume } from "@/lib/uploads";

/** Staff-only resume download. Resumes are never served from a public URL. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCurrentStaffSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  const row = await prisma.jobApplication.findUnique({ where: { id } }).catch(() => null);
  const filePath = row?.resumeFile ? resolveResume(row.resumeFile) : null;
  if (!row || !filePath) {
    return NextResponse.json({ success: false, error: "Resume not found. Check the email sent to info@." }, { status: 404 });
  }

  let body: Buffer;
  try {
    body = await fs.readFile(filePath);
  } catch {
    return NextResponse.json({ success: false, error: "Resume file is missing. Check the email sent to info@." }, { status: 404 });
  }

  const asciiName = row.resumeOriginalName.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
  return new NextResponse(new Uint8Array(body), {
    headers: {
      "Content-Type": row.resumeMimeType,
      "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(row.resumeOriginalName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

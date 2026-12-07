import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentStaffSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentStaffSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const rows = await prisma.jobApplication.findMany({ orderBy: { createdAt: "desc" }, take: 500 });
    const applications = rows.map((row) => ({
      id: row.id,
      fullName: row.fullName,
      email: row.email,
      phone: row.phone,
      role: row.role,
      note: row.note,
      resumeOriginalName: row.resumeOriginalName,
      resumeSize: row.resumeSize,
      hasResume: Boolean(row.resumeFile),
      status: row.status === "REVIEWED" ? "REVIEWED" : "NEW",
      createdAt: row.createdAt.toISOString(),
    }));
    return NextResponse.json({ success: true, applications });
  } catch (error) {
    console.error("[Admin Applications] Lookup failed:", error);
    return NextResponse.json({ success: false, error: "Could not load applications." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentStaffSession } from "@/lib/auth";
import { deleteResume } from "@/lib/uploads";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCurrentStaffSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  let status: unknown;
  try {
    ({ status } = await request.json());
  } catch {
    return NextResponse.json({ success: false, error: "Invalid request." }, { status: 400 });
  }
  if (status !== "NEW" && status !== "REVIEWED") {
    return NextResponse.json({ success: false, error: "Invalid status." }, { status: 400 });
  }

  try {
    await prisma.jobApplication.update({ where: { id }, data: { status } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Application not found." }, { status: 404 });
  }
}

/** Deletes the application and its stored resume (e.g. when an applicant withdraws). */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCurrentStaffSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await params;
  try {
    const row = await prisma.jobApplication.delete({ where: { id } });
    if (row.resumeFile) await deleteResume(row.resumeFile);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "Application not found." }, { status: 404 });
  }
}

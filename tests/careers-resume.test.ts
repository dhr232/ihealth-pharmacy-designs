import { describe, expect, it } from "vitest";
import { OPEN_ROLES, resumeBytesMatch, resumeKindFromName } from "../data/careers";

const bytes = (...b: number[]) => new Uint8Array([...b, 0, 0, 0, 0]);
const PDF = bytes(0x25, 0x50, 0x44, 0x46, 0x2d, 0x31);
const DOCX = bytes(0x50, 0x4b, 0x03, 0x04);
const DOC = bytes(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1);
const PNG = bytes(0x89, 0x50, 0x4e, 0x47);

describe("careers resume checks", () => {
  it("accepts only PDF and Word extensions, case-insensitively", () => {
    expect(resumeKindFromName("Jane Doe Resume.PDF")).toBe("pdf");
    expect(resumeKindFromName("cv.docx")).toBe("docx");
    expect(resumeKindFromName("cv.doc")).toBe("doc");
    expect(resumeKindFromName("photo.png")).toBeNull();
    expect(resumeKindFromName("resume.pdf.exe")).toBeNull();
    expect(resumeKindFromName("resume")).toBeNull();
  });

  it("requires the file contents to match the extension", () => {
    expect(resumeBytesMatch("pdf", PDF)).toBe(true);
    expect(resumeBytesMatch("docx", DOCX)).toBe(true);
    expect(resumeBytesMatch("doc", DOC)).toBe(true);
    expect(resumeBytesMatch("pdf", PNG)).toBe(false);
    expect(resumeBytesMatch("docx", PDF)).toBe(false);
    expect(resumeBytesMatch("doc", new Uint8Array())).toBe(false);
  });

  it("has at least one open role", () => {
    expect(OPEN_ROLES.length).toBeGreaterThan(0);
  });
});

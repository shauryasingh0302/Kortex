import { auth } from "@clerk/nextjs/server";
import { randomUUID } from "crypto";
import { getSupabaseStorage } from "@/lib/supabase-storage";
import { NextResponse } from "next/server";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > MAX_FILE_SIZE) {
    return NextResponse.json({ error: "Choose a PDF under 10 MB." }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 5).toString() !== "%PDF-") {
    return NextResponse.json({ error: "The selected file is not a PDF." }, { status: 400 });
  }

  const fileKey = `uploads/${randomUUID()}.pdf`;
  try {
    const { error } = await getSupabaseStorage().storage
      .from("ChatPDF")
      .upload(fileKey, bytes, { contentType: "application/pdf" });
    if (error) throw error;
    return NextResponse.json({ file_key: fileKey, file_name: file.name });
  } catch (error) {
    console.error("PDF upload failed", error);
    return NextResponse.json({ error: "Could not upload the PDF to Supabase." }, { status: 500 });
  }
}

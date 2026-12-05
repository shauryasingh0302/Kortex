import { getSupabaseStorage } from "./supabase-storage";

export async function downloadPdf(fileKey: string): Promise<Buffer> {
  const { data, error } = await getSupabaseStorage().storage
    .from("ChatPDF")
    .download(fileKey);
  if (error || !data) throw error || new Error("PDF not found");
  return Buffer.from(await data.arrayBuffer());
}

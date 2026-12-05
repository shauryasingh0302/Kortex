import { auth } from "@clerk/nextjs/server";
import { Pinecone } from "@pinecone-database/pinecone";
import { db } from "@/lib/db";
import { chats } from "@/lib/db/schema";
import { convertToAscii } from "@/lib/utils";
import { getSupabaseStorage } from "@/lib/supabase-storage";
import { neon } from "@neondatabase/serverless";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

type Context = { params: Promise<{ chatId: string }> };

export async function DELETE(_req: Request, { params }: Context) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = Number((await params).chatId);
  if (!Number.isSafeInteger(id) || id < 1) {
    return NextResponse.json({ error: "Invalid chat ID" }, { status: 400 });
  }

  try {
    const [chat] = await db.select().from(chats).where(and(eq(chats.id, id), eq(chats.userId, userId)));
    if (!chat) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    const storage = getSupabaseStorage().storage.from("ChatPDF");
    const { data: pdf, error: downloadError } = await storage.download(chat.fileKey);
    if (downloadError && downloadError.statusCode !== "404") throw downloadError;
    const backup = pdf ? Buffer.from(await pdf.arrayBuffer()) : null;

    const { data: removedFiles, error: storageError } = await storage.remove([chat.fileKey]);
    if (storageError || !removedFiles?.length) {
      return NextResponse.json(
        { error: "Could not delete the PDF from Supabase. The chat was kept." },
        { status: 502 }
      );
    }

    try {
      const sql = neon(process.env.DATABASE_URL!);
      await sql.transaction([
        sql`delete from messages where chat_id = ${id}`,
        sql`delete from chats where id = ${id} and user_id = ${userId}`,
      ]);
    } catch (error) {
      if (backup) {
        const { error: restoreError } = await storage.upload(chat.fileKey, backup, { contentType: "application/pdf" });
        if (restoreError) console.error("Could not restore PDF after database failure", restoreError);
      }
      throw error;
    }

    try {
      await new Pinecone({ apiKey: process.env.PINECONE_API_KEY! })
        .index("shaurya")
        .deleteAll({ namespace: convertToAscii(chat.fileKey) });
    } catch (error) {
      console.error("Could not delete chat vectors", error);
    }

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Chat deletion failed", error);
    return NextResponse.json({ error: "Could not delete the chat" }, { status: 500 });
  }
}

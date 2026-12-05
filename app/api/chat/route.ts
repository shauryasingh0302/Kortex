import Groq from "groq-sdk";
import { getContext } from "@/lib/context";
import { db } from "@/lib/db";
import { chats, messages as _messages } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(req: Request) {
  try {
    const { messages, chatId } = (await req.json()) as {
      messages: ChatMessage[];
      chatId: number;
    };
    const _chats = await db.select().from(chats).where(eq(chats.id, chatId));
    if (_chats.length != 1) {
      return NextResponse.json({ error: "chat not found" }, { status: 404 });
    }
    const fileKey = _chats[0].fileKey;
    const lastMessage = messages[messages.length - 1];
    const lastMessageText = lastMessage.content ?? "";

    const context = await getContext(lastMessageText, fileKey);
    const prompt = {
      role: "system" as const,
      content: `You are a helpful assistant answering questions about an uploaded PDF. Use the PDF excerpt below as your source. When asked what the PDF is, describe the document and its main points. Respond naturally to greetings. For factual questions, answer from the excerpt and say when the needed information is absent. Do not invent details.\n\nPDF excerpt:\n${context}`,
    };

    await db.insert(_messages).values({
      chatId,
      content: lastMessageText,
      role: "user",
    });

    const response = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        prompt,
        ...messages
          .filter((message) => message.role === "user" || message.role === "assistant")
          .slice(-8)
          .map((message) => ({
            role: message.role,
            content: message.content ?? "",
          })),
      ],
      stream: true,
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        let completion = "";
        for await (const chunk of response) {
          const text = chunk.choices[0]?.delta?.content || "";
          if (text) {
            completion += text;
            controller.enqueue(encoder.encode(text));
          }
        }
        await db.insert(_messages).values({
          chatId,
          content: completion,
          role: "system",
        });
        controller.close();
      },
    });

    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "internal server error" }, { status: 500 });
  }
}

"use client";

import { Send, Loader2, Menu, FileText } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import MessageList from "./MessageList";
import { useState, useEffect } from "react";
import axios from "axios";
import { DrizzleChat } from "@/lib/db/schema";
import ChatSideBar from "./ChatSideBar";
import PDFViewer from "./PDFViewer";
import { Sheet, SheetContent, SheetTrigger } from "./ui/sheet";
import { Dialog, DialogContent, DialogTrigger } from "./ui/dialog";

type Message = {
    id: string;
    role: "user" | "assistant";
    content: string;
};

type StoredMessage = { id: number; role: "user" | "system"; content: string };

type Props = {
    chatId: number;
    chats: DrizzleChat[];
    isPro: boolean;
    currentPdfUrl: string;
};

const ChatComponent = ({ chatId, chats, isPro, currentPdfUrl }: Props) => {
    const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
    const [input, setInput] = useState("");
    const [messages, setMessages] = useState<Message[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isLoadingMessages, setIsLoadingMessages] = useState(true);

    useEffect(() => {
        const loadMessages = async () => {
            const { data } = await axios.post("/api/get-messages", { chatId });

            const loaded = data.map((m: StoredMessage) => ({
                id: m.id.toString(),
                role: m.role === "system" ? "assistant" : m.role,
                content: m.content,
            }));

            setMessages(loaded);
            setIsLoadingMessages(false);
        };

        loadMessages();
    }, [chatId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!input.trim()) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: "user",
            content: input,
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput("");
        setIsLoading(true);

        try {
            const response = await fetch("/api/chat", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    messages: [...messages, userMessage],
                    chatId,
                }),
            });

            if (!response.ok || !response.body) {
                throw new Error("The assistant could not respond. Please try again.");
            }

            const reader = response.body.getReader();

            const decoder = new TextDecoder();

            let aiText = "";

            const aiId = Date.now().toString() + "-ai";

            setMessages((prev) => [
                ...prev,
                {
                    id: aiId,
                    role: "assistant",
                    content: "",
                },
            ]);

            while (true) {
                const { done, value } = await reader.read();

                if (done) break;

                aiText += decoder.decode(value, { stream: true });

                setMessages((prev) =>
                    prev.map((m) =>
                        m.id === aiId
                            ? {
                                  ...m,
                                  content: aiText,
                              }
                            : m
                    )
                );
            }
        } catch (error) {
            setMessages((prev) => [
                ...prev.filter((m) => m.role !== "assistant" || m.content !== ""),
                {
                    id: `${Date.now()}-error`,
                    role: "assistant",
                    content: error instanceof Error ? error.message : "The assistant could not respond. Please try again.",
                },
            ]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        const container = document.getElementById("message-container");

        if (container) {
            container.scrollTo({
                top: container.scrollHeight,
                behavior: "smooth",
            });
        }
    }, [messages]);

    return (
        <div className="flex w-full h-full bg-white">
            {/* Desktop Sidebar */}
            <div className={`hidden lg:flex flex-shrink-0 transition-all duration-300 ${isDesktopSidebarOpen ? 'w-80' : 'w-0 overflow-hidden'}`}>
                <div className="w-80 h-full border-r border-slate-200">
                    <ChatSideBar chats={chats} chatId={chatId} isPro={isPro} />
                </div>
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 flex flex-col h-full bg-white relative min-w-0">
                {/* Header */}
                <div className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-200 bg-white/90 backdrop-blur-md px-4 py-3">
                    <div className="flex items-center gap-3">
                        {/* Mobile Menu */}
                        <Sheet>
                            <SheetTrigger asChild>
                                <Button variant="ghost" size="icon" className="lg:hidden">
                                    <Menu className="h-6 w-6" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="left" className="p-0 w-80">
                                <ChatSideBar chats={chats} chatId={chatId} isPro={isPro} />
                            </SheetContent>
                        </Sheet>

                        {/* Desktop Menu Toggle */}
                        <Button variant="ghost" size="icon" className="hidden lg:flex" onClick={() => setIsDesktopSidebarOpen(!isDesktopSidebarOpen)}>
                            <Menu className="h-6 w-6 text-gray-600" />
                        </Button>
                        
                        <div>
                            <h2 className="text-lg font-semibold text-gray-900">
                                AI Assistant
                            </h2>
                            <p className="mt-0.5 text-xs text-gray-500">
                                Ask anything about your PDF
                            </p>
                        </div>
                    </div>

                    <Dialog>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm" className="gap-2 transition-transform hover:scale-105 active:scale-95">
                                <FileText className="h-4 w-4" />
                                <span className="hidden sm:inline">View PDF</span>
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-5xl w-[95vw] h-[90vh] p-0">
                            <PDFViewer pdf_url={currentPdfUrl} />
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Messages */}

            <div
                id="message-container"
                className="flex-1 overflow-y-auto px-6 pt-8 pb-32"
            >
                {isLoadingMessages ? (
                    <div className="flex flex-col gap-6 py-2 w-full">
                        <div className="flex justify-end pl-12">
                            <div className="max-w-[80%] rounded-2xl bg-gray-200 animate-pulse h-12 w-48" />
                        </div>
                        <div className="flex justify-start pr-12">
                            <div className="max-w-[80%] rounded-2xl bg-gray-100 animate-pulse h-24 w-64 border border-gray-200" />
                        </div>
                        <div className="flex justify-end pl-12">
                            <div className="max-w-[80%] rounded-2xl bg-gray-200 animate-pulse h-12 w-32" />
                        </div>
                        <div className="flex justify-start pr-12">
                            <div className="max-w-[80%] rounded-2xl bg-gray-100 animate-pulse h-32 w-72 border border-gray-200" />
                        </div>
                    </div>
                ) : (
                    <MessageList messages={messages} />
                )}
            </div>

            {/* Input */}
            <div className="absolute bottom-0 left-0 w-full bg-transparent px-5 pb-1 pt-4 bg-gradient-to-t from-white via-white/90 to-transparent">
                <form
                    onSubmit={handleSubmit}
                    className="flex items-center gap-3 rounded-2xl border border-gray-400 bg-white p-2 transition w-full"
                >
                    <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder="Ask anything about your PDF..."
                        className="border-none bg-transparent shadow-none outline-none focus-visible:ring-0 focus:ring-0 focus:outline-none focus-visible:outline-none"
                    />

                    <Button
                        disabled={isLoading}
                        className="h-11 w-11 rounded-xl bg-gray-800 p-0 hover:bg-black text-white transition-transform hover:scale-105 active:scale-95"
                    >
                        {isLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin text-white" />
                        ) : (
                            <Send className="h-4 w-4 text-white" />
                        )}
                    </Button>
                </form>

                <p className="mt-1 mb-0 text-center text-[10px] text-gray-500">
                    AI may occasionally make mistakes. Verify important information.
                </p>
            </div>
            </div>
        </div>
    );
};

export default ChatComponent;

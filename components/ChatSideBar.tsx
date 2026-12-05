"use client";

import { DrizzleChat } from "@/lib/db/schema";
import Link from "next/link";
import { Button } from "./ui/button";
import { ArrowLeft, FileText, PlusCircle, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import SubscriptionButton from "./SubscriptionButton";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";

type Props = {
    chats: DrizzleChat[];
    chatId: number;
    isPro: boolean;
};

const ChatSideBar = ({ chats, chatId, isPro }: Props) => {
    const router = useRouter();
    const [deletingId, setDeletingId] = useState<number | null>(null);

    const deleteChat = async (id: number) => {
        if (!window.confirm("Delete this chat and its PDF? This cannot be undone.")) return;
        setDeletingId(id);
        try {
            const response = await fetch(`/api/chats/${id}`, { method: "DELETE" });
            if (!response.ok) {
                const result = await response.json().catch(() => null);
                throw new Error(result?.error || "Could not delete the chat");
            }
            toast.success("Chat deleted");
            if (id === chatId) router.push("/");
            else router.refresh();
        } catch (error) {
            toast.error(error instanceof Error ? error.message : "Could not delete the chat");
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <aside className="flex h-full w-full flex-col border-r border-gray-800 bg-gray-900 text-gray-200">
            <div className="border-b border-gray-800 p-5">
                <Link
                    href="/"
                    className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-gray-400 transition-colors hover:text-white"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Home
                </Link>
                <Link href="/?upload=true">
                    <Button className="w-full gap-2 rounded-xl bg-gray-800 text-white hover:bg-black">
                        <PlusCircle className="h-4 w-4" />
                        New Chat
                    </Button>
                </Link>
            </div>

            <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
                <div className="flex-1 min-h-0 overflow-y-auto px-4 py-5">
                    <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-gray-500">
                        Recent Chats
                    </p>

                    <div className="space-y-2">
                        {chats.map((chat) => (
                            <div key={chat.id} className="flex items-center gap-1">
                            <Link href={`/chat/${chat.id}`} className="min-w-0 flex-1">
                                <div
                                    className={cn(
                                        "flex items-center gap-3 rounded-xl border px-4 py-3 transition-all duration-200 ease-out",
                                        chat.id === chatId
                                            ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                                            : "border-transparent text-gray-400 hover:border-gray-700 hover:bg-gray-800 hover:text-white hover:shadow-md hover:scale-[1.01]",
                                    )}
                                >
                                    <FileText
                                        className={cn(
                                            "h-4 w-4 shrink-0",
                                            chat.id === chatId
                                                ? "text-white"
                                                : "text-gray-500 hover:text-gray-300",
                                        )}
                                    />

                                    <p className="truncate text-sm font-medium">
                                        {chat.pdfName}
                                    </p>
                                </div>
                            </Link>
                            <button
                                type="button"
                                aria-label={`Delete ${chat.pdfName}`}
                                title={`Delete ${chat.pdfName}`}
                                disabled={deletingId !== null}
                                onClick={() => deleteChat(chat.id)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-red-900/30 hover:text-red-300 disabled:opacity-50"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="border-t border-gray-800 p-5">
                    <SubscriptionButton isPro={isPro} />
                </div>
            </div>
        </aside>
    );
};

export default ChatSideBar;

// "use client";
// import { DrizzleChat } from "@/lib/db/schema";
// import Link from "next/link";
// import React from "react";
// import { Button } from "./ui/button";
// import { MessageCircle, PlusCircle } from "lucide-react";
// import { cn } from "@/lib/utils";
// import SubscriptionButton from "./SubscriptionButton";

// type Props = {
//   chats: DrizzleChat[];
//   chatId: number;
//   isPro: boolean;
// };

// const ChatSideBar = ({ chats, chatId, isPro }: Props) => {
//   return (
//     <div className="relative w-full h-screen p-4 text-gray-200 bg-gray-900">
//       <Link href="/">
//         <Button className="w-full border-dashed border-white border">
//           <PlusCircle className="mr-2 w-4 h-4" />
//           New Chat
//         </Button>
//       </Link>

//       <div className="flex flex-col gap-2 mt-4 pb-24 overflow-y-auto max-h-[80vh]">
//         {chats.map((chat) => (
//           <Link key={chat.id} href={`/chat/${chat.id}`}>
//             <div
//               className={cn("rounded-lg p-3 text-slate-300 flex items-center", {
//                 "bg-blue-600 text-white": chat.id === chatId,
//                 "hover:text-white": chat.id !== chatId,
//               })}
//             >
//               <MessageCircle className="mr-2" />
//               <p className="w-full overflow-hidden text-sm truncate whitespace-nowrap text-ellipsis">
//                 {chat.pdfName}
//               </p>
//             </div>
//           </Link>
//         ))}
//       </div>

//       <div className="absolute bottom-4 left-4 right-4">
//         <SubscriptionButton isPro={isPro} />
//       </div>
//     </div>
//   );
// };

// export default ChatSideBar;

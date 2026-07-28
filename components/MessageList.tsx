import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { motion } from "framer-motion";
import { FileText } from "lucide-react";

type Message = {
    id: string;
    role: "user" | "assistant";
    content: string;
};

type Props = {
    messages: Message[];
};

const MessageList = ({ messages }: Props) => {
    if (!messages) return <></>;

    if (messages.length === 0) {
        return (
            <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className="flex flex-col items-center justify-center h-full text-center space-y-6 px-4"
            >
                <div className="h-20 w-20 bg-gray-100 rounded-full flex items-center justify-center border border-gray-200">
                    <FileText className="h-10 w-10 text-gray-400" />
                </div>
                <div className="space-y-2">
                    <h3 className="text-xl font-semibold text-gray-700">Ready to chat</h3>
                    <p className="text-sm text-gray-500 max-w-sm mx-auto">
                        Ask any question about your document. The AI will analyze the contents and provide answers instantly.
                    </p>
                </div>
            </motion.div>
        );
    }

    return (
        <div className="flex flex-col gap-6 py-2">
            {messages.map((message) => (
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3 }}
                    key={message.id}
                    className={cn("flex", {
                        "justify-end pl-12": message.role === "user",
                        "justify-start pr-12": message.role === "assistant",
                    })}
                >
                    <div
                        className={cn(
                            "max-w-[80%] rounded-2xl px-5 py-3 text-sm leading-6 transition-all duration-200",
                            {
                                "bg-gray-800 text-white shadow-lg":
                                    message.role === "user",

                                "border border-gray-200 bg-white text-gray-800 shadow-sm prose prose-sm max-w-none prose-pre:bg-gray-900 prose-pre:text-gray-100":
                                    message.role === "assistant",
                            },
                        )}
                    >
                        {message.role === "assistant" ? (
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                {message.content}
                            </ReactMarkdown>
                        ) : (
                            <p className="whitespace-pre-wrap break-words m-0">
                                {message.content}
                            </p>
                        )}
                    </div>
                </motion.div>
            ))}
        </div>
    );
};

export default MessageList;

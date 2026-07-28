import ChatComponent from "@/components/ChatComponent"
import { db } from "@/lib/db"
import { chats } from "@/lib/db/schema"
import { checkSubscription } from "@/lib/subscription"
import { auth } from "@clerk/nextjs/server"
import { eq } from "drizzle-orm"
import { redirect } from "next/navigation"

type Props = {
    params: Promise<{
        chatId: string
    }>
}

export async function generateMetadata({ params }: Props) {
    const { chatId } = await params;
    const { userId } = await auth();

    if (!userId) {
        return { title: "ChatPDF" };
    }

    const _chats = await db.select().from(chats).where(eq(chats.userId, userId));
    const currentChat = _chats.find(chat => chat.id === parseInt(chatId));

    if (currentChat) {
        return {
            title: currentChat.pdfName,
        };
    }

    return { title: "ChatPDF" };
}

const ChatPage = async ({ params }: Props) => {

    const { chatId } = await params
    const { userId } = await auth()

    if(!userId){
        return redirect('/sign-in')
    }

    let _chats
    try {
        _chats = await db.select().from(chats).where(eq(chats.userId, userId))
    } catch (e: any) {
        console.error('DrizzleQueryError cause:', e.cause)
        throw e
    }

    if(!_chats){
        return redirect('/')
    }

    if(!_chats.find(chat => chat.id === parseInt(chatId))){
        return redirect('/')
    }

    const currentChat = _chats.find(chat=>chat.id === parseInt(chatId))
    const isPro = await checkSubscription()
    
    return (
        <div className="flex h-[100dvh] min-h-0 overflow-hidden bg-white">
            <ChatComponent 
                chatId={parseInt(chatId)} 
                chats={_chats} 
                isPro={isPro} 
                currentPdfUrl={currentChat?.pdfUrl || ''} 
            />
        </div>
    )
}

export default ChatPage
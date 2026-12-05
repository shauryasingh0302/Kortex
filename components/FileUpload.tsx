'use client'
import { Inbox, Loader2 } from "lucide-react"
import { useDropzone } from "react-dropzone"
import toast from "react-hot-toast"
import { useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"

const FileUpload = () => {

    const router = useRouter()
    const searchParams = useSearchParams()
    const uploadQuery = searchParams.get('upload') === 'true'
    const hasOpenedPicker = useRef(false)
    const [uploading, setUploading] = useState(false)

    const {getRootProps, getInputProps, open} = useDropzone({
        accept:{'application/pdf': [".pdf"]},
        maxFiles: 1,
        onDropRejected: () => toast.error("Choose one PDF under 10 MB"),
        onDrop: async (acceptedFiles)=>{
            const file = acceptedFiles[0]
            if (!file) return
            if(file.size > 10*1024*1024){
                toast.error("File too large")
                return
            }

            try {
                setUploading(true)
                const form = new FormData()
                form.append("file", file)
                const uploadResponse = await fetch("/api/upload", { method: "POST", body: form })
                const uploadData = await uploadResponse.json()
                if (!uploadResponse.ok) throw new Error(uploadData.error || "Could not upload the PDF")

                const chatResponse = await fetch("/api/create-chat", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(uploadData),
                })
                const chatData = await chatResponse.json()
                if (!chatResponse.ok) throw new Error(chatData.error || "Could not create the chat")

                toast.success("Chat has been created")
                router.push(`/chat/${chatData.chat_id}`)
            } catch (error) {
                toast.error(error instanceof Error ? error.message : "Upload failed")
                console.error(error)
            } finally {
                setUploading(false)
            }

        }
    })

    useEffect(() => {
        if (uploadQuery && !hasOpenedPicker.current) {
            hasOpenedPicker.current = true
            open()
        }
    }, [uploadQuery, open])

    return (
        <div className="w-full max-w-xl">
            <div
                {...getRootProps({
                    className:
                        "border-2 border-dashed border-gray-400 hover:border-black rounded-2xl bg-white px-10 py-10 cursor-pointer transition-all duration-200 flex items-center justify-center",
                })}
            >
                {/* Hidden native file input to keep the same upload flow and allow programmatic opening */}
                <input {...getInputProps()} className="hidden" />

                {uploading ? (
                    <div className="flex flex-col items-center">
                        <Loader2 className="h-10 w-10 animate-spin" />
                        <p className="mt-2 text-sm text-gray-500">
                            Spilling Tea to GPT...
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center">
                        <Inbox className="w-10 h-10" />
                        <p className="mt-2 text-sm text-gray-500">
                            Drop PDF here
                        </p>
                    </div>
                )}
            </div>
        </div>
    );

}

export default FileUpload

import { X } from "lucide-react"
import { useToast } from "../store/useToast"

/** Floating toast notification stack rendered at bottom-right. */
export default function ToastHost() {
    const toasts = useToast((s) => s.toasts)
    const dismiss = useToast((s) => s.dismiss)

    if (toasts.length === 0) return null

    const styleByKind = {
        error: "border-danger/60 text-danger",
        success: "border-online/60 text-online",
        info: "border-brand/60 text-fg",
    } as const

    return (
        <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm">
            {toasts.map((t) => (
                <div
                    key={t.id}
                    className={`flex items-center gap-3 bg-raised border ${styleByKind[t.kind]} rounded-lg px-3.5 py-2.5 shadow-xl text-sm`}
                >
                    <p className="flex-1 text-fg text-xs leading-snug">{t.message}</p>
                    <button
                        type="button"
                        onClick={() => dismiss(t.id)}
                        className="text-fg-muted hover:text-fg shrink-0 cursor-pointer"
                    >
                        <X size={14} />
                    </button>
                </div>
            ))}
        </div>
    )
}

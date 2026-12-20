import { useStore } from "../../store/useStore";
import { useUnread } from "../../store/useUnread";
import { resolveAssetUrl } from "../../lib/api";

interface ServerItemProps {
    id: string
    icon?: string
    name: string
}

const ServerItem = ({ id, icon, name }: ServerItemProps) => {
    const { setSelectedServer, selectedServer } = useStore()
    const unreadCount = useUnread((s) =>
        Object.values(s.channels).reduce((sum, entry) => (entry.serverId === id ? sum + entry.count : sum), 0)
    )
    const active = selectedServer?.id === id
    const iconUrl = resolveAssetUrl(icon)

    return (
        <div
            onClick={() => setSelectedServer({ id, name, icon })}
            title={name}
            className={`relative group flex items-center justify-center rounded-xl cursor-pointer transition-all hover:rounded-2xl w-11 h-11 shrink-0 ${iconUrl ? "p-0" : "p-1.5"
                } ${active ? "bg-brand text-white" : "bg-hover text-fg hover:bg-brand hover:text-white"}`}
        >
            <div className={`absolute -left-2 w-1 rounded-r-full bg-fg transition-all z-10 ${
                active ? "h-8" : unreadCount > 0 ? "h-3 opacity-100" : "h-4 opacity-0 group-hover:opacity-100"
            }`} />

            {iconUrl
                ? <img src={iconUrl} alt={name} className="w-full h-full object-cover rounded-xl group-hover:rounded-2xl transition-all" />
                : <div className="w-8 h-8 rounded-lg flex justify-center items-center overflow-hidden">
                    <p className="text-xs font-bold">{name.slice(0, 2).toUpperCase()}</p>
                </div>
            }

            {unreadCount > 0 && !active && (
                <span className="absolute -bottom-1 -right-1 bg-danger text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center border border-base">
                    {unreadCount > 99 ? "99+" : unreadCount}
                </span>
            )}
        </div>
    )
}

export default ServerItem

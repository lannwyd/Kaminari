import { useStore } from "../../store/useStore";

interface ServerItemProps {
    id: string
    icon?: string
    name: string
}

const ServerItem = ({ id, icon, name }: ServerItemProps) => {
    const { setSelectedServer, selectedServer } = useStore()
    const active = selectedServer?.id === id

    return (
        <div
            onClick={() => setSelectedServer({ id, name, icon })}
            className={`relative group flex items-center justify-center rounded-xl cursor-pointer transition-all hover:rounded-2xl w-11 h-11 ${icon ? "p-0" : "p-1.5"
                } ${active ? "bg-brand text-white" : "bg-hover text-fg hover:bg-brand hover:text-white"}`}
        >
            <div className={`absolute -left-2 w-1 rounded-r-full bg-fg transition-all z-10 ${active ? "h-8" : "h-4 opacity-0 group-hover:opacity-100"}`} />

            {icon
                ? <img src={icon} alt={name} className="w-full h-full object-cover rounded-xl group-hover:rounded-2xl transition-all" />
                : <div className="w-8 h-8 rounded-lg flex justify-center items-center overflow-hidden">
                    <p className="text-xs font-bold">{name.slice(0, 2).toUpperCase()}</p>
                </div>
            }
        </div>
    )
}

export default ServerItem
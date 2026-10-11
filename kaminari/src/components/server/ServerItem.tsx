import { useStore } from "../../store/useStore";

interface ServerItemProps {
    id: string
    icon?: string
    name: string
    active?: boolean
}

const ServerItem = ({ id, icon, name, active }: ServerItemProps) => {
    const { setSelectedServer } = useStore()

    return (
        <div
            onClick={() => setSelectedServer({ id, name })}
            className={`relative group flex items-center justify-center p-1.5 rounded-xl cursor-pointer transition-all hover:rounded-2xl ${active ? "bg-indigo-600" : "bg-gray-700 hover:bg-indigo-600"}`}
        >
            <div className={`absolute -left-2 w-1 rounded-r-full bg-white transition-all ${active ? "h-8" : "h-4 opacity-0 group-hover:opacity-100"}`} />
            {icon
                ? <img src={icon} alt={name} className="w-8 h-8 rounded-lg" />
                : <p className="text-white text-xs font-bold">{name.slice(0, 2).toUpperCase()}</p>
            }
        </div>
    )
}

export default ServerItem
const ServerList = () => {
    return (
        <div className="w-16 flex flex-col items-center py-2">
            <div className="flex items-center justify-center bg-gray-700 p-1.5 rounded-xl">
                <img src="/logo/kaminarilogocropped.png" alt="logo" className="w-8 h-8" />
            </div>
            <div className="p-px w-[60%] bg-gray-700 my-2"></div>
            <div className="relative flex-1 overflow-hidden">
                <div className="flex flex-col gap-2 overflow-y-scroll no-scrollbar h-full">
                    {Array.from({ length: 20 }).map((_, index) => (
                        <div key={index} className="flex items-center justify-center bg-gray-700 p-1.5 rounded-xl">
                            <img src="/logo/kaminarilogocropped.png" alt="logo" className="w-8 h-8" />
                        </div>
                    ))}
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-12 bg-linear-to-t from-gray-900 to-transparent pointer-events-none" />
            </div>
        </div>
    )
}

export default ServerList
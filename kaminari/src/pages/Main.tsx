export default function Main() {
    return (
        <div className="flex flex-row  min-h-screen bg-gray-900 py-3 pr-3">
            <div className="w-16 flex flex-col items-center ">
                <div className="flex items-center justify-center bg-gray-700 p-1.5 rounded-xl">
                    <img src="/logo/kaminarilogocropped.png" alt="logo" className="w-8 h-8" />
                </div>
                <div className="h-px w-[50%] bg-gray-100 my-2"></div>
                <div className="flex flex-col gap-2 overflow-y-auto">
                    {Array.from({ length: 20 }).map((_, index) => (
                        <div key={index} className="flex items-center justify-center bg-gray-700 p-1.5 rounded-xl">
                            <img src="/logo/kaminarilogocropped.png" alt="logo" className="w-8 h-8" />
                        </div>
                    ))}
                </div>
            </div>
            <div className="flex flex-1 rounded-lg border border-gray-800">
                <div className="w-40  ">

                </div>
                <div className="flex-1 bg-gray-800">

                </div>
            </div>

        </div>
    );
}
import { useState } from "react";
import ChatArea from "../components/chat/ChatArea";
import ServerList from "../components/server/ServerList";
import ChannelList from '../components/channel/ChannelList';
import DmsList from '../components/User/DmsList';
import FriendsList from "../components/User/FriendsList";
import { FriendRequest } from "../components/User/FriendRequest";
import VoiceChat from "../components/channel/VoiceChannel";
import VoiceBar from "../components/channel/VoiceBar";
import MiniProfile from '../components/User/Profile';
import SettingsModal from "../components/User/SettingsModal";
import { useStore } from "../store/useStore";
import { useConnection } from "../store/useConnection";
import { useSocketConnection } from "../hooks/useSocketConnection";

export default function Main() {
    useSocketConnection()

    const { view, selectedServer } = useStore()
    const { connected, reconnecting, error } = useConnection()
    const [switchOpen, setSwitchOpen] = useState(false)

    return (
        <div className="flex flex-col h-screen bg-base text-fg-2">
            {switchOpen && <SettingsModal initialTab="connection" onClose={() => setSwitchOpen(false)} />}

            {!connected && (reconnecting || error) && (
                <div className="mx-3 mt-2 px-3 py-1.5 rounded-lg bg-raised border border-line flex items-center justify-between text-xs shrink-0">
                    <span className="text-fg-2">
                        {error ? `Host connection issue (${error})` : "Connecting to host..."}
                    </span>
                    <button
                        type="button"
                        onClick={() => setSwitchOpen(true)}
                        className="text-brand-text hover:underline cursor-pointer font-medium"
                    >
                        Switch Host
                    </button>
                </div>
            )}

            <div className="flex flex-row flex-1 min-h-0 py-3 pr-3">
                <ServerList />
                <div className="flex flex-1 rounded-lg border border-line overflow-hidden">

                    <div className="w-48 flex flex-col overflow-hidden">
                        {selectedServer ? <ChannelList /> : <DmsList />}
                        <VoiceBar />
                        <MiniProfile />
                    </div>

                    <div className="flex-1 bg-surface flex flex-col overflow-hidden">
                        {view === "friends" && <FriendsList />}
                        {view === "request" && <FriendRequest />}
                        {view === "dm" && <ChatArea isDM />}
                        {view === "channel" && <ChatArea />}
                        {view === "voice" && <VoiceChat />}
                    </div>

                </div>
            </div>
        </div>
    );
}

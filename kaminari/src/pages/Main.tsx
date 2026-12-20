import { useEffect } from "react";
import ChatArea from "../components/chat/ChatArea";
import ServerList from "../components/server/ServerList";
import ChannelList from "../components/channel/ChannelList";
import DmsList from "../components/User/DmsList";
import FriendsList from "../components/User/FriendsList";
import { FriendRequest } from "../components/User/FriendRequest";
import VoiceChat from "../components/channel/VoiceChannel";
import VoiceBar from "../components/channel/VoiceBar";
import MiniProfile from "../components/User/Profile";
import HostWaitScreen from "../components/HostWaitScreen";
import { useStore } from "../store/useStore";
import { useVoice } from "../store/useVoice";
import { useSocketConnection } from "../hooks/useSocketConnection";

export default function Main() {
    useSocketConnection();

    const { view, selectedServer, inVoiceChannel } = useStore();
    const voiceChannelId = inVoiceChannel?.id ?? null;

    useEffect(() => {
        if (voiceChannelId) {
            void useVoice.getState().join(voiceChannelId);
        } else {
            useVoice.getState().leave();
        }
    }, [voiceChannelId]);

    useEffect(() => {
        return () => useVoice.getState().leave();
    }, []);

    return (
        <div className="flex h-screen bg-base text-fg-2 overflow-hidden">
            <HostWaitScreen />

            <ServerList />

            <div className="w-60 bg-base/70 border-r border-line flex flex-col overflow-hidden shrink-0">
                {selectedServer ? <ChannelList /> : <DmsList />}
                <VoiceBar />
                <MiniProfile />
            </div>

            <div className="flex-1 bg-surface flex flex-col min-w-0 overflow-hidden">
                {view === "friends" && <FriendsList />}
                {view === "request" && <FriendRequest />}
                {view === "dm" && <ChatArea isDM />}
                {view === "channel" && <ChatArea />}
                {view === "voice" && <VoiceChat />}
            </div>
        </div>
    );
}

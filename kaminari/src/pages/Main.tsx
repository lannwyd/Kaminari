import ChatArea from "../components/chat/ChatArea";
import ServerList from "../components/server/ServerList";
import ChannelList from '../components/channel/ChannelList';
import DmsList from '../components/User/DmsList';
import FriendsList from "../components/User/FriendsList";
import { FriendRequest } from "../components/User/FriendRequest";
import VoiceChat from "../components/channel/VoiceChannel";
import VoiceBar from "../components/channel/VoiceBar";
import MiniProfile from '../components/User/Profile';
import { useStore } from "../store/useStore";
import { useSocketConnection } from "../hooks/useSocketConnection";

export default function Main() {
    useSocketConnection()

    const { view, selectedServer } = useStore()

    return (
        <div className="flex flex-row h-screen bg-gray-900 py-3 pr-3 text-gray-300">
            <ServerList />
            <div className="flex flex-1 rounded-lg border border-gray-800 overflow-hidden">

                <div className="w-48 flex flex-col overflow-hidden">
                    {selectedServer ? <ChannelList /> : <DmsList />}
                    <VoiceBar />
                    <MiniProfile />
                </div>

                <div className="flex-1 bg-gray-800 flex flex-col overflow-hidden">
                    {view === "friends" && <FriendsList />}
                    {view === "request" && <FriendRequest />}
                    {view === "dm" && <ChatArea isDM />}
                    {view === "channel" && <ChatArea />}
                    {view === "voice" && <VoiceChat />}
                </div>

            </div>
        </div>
    );
}
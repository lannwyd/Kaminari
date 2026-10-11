import ServerList from "../components/server/ServerList";
import ChannelList from '../components/channel/ChannelList';
import MiniProfile from '../components/User/Profile';
import ChatArea from "../components/chat/ChatArea";
import FriendsList  from "../components/User/FriendsList";
import VoicePanel from "../components/voice/VoicePanel";
import { useStore } from "../store/useStore";
import DmsList from "../components/User/DmsList";

export default function Main() {
    const { view, selectedServer, inVoiceChannel } = useStore()

    return (
        <div className="flex flex-row h-screen bg-gray-900 py-3 pr-3 text-gray-300">
            <ServerList />
            <div className="flex flex-1 rounded-lg border border-gray-800 overflow-hidden">

                <div className="w-48 flex flex-col overflow-hidden">
                    {selectedServer
                        ? <ChannelList />
                        : <DmsList />
                    }
                    {inVoiceChannel && <VoicePanel />}
                    <MiniProfile />
                </div>

                <div className="flex-1 bg-gray-800 flex flex-col overflow-hidden">
                    {view === "friends" && <FriendsList />}
                    {view === "dm" && <ChatArea isDM />}
                    {view === "channel" && <ChatArea />}
                    {view === "voice" && <ChatArea />}
                </div>

            </div>
        </div>
    );
}
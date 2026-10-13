import ChatArea from "../components/chat/ChatArea";
import ServerList from "../components/server/ServerList";
import ChannelList from '../components/channel/ChannelList';
import { FriendsList } from "../components/User/FriendsSection";
import MiniProfile from '../components/User/Profile';
import { FriendRequest } from "../components/User/FriendRequest";
import VoiceChat from "../components/channel/VoiceChannel";
import Dms from "../components/User/DmsList";
export default function Main() {
    return (
        <div className="flex flex-row h-screen bg-gray-900 py-3 pr-3 text-gray-300">
            <ServerList />
            <div className="flex flex-1 rounded-lg border border-gray-800 overflow-hidden">
                <div className="w-48 p-2 flex flex-col overflow-hidden">
                    <Dms/>
                    <MiniProfile/>
                </div>
                <div className="flex-1 bg-gray-800 flex flex-col overflow-hidden">
                    <VoiceChat />
                </div>
            </div>
        </div>
    );
}
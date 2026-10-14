import ServerList from "../components/server/ServerList";
import ChannelList from '../components/channel/ChannelList';
import  FriendsList  from "../components/User/FriendList";
import MiniProfile from '../components/User/Profile';
import { FriendRequest } from "../components/User/FriendRequest";
import VoiceChat from "../components/channel/VoiceChannel";
import Dms from "../components/User/DmsList";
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
                    <FriendRequest />
                </div>

            </div>
        </div>
    );
}
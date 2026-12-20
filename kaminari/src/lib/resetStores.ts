import { useStore } from "../store/useStore"
import { useFriends } from "../store/useFriends"
import { useDms } from "../store/useDms"
import { usePresence } from "../store/usePresence"
import { useVoice } from "../store/useVoice"
import { useVoicePresence } from "../store/useVoicePresence"
import { useConnection } from "../store/useConnection"
import { useUnread } from "../store/useUnread"
import { clearChatCache } from "./chatCache"

export const resetAllStores = () => {
    useStore.getState().reset()
    useFriends.getState().reset()
    useDms.getState().reset()
    usePresence.getState().clear()
    useVoice.getState().leave()
    useVoicePresence.getState().reset()
    useConnection.getState().reset()
    useUnread.getState().reset()
    clearChatCache()
}

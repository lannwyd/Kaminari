import { useStore } from "../store/useStore"
import { useFriends } from "../store/useFriends"
import { useDms } from "../store/useDms"
import { usePresence } from "../store/usePresence"
import { useVoice } from "../store/useVoice"
import { useVoicePresence } from "../store/useVoicePresence"

export const resetAllStores = () => {
    useStore.getState().reset()
    useFriends.getState().reset()
    useDms.getState().reset()
    usePresence.getState().clear()
    useVoice.getState().leave()
    useVoicePresence.getState().reset()
}
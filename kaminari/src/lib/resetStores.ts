import { useStore } from "../store/useStore"
import { useFriends } from "../store/useFriends"
import { useDms } from "../store/useDms"
import { usePresence } from "../store/usePresence"
import { useVoice } from "../store/useVoice"

export const resetAllStores = () => {
    useStore.getState().reset()
    useFriends.getState().reset()
    useDms.getState().reset()
    usePresence.getState().clear()
    useVoice.getState().leave()
}
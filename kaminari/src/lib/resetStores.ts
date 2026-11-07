import { useStore } from "../store/useStore"
import { useFriends } from "../store/useFriends"
import { useDms } from "../store/useDms"
import { usePresence } from "../store/usePresence"

export const resetAllStores = () => {
    useStore.getState().reset()
    useFriends.getState().reset()
    useDms.getState().reset()
    usePresence.getState().clear()
}
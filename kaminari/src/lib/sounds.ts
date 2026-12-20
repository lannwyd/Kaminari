let ctx: AudioContext | null = null

const getCtx = (): AudioContext | null => {
    if (typeof window === "undefined") return null
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    if (!ctx) ctx = new Ctor()
    if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {})
    }
    return ctx
}

const playTone = (freq: number, durationMs: number, delayMs = 0, gainVal = 0.04) => {
    try {
        const audio = getCtx()
        if (!audio) return
        const start = audio.currentTime + delayMs / 1000
        const osc = audio.createOscillator()
        const gain = audio.createGain()
        osc.type = "sine"
        osc.frequency.setValueAtTime(freq, start)

        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(gainVal, start + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000)

        osc.connect(gain)
        gain.connect(audio.destination)
        osc.start(start)
        osc.stop(start + durationMs / 1000 + 0.02)
    } catch {
        // Ignore audio playback errors in headless or blocked environments
    }
}

export const playJoinSound = () => {
    playTone(523.25, 90, 0)
    playTone(659.25, 130, 75)
}

export const playLeaveSound = () => {
    playTone(523.25, 90, 0)
    playTone(392.0, 140, 75)
}

export const playMuteSound = () => {
    playTone(340, 80, 0, 0.03)
}

export const playUnmuteSound = () => {
    playTone(480, 80, 0, 0.03)
}

export const playNotifySound = () => {
    playTone(740, 110, 0, 0.03)
}

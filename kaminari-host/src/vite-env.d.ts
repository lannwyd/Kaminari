/// <reference types="vite/client" />

interface ImportMetaEnv {
    readonly VITE_LOCKED_HOST_BUNDLE?: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}

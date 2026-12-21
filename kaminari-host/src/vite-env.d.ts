/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface ImportMetaEnv {
    readonly VITE_LOCKED_HOST_BUNDLE?: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}

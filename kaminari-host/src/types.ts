export interface HostConfig {
    databaseUrl: string
    directUrl?: string | null
    jwtSecret: string
    port: number
    voiceMode: "local" | "cloud"
    livekitUrl?: string | null
    livekitApiKey?: string | null
    livekitApiSecret?: string | null
    cloudinaryCloudName?: string | null
    cloudinaryApiKey?: string | null
    cloudinaryApiSecret?: string | null
    serverDir?: string | null
    lockedBundleDigest?: string | null
}

export interface EnvStatus {
    nodeAvailable: boolean
    serverDir: string | null
    serverBuilt: boolean
    cloudflaredPath: string | null
    livekitPath: string | null
}

export interface UpnpMapping {
    mapped: boolean
    cgnatWarning: boolean
    externalIp: string | null
    message: string
}

export interface HostStatus {
    running: boolean
    starting: boolean
    expressUp: boolean
    livekitUp: boolean
    tunnelUrl: string | null
    localUrl: string | null
    upnp: UpnpMapping | null
    logs: string[]
}

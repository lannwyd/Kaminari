import { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
    Play,
    Square,
    Copy,
    Check,
    Download,
    KeyRound,
    Database,
    Settings,
    Sun,
    Moon,
    AlertTriangle,
    RefreshCw,
    Lock,
    Unlock,
    ShieldCheck,
} from "lucide-react";
import type { EnvStatus, HostConfig, HostStatus } from "./types";
import {
    decryptHostBundle,
    digestBundle,
    encryptHostBundle,
    generateHexSecret,
    getLockedBundle,
    mergeLockedConfig,
} from "./crypto";

const EMPTY_CONFIG: HostConfig = {
    databaseUrl: "",
    directUrl: "",
    jwtSecret: "",
    port: 3000,
    voiceMode: "local",
    livekitUrl: "",
    livekitApiKey: "",
    livekitApiSecret: "",
    cloudinaryCloudName: "",
    cloudinaryApiKey: "",
    cloudinaryApiSecret: "",
    serverDir: "",
    lockedBundleDigest: null,
};

type Tab = "dashboard" | "host" | "setup" | "import";

export default function App() {
    const lockedBundle = getLockedBundle();
    const isLockedMode = lockedBundle !== null;

    const [tab, setTab] = useState<Tab>("dashboard");
    const [config, setConfig] = useState<HostConfig>(EMPTY_CONFIG);
    const [localPrefs, setLocalPrefs] = useState<Partial<HostConfig> | null>(null);
    const [hasSavedConfig, setHasSavedConfig] = useState(false);
    const [needsUnlock, setNeedsUnlock] = useState(isLockedMode);
    const [bundleChangedPrompt, setBundleChangedPrompt] = useState(false);
    const [env, setEnv] = useState<EnvStatus | null>(null);
    const [status, setStatus] = useState<HostStatus>({
        running: false,
        starting: false,
        expressUp: false,
        livekitUp: false,
        tunnelUrl: null,
        localUrl: null,
        upnp: null,
        logs: [],
    });

    const [busy, setBusy] = useState(false);
    const [installingTool, setInstallingTool] = useState<string | null>(null);
    const [migrating, setMigrating] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const [copied, setCopied] = useState(false);

    // Locked-mode unlock & unbundled import/export state
    const [unlockPass, setUnlockPass] = useState("");
    const [importBundle, setImportBundle] = useState("");
    const [importPass, setImportPass] = useState("");
    const [exportPass, setExportPass] = useState("");
    const [exportedBundle, setExportedBundle] = useState("");

    const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== "light");
    const logsEndRef = useRef<HTMLDivElement>(null);

    const refreshEnv = async (dirOverride?: string | null) => {
        try {
            const res = await invoke<EnvStatus>("check_environment", {
                serverDir: dirOverride?.trim() || null,
            });
            setEnv(res);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        (async () => {
            try {
                const saved = await invoke<HostConfig | null>("load_saved_config");

                if (lockedBundle) {
                    const expectedDigest = await digestBundle(lockedBundle);
                    if (saved && saved.lockedBundleDigest === expectedDigest && saved.databaseUrl && saved.jwtSecret) {
                        setConfig({ ...EMPTY_CONFIG, ...saved });
                        setHasSavedConfig(true);
                        setNeedsUnlock(false);
                        setTab("dashboard");
                        await refreshEnv(saved.serverDir);
                    } else {
                        if (saved) {
                            setLocalPrefs({
                                port: saved.port,
                                voiceMode: saved.voiceMode,
                                livekitUrl: saved.livekitUrl,
                                livekitApiKey: saved.livekitApiKey,
                                livekitApiSecret: saved.livekitApiSecret,
                                serverDir: saved.serverDir,
                            });
                            setBundleChangedPrompt(Boolean(saved.databaseUrl));
                        }
                        setNeedsUnlock(true);
                        await refreshEnv(saved?.serverDir);
                    }
                } else if (saved) {
                    setConfig({ ...EMPTY_CONFIG, ...saved });
                    setHasSavedConfig(true);
                    setNeedsUnlock(false);
                    setTab("dashboard");
                    await refreshEnv(saved.serverDir);
                } else {
                    setConfig({ ...EMPTY_CONFIG, jwtSecret: generateHexSecret() });
                    setNeedsUnlock(false);
                    setTab("import");
                    await refreshEnv(null);
                }

                const st = await invoke<HostStatus>("get_host_status");
                setStatus(st);
            } catch (err: any) {
                setError(String(err));
            }
        })();

        const unlisten = listen<HostStatus>("host:status", (event) => {
            setStatus(event.payload);
        });
        return () => {
            void unlisten.then((fn) => fn());
        };
    }, [lockedBundle]);

    useEffect(() => {
        logsEndRef.current?.scrollIntoView();
    }, [status.logs.length]);

    const toggleTheme = () => {
        const next = !dark;
        setDark(next);
        const val = next ? "dark" : "light";
        document.documentElement.dataset.theme = val;
        localStorage.setItem("host_theme", val);
    };

    const handleUnlockLocked = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!lockedBundle) return;
        setError("");
        setNotice("");
        try {
            const decoded = await decryptHostBundle(lockedBundle, unlockPass);
            const expectedDigest = await digestBundle(lockedBundle);
            const next = mergeLockedConfig({ ...EMPTY_CONFIG, ...decoded }, localPrefs, expectedDigest);
            await invoke("save_config", { config: next });
            setConfig(next);
            setHasSavedConfig(true);
            setNeedsUnlock(false);
            setBundleChangedPrompt(false);
            setUnlockPass("");
            setLocalPrefs(null);
            await refreshEnv(next.serverDir);
            setNotice("Shared Neon DB unlocked! Click Start Server to host.");
            setTab("dashboard");
        } catch (err: any) {
            setError(err?.message ?? String(err));
        }
    };

    const handleLockReset = async () => {
        if (status.running) return;
        setError("");
        setNotice("");
        try {
            setLocalPrefs({
                port: config.port,
                voiceMode: config.voiceMode,
                livekitUrl: config.livekitUrl,
                livekitApiKey: config.livekitApiKey,
                livekitApiSecret: config.livekitApiSecret,
                serverDir: config.serverDir,
            });
            await invoke("clear_config");
            setConfig(EMPTY_CONFIG);
            setHasSavedConfig(false);
            setNeedsUnlock(true);
            setBundleChangedPrompt(false);
            setNotice("Local credentials cleared. Enter the Group Passphrase to unlock.");
        } catch (err: any) {
            setError(String(err));
        }
    };

    const handleSaveConfig = async (e?: React.FormEvent) => {
        e?.preventDefault();
        setError("");
        setNotice("");
        if (!config.databaseUrl.trim() || !config.jwtSecret.trim()) {
            setError("Neon Database URL and shared JWT Secret are required.");
            return;
        }
        try {
            await invoke("save_config", { config });
            setHasSavedConfig(true);
            await refreshEnv(config.serverDir);
            setNotice(isLockedMode ? "Host machine settings saved." : "Host configuration saved locally.");
            setTab("dashboard");
        } catch (err: any) {
            setError(String(err));
        }
    };

    const handleImport = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setNotice("");
        try {
            const decoded = await decryptHostBundle(importBundle, importPass);
            const next = { ...EMPTY_CONFIG, ...decoded };
            await invoke("save_config", { config: next });
            setConfig(next);
            setHasSavedConfig(true);
            setImportBundle("");
            setImportPass("");
            await refreshEnv(next.serverDir);
            setNotice("Group Host Config imported! Ready to start hosting.");
            setTab("dashboard");
        } catch (err: any) {
            setError(err?.message ?? String(err));
        }
    };

    const handleExport = async () => {
        setError("");
        setNotice("");
        try {
            const out = await encryptHostBundle(config, exportPass);
            setExportedBundle(out);
            await navigator.clipboard.writeText(out).catch(() => {});
            setNotice("Encrypted Group Bundle generated (and copied if clipboard permitted).");
        } catch (err: any) {
            setError(err?.message ?? String(err));
        }
    };

    const handleInstall = async (tool: "cloudflared" | "livekit") => {
        setError("");
        setNotice("");
        setInstallingTool(tool);
        try {
            await invoke<string>("install_tool", { tool });
            await refreshEnv(config.serverDir);
            setNotice(`${tool} installed cleanly.`);
        } catch (err: any) {
            setError(String(err));
        } finally {
            setInstallingTool(null);
        }
    };

    const handleMigrate = async () => {
        setError("");
        setNotice("");
        if (!config.databaseUrl.trim()) {
            setError("Enter a Database URL first.");
            return;
        }
        setMigrating(true);
        try {
            await invoke<string>("run_db_migrations", {
                databaseUrl: config.databaseUrl,
                directUrl: config.directUrl?.trim() || null,
                serverDir: config.serverDir?.trim() || null,
            });
            setNotice("Database migrations applied cleanly.");
        } catch (err: any) {
            setError(String(err));
        } finally {
            setMigrating(false);
        }
    };

    const handleStartStop = async () => {
        setError("");
        setNotice("");
        setBusy(true);
        try {
            if (status.running) {
                const st = await invoke<HostStatus>("stop_host");
                setStatus(st);
            } else {
                await invoke("save_config", { config });
                const st = await invoke<HostStatus>("start_host", { config });
                setStatus(st);
            }
        } catch (err: any) {
            setError(String(err));
        } finally {
            setBusy(false);
        }
    };

    const copyLink = async () => {
        if (!status.tunnelUrl) return;
        await navigator.clipboard.writeText(status.tunnelUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    };

    const badgeClass = (ok: boolean) =>
        `text-xs px-2.5 py-1 rounded-full border font-medium ${
            ok
                ? "bg-online/10 border-online/40 text-online"
                : "bg-field border-line text-fg-muted"
        }`;

    const navBtn = (active: boolean) =>
        `px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
            active ? "bg-brand text-white" : "text-fg-2 hover:bg-hover hover:text-fg"
        }`;

    const renderHostMachineFields = () => (
        <>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="text-xs text-fg-2 mb-1 block">Voice Mode</label>
                    <select
                        value={config.voiceMode}
                        onChange={(e) =>
                            setConfig({
                                ...config,
                                voiceMode: e.target.value === "cloud" ? "cloud" : "local",
                            })
                        }
                        className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    >
                        <option value="local">Local livekit-server.exe (Free, Unlimited)</option>
                        <option value="cloud">LiveKit Cloud Fallback (For CGNAT)</option>
                    </select>
                </div>
                <div>
                    <label className="text-xs text-fg-2 mb-1 block">Local Express Port</label>
                    <input
                        type="number"
                        value={config.port}
                        onChange={(e) => setConfig({ ...config, port: Number(e.target.value) || 3000 })}
                        className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    />
                </div>
            </div>

            {config.voiceMode === "cloud" && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                    <input
                        type="text"
                        value={config.livekitUrl ?? ""}
                        onChange={(e) => setConfig({ ...config, livekitUrl: e.target.value })}
                        placeholder="wss://...livekit.cloud"
                        className="bg-field border border-line text-fg text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    />
                    <input
                        type="text"
                        value={config.livekitApiKey ?? ""}
                        onChange={(e) => setConfig({ ...config, livekitApiKey: e.target.value })}
                        placeholder="LiveKit API Key"
                        className="bg-field border border-line text-fg text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    />
                    <input
                        type="password"
                        value={config.livekitApiSecret ?? ""}
                        onChange={(e) => setConfig({ ...config, livekitApiSecret: e.target.value })}
                        placeholder="LiveKit API Secret"
                        className="bg-field border border-line text-fg text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                    />
                </div>
            )}

            <div>
                <label className="text-xs text-fg-2 mb-1 block">Optional `kaminari-server` Path Override</label>
                <input
                    type="text"
                    value={config.serverDir ?? ""}
                    onChange={(e) => setConfig({ ...config, serverDir: e.target.value })}
                    placeholder={env?.serverDir ?? "Auto-detected"}
                    className="w-full bg-field border border-line text-fg text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                />
            </div>
        </>
    );

    return (
        <div className="h-screen flex flex-col bg-base text-fg select-none">
            <header className="flex items-center justify-between px-5 py-3 border-b border-line bg-surface shrink-0">
                <div className="flex items-center gap-2.5">
                    <img src="/logo/kaminarilogocropped.png" alt="logo" className="h-8 w-8 object-contain" />
                    <div>
                        <p className="font-bold text-sm text-fg leading-tight">Kaminari Server</p>
                        <p className="text-[11px] text-fg-muted">
                            {isLockedMode ? "Shared Neon Group Host" : "Friend-Hosted Launcher"}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {!needsUnlock && (
                        <>
                            <button type="button" onClick={() => setTab("dashboard")} className={navBtn(tab === "dashboard")}>
                                Dashboard
                            </button>
                            {isLockedMode ? (
                                <button type="button" onClick={() => setTab("host")} className={navBtn(tab === "host")}>
                                    <span className="inline-flex items-center gap-1"><Settings size={12} /> Host Settings</span>
                                </button>
                            ) : (
                                <>
                                    <button type="button" onClick={() => setTab("import")} className={navBtn(tab === "import")}>
                                        <span className="inline-flex items-center gap-1"><Unlock size={12} /> Import Bundle</span>
                                    </button>
                                    <button type="button" onClick={() => setTab("setup")} className={navBtn(tab === "setup")}>
                                        <span className="inline-flex items-center gap-1"><Settings size={12} /> Admin Setup</span>
                                    </button>
                                </>
                            )}
                        </>
                    )}
                    <button
                        type="button"
                        onClick={toggleTheme}
                        title="Toggle theme"
                        className="p-1.5 rounded-lg bg-field border border-line text-fg-2 hover:text-fg cursor-pointer ml-1"
                    >
                        {dark ? <Sun size={15} /> : <Moon size={15} />}
                    </button>
                </div>
            </header>

            <main className="flex-1 min-h-0 overflow-y-auto p-5 flex flex-col gap-4">
                {error && (
                    <div className="bg-danger/10 border border-danger/50 text-danger rounded-lg px-3.5 py-2.5 text-xs select-text">
                        {error}
                    </div>
                )}
                {notice && (
                    <div className="bg-online/10 border border-online/50 text-online rounded-lg px-3.5 py-2.5 text-xs">
                        {notice}
                    </div>
                )}

                {isLockedMode && needsUnlock ? (
                    <div className="flex-1 flex items-center justify-center">
                        <form
                            onSubmit={handleUnlockLocked}
                            className="bg-surface border border-line rounded-xl p-6 flex flex-col gap-4 w-full max-w-md"
                        >
                            <div className="flex items-start gap-3">
                                <div className="p-2.5 rounded-xl bg-brand/10 text-brand-text shrink-0">
                                    <ShieldCheck size={20} />
                                </div>
                                <div>
                                    <h2 className="text-base font-semibold text-fg">Unlock Kaminari Server</h2>
                                    <p className="text-xs text-fg-2 mt-1">
                                        {bundleChangedPrompt
                                            ? "This build contains updated group credentials. Re-enter the Group Passphrase once to sync."
                                            : "Your group's shared Neon database is pre-locked inside this app. Enter the Group Passphrase once to host."}
                                    </p>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs text-fg-2 mb-1 block">Group Passphrase</label>
                                <input
                                    type="password"
                                    value={unlockPass}
                                    onChange={(e) => setUnlockPass(e.target.value)}
                                    placeholder="Enter group passphrase"
                                    autoFocus
                                    required
                                    className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                />
                            </div>

                            <button
                                type="submit"
                                className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-sm font-semibold cursor-pointer"
                            >
                                <Unlock size={15} /> Unlock Server
                            </button>
                        </form>
                    </div>
                ) : (
                    <>
                        {tab === "dashboard" && (
                            <>
                                <div className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-4">
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p className="text-base font-semibold text-fg">
                                                    {status.running
                                                        ? status.tunnelUrl
                                                            ? "Server Live — Share Join Link"
                                                            : "Starting Server & Tunnel..."
                                                        : hasSavedConfig
                                                            ? "Ready to Host Tonight"
                                                            : "Configuration Required"}
                                                </p>
                                                {isLockedMode && (
                                                    <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-online/10 border border-online/30 text-online font-medium">
                                                        <Lock size={10} /> Shared DB Locked
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-fg-2 mt-0.5">
                                                {config.voiceMode === "local"
                                                    ? "Voice: Local livekit-server + /livekit proxy (UPnP)"
                                                    : "Voice: LiveKit Cloud fallback"}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            disabled={busy || (!hasSavedConfig && !status.running)}
                                            onClick={() => void handleStartStop()}
                                            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition cursor-pointer disabled:opacity-50 ${
                                                status.running
                                                    ? "bg-danger hover:opacity-90"
                                                    : "bg-brand hover:bg-brand-hover"
                                            }`}
                                        >
                                            {status.running ? <Square size={15} /> : <Play size={15} />}
                                            {busy ? "Working..." : status.running ? "Stop Server" : "Start Server"}
                                        </button>
                                    </div>

                                    {status.tunnelUrl && (
                                        <div className="flex items-center gap-2 bg-field border border-line rounded-xl p-2.5 select-text">
                                            <span className="text-xs text-fg-muted px-1 shrink-0">Join Link:</span>
                                            <code className="flex-1 text-sm text-fg font-mono truncate">{status.tunnelUrl}</code>
                                            <button
                                                type="button"
                                                onClick={() => void copyLink()}
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium cursor-pointer shrink-0"
                                            >
                                                {copied ? <Check size={14} /> : <Copy size={14} />}
                                                {copied ? "Copied" : "Copy Link"}
                                            </button>
                                        </div>
                                    )}

                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={badgeClass(status.expressUp)}>
                                            API {status.expressUp ? `(${status.localUrl})` : "Offline"}
                                        </span>
                                        <span className={badgeClass(status.livekitUp || (status.running && config.voiceMode === "cloud"))}>
                                            Voice {config.voiceMode === "cloud" ? (status.running ? "Cloud Active" : "Cloud Ready") : status.livekitUp ? "Local Active" : "Offline"}
                                        </span>
                                        <span className={badgeClass(Boolean(status.tunnelUrl))}>
                                            Tunnel {status.tunnelUrl ? "Connected" : status.running ? "Connecting..." : "Offline"}
                                        </span>
                                        {status.upnp && (
                                            <span
                                                className={`text-xs px-2.5 py-1 rounded-full border font-medium ${
                                                    status.upnp.cgnatWarning
                                                        ? "bg-danger/10 border-danger/40 text-danger"
                                                        : status.upnp.mapped
                                                            ? "bg-online/10 border-online/40 text-online"
                                                            : "bg-field border-line text-fg-2"
                                                }`}
                                                title={status.upnp.message}
                                            >
                                                {status.upnp.cgnatWarning
                                                    ? "CGNAT Warning (Use Cloud Voice Fallback if needed)"
                                                    : status.upnp.mapped
                                                        ? `UPnP Mapped (${status.upnp.externalIp ?? "OK"})`
                                                        : "Manual Port Forward (7881/TCP, 7882/UDP)"}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="bg-surface border border-line rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className={badgeClass(Boolean(env?.nodeAvailable))}>
                                            Node.js {env?.nodeAvailable ? "OK" : "Missing"}
                                        </span>
                                        <span className={badgeClass(Boolean(env?.serverDir))}>
                                            Server {env?.serverDir ? (env.serverBuilt ? "Built" : "Source") : "Not Found"}
                                        </span>
                                        <span className={badgeClass(Boolean(env?.cloudflaredPath))}>
                                            cloudflared {env?.cloudflaredPath ? "Ready" : "Missing"}
                                        </span>
                                        <span className={badgeClass(Boolean(env?.livekitPath))}>
                                            livekit-server {env?.livekitPath ? "Ready" : "Missing"}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {!env?.cloudflaredPath && (
                                            <button
                                                type="button"
                                                disabled={Boolean(installingTool)}
                                                onClick={() => void handleInstall("cloudflared")}
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs cursor-pointer disabled:opacity-50"
                                            >
                                                <Download size={13} />
                                                {installingTool === "cloudflared" ? "Installing..." : "Install cloudflared"}
                                            </button>
                                        )}
                                        {!env?.livekitPath && (
                                            <button
                                                type="button"
                                                disabled={Boolean(installingTool)}
                                                onClick={() => void handleInstall("livekit")}
                                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs cursor-pointer disabled:opacity-50"
                                            >
                                                <Download size={13} />
                                                {installingTool === "livekit" ? "Installing..." : "Install livekit-server"}
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => void refreshEnv(config.serverDir)}
                                            title="Re-check binaries"
                                            className="p-1.5 rounded-lg bg-field border border-line text-fg-2 hover:text-fg cursor-pointer"
                                        >
                                            <RefreshCw size={14} />
                                        </button>
                                    </div>
                                </div>

                                <div className="flex-1 min-h-[180px] bg-base border border-line rounded-xl p-3 flex flex-col">
                                    <p className="text-[11px] uppercase font-semibold text-fg-muted mb-2">Live Logs</p>
                                    <div className="flex-1 overflow-y-auto font-mono text-xs text-fg-2 space-y-1 select-text">
                                        {status.logs.length === 0 ? (
                                            <p className="text-fg-muted">No logs yet. Click Start Server to launch.</p>
                                        ) : (
                                            status.logs.map((line, i) => (
                                                <div key={i} className="break-all leading-relaxed">{line}</div>
                                            ))
                                        )}
                                        <div ref={logsEndRef} />
                                    </div>
                                </div>
                            </>
                        )}

                        {isLockedMode && tab === "host" && (
                            <div className="flex flex-col gap-4 max-w-2xl">
                                <div className="bg-surface border border-line rounded-xl p-5 flex items-center justify-between gap-4">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <ShieldCheck size={16} className="text-online" />
                                            <h2 className="text-sm font-semibold text-fg">Locked to Shared Group Database</h2>
                                        </div>
                                        <p className="text-xs text-fg-2 mt-1">
                                            Neon Postgres URL, JWT signing key, and media storage are locked in this build so only the host machine changes.
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            disabled={migrating}
                                            onClick={() => void handleMigrate()}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-field border border-line hover:bg-hover text-fg text-xs cursor-pointer disabled:opacity-50"
                                        >
                                            <Database size={13} />
                                            {migrating ? "Syncing..." : "Sync DB Schema"}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={status.running}
                                            onClick={() => void handleLockReset()}
                                            title={status.running ? "Stop server before locking" : "Clear unlocked local cache"}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-field border border-line hover:bg-hover text-fg-2 hover:text-danger text-xs cursor-pointer disabled:opacity-50"
                                        >
                                            <Lock size={13} />
                                            Lock
                                        </button>
                                    </div>
                                </div>

                                <form onSubmit={handleSaveConfig} className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-4">
                                    <h3 className="text-base font-semibold text-fg">Host Machine Settings</h3>
                                    {renderHostMachineFields()}
                                    <button
                                        type="submit"
                                        className="self-start px-5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer"
                                    >
                                        Save Host Settings
                                    </button>
                                </form>
                            </div>
                        )}

                        {!isLockedMode && tab === "import" && (
                            <form onSubmit={handleImport} className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-4 max-w-xl">
                                <div>
                                    <h2 className="text-base font-semibold text-fg">Join as a Co-Host</h2>
                                    <p className="text-xs text-fg-2 mt-1">
                                        Paste the encrypted Group Host Bundle (`kaminari-host-v1:...`) shared by your group creator, or run `npm run bundle:pack` to bake one into builds so hosts only enter the Group Passphrase.
                                    </p>
                                </div>

                                <div>
                                    <label className="text-xs text-fg-2 mb-1 block">Encrypted Group Host Bundle</label>
                                    <textarea
                                        rows={4}
                                        value={importBundle}
                                        onChange={(e) => setImportBundle(e.target.value)}
                                        placeholder="kaminari-host-v1:..."
                                        required
                                        className="w-full bg-field border border-line text-fg text-xs font-mono rounded-lg p-3 outline-none focus:ring-2 focus:ring-brand"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs text-fg-2 mb-1 block">Group Passphrase</label>
                                    <input
                                        type="password"
                                        value={importPass}
                                        onChange={(e) => setImportPass(e.target.value)}
                                        placeholder="Enter group passphrase"
                                        required
                                        className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                    />
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="submit"
                                        className="px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer"
                                    >
                                        Decrypt & Save Config
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setTab("setup")}
                                        className="px-4 py-2 rounded-lg bg-field border border-line text-fg-2 hover:text-fg text-xs cursor-pointer"
                                    >
                                        Admin Setup Instead
                                    </button>
                                </div>
                            </form>
                        )}

                        {!isLockedMode && tab === "setup" && (
                            <div className="flex flex-col gap-4 max-w-2xl">
                                <form onSubmit={handleSaveConfig} className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-4">
                                    <div className="flex items-center justify-between">
                                        <h2 className="text-base font-semibold text-fg">Admin Group Configuration</h2>
                                        <button
                                            type="button"
                                            disabled={migrating}
                                            onClick={() => void handleMigrate()}
                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-field border border-line hover:bg-hover text-fg text-xs cursor-pointer disabled:opacity-50"
                                        >
                                            <Database size={13} />
                                            {migrating ? "Migrating..." : "Run DB Migrations"}
                                        </button>
                                    </div>

                                    <div>
                                        <label className="text-xs text-fg-2 mb-1 block">Neon / PostgreSQL `DATABASE_URL`</label>
                                        <input
                                            type="password"
                                            value={config.databaseUrl}
                                            onChange={(e) => setConfig({ ...config, databaseUrl: e.target.value })}
                                            placeholder="postgresql://...?sslmode=require"
                                            required
                                            className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-xs text-fg-2 mb-1 block">Optional Direct Migration URL (`DIRECT_URL`)</label>
                                        <input
                                            type="password"
                                            value={config.directUrl ?? ""}
                                            onChange={(e) => setConfig({ ...config, directUrl: e.target.value })}
                                            placeholder="Optional non-pooled Neon URL for migrations"
                                            className="w-full bg-field border border-line text-fg text-sm rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-xs text-fg-2 mb-1 block">Shared `JWT_SECRET` (must match across co-hosts)</label>
                                        <div className="flex gap-2">
                                            <input
                                                type="password"
                                                value={config.jwtSecret}
                                                onChange={(e) => setConfig({ ...config, jwtSecret: e.target.value })}
                                                required
                                                className="flex-1 bg-field border border-line text-fg text-sm font-mono rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setConfig({ ...config, jwtSecret: generateHexSecret() })}
                                                className="flex items-center gap-1 px-3 py-2 rounded-lg bg-field border border-line hover:bg-hover text-fg text-xs cursor-pointer"
                                            >
                                                <KeyRound size={13} /> Generate
                                            </button>
                                        </div>
                                    </div>

                                    {renderHostMachineFields()}

                                    <div>
                                        <p className="text-xs text-fg-2 mb-1">Optional Shared Cloudinary (for avatars/icons/images)</p>
                                        <div className="grid grid-cols-3 gap-2">
                                            <input
                                                type="text"
                                                value={config.cloudinaryCloudName ?? ""}
                                                onChange={(e) => setConfig({ ...config, cloudinaryCloudName: e.target.value })}
                                                placeholder="Cloud Name"
                                                className="bg-field border border-line text-fg text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                            />
                                            <input
                                                type="text"
                                                value={config.cloudinaryApiKey ?? ""}
                                                onChange={(e) => setConfig({ ...config, cloudinaryApiKey: e.target.value })}
                                                placeholder="API Key"
                                                className="bg-field border border-line text-fg text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                            />
                                            <input
                                                type="password"
                                                value={config.cloudinaryApiSecret ?? ""}
                                                onChange={(e) => setConfig({ ...config, cloudinaryApiSecret: e.target.value })}
                                                placeholder="API Secret"
                                                className="bg-field border border-line text-fg text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="self-start px-5 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold cursor-pointer"
                                    >
                                        Save Configuration
                                    </button>
                                </form>

                                <div className="bg-surface border border-line rounded-xl p-5 flex flex-col gap-3">
                                    <div className="flex items-start gap-2">
                                        <AlertTriangle size={16} className="text-brand-text shrink-0 mt-0.5" />
                                        <div>
                                            <h3 className="text-sm font-semibold text-fg">Share or Bake Encrypted Group Host Bundle</h3>
                                            <p className="text-xs text-fg-2 mt-0.5">
                                                Export here to share manually, or run `npm run bundle:pack` in `kaminari-host` to bake this encrypted bundle into locked `Kaminari Server` installers (`VITE_LOCKED_HOST_BUNDLE`).
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <input
                                            type="password"
                                            value={exportPass}
                                            onChange={(e) => setExportPass(e.target.value)}
                                            placeholder="Group passphrase (recommend 10+ chars)"
                                            className="flex-1 bg-field border border-line text-fg text-xs rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => void handleExport()}
                                            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-medium cursor-pointer"
                                        >
                                            <Lock size={13} /> Export Bundle
                                        </button>
                                    </div>

                                    {exportedBundle && (
                                        <textarea
                                            readOnly
                                            rows={3}
                                            value={exportedBundle}
                                            onClick={(e) => e.currentTarget.select()}
                                            className="w-full bg-field border border-line text-fg text-xs font-mono rounded-lg p-2.5 select-all"
                                        />
                                    )}
                                </div>
                            </div>
                        )}
                    </>
                )}
            </main>
        </div>
    );
}

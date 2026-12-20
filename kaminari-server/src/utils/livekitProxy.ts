import http from 'node:http'
import https from 'node:https'
import net from 'node:net'
import tls from 'node:tls'
import type { Duplex } from 'node:stream'
import type { Express, Request, Response } from 'express'
import { getLivekitInternalUrl, isLivekitProxyEnabled } from './livekit.js'

const LIVEKIT_PREFIX = '/livekit'

const stripPrefix = (url: string) => {
    const stripped = url.slice(LIVEKIT_PREFIX.length)
    if (!stripped) return '/'
    return stripped.startsWith('/') ? stripped : `/${stripped}`
}

const getProxyTarget = () => {
    if (!isLivekitProxyEnabled()) return null
    const raw = getLivekitInternalUrl()
    if (!raw) return null
    try {
        return new URL(raw)
    } catch {
        return null
    }
}

/** Mount /livekit HTTP proxy routes and attach WebSocket upgrade forwarding to httpServer. */
export function attachLivekitProxy(app: Express, httpServer: http.Server): void {
    app.use(LIVEKIT_PREFIX, (req: Request, res: Response) => {
        const target = getProxyTarget()
        if (!target) {
            res.status(503).json({ message: 'Local LiveKit proxy is not configured' })
            return
        }

        const isHttps = target.protocol === 'https:'
        const port = Number(target.port) || (isHttps ? 443 : 80)
        const path = stripPrefix(req.originalUrl)
        const headers: http.OutgoingHttpHeaders = {
            ...req.headers,
            host: target.host
        }

        const client = isHttps ? https : http
        const proxyReq = client.request(
            {
                hostname: target.hostname,
                port,
                path,
                method: req.method,
                headers
            },
            (proxyRes) => {
                res.status(proxyRes.statusCode ?? 502)
                for (const [key, value] of Object.entries(proxyRes.headers)) {
                    if (value !== undefined) res.setHeader(key, value)
                }
                proxyRes.pipe(res)
            }
        )

        proxyReq.on('error', () => {
            if (!res.headersSent) {
                res.status(502).json({ message: 'LiveKit signaling server unreachable' })
            } else {
                res.end()
            }
        })

        req.pipe(proxyReq)
    })

    httpServer.on('upgrade', (req: http.IncomingMessage, socket: Duplex, head: Buffer) => {
        const url = req.url ?? ''
        if (url !== LIVEKIT_PREFIX && !url.startsWith(`${LIVEKIT_PREFIX}/`) && !url.startsWith(`${LIVEKIT_PREFIX}?`)) {
            return
        }

        const target = getProxyTarget()
        if (!target) {
            socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n')
            socket.destroy()
            return
        }

        const isHttps = target.protocol === 'https:'
        const port = Number(target.port) || (isHttps ? 443 : 80)
        const targetPath = stripPrefix(url)

        const upstream = isHttps
            ? tls.connect({ host: target.hostname, port, servername: target.hostname })
            : net.connect({ host: target.hostname, port })

        const onConnect = () => {
            const lines = [`${req.method ?? 'GET'} ${targetPath} HTTP/${req.httpVersion}`]
            for (let i = 0; i < req.rawHeaders.length; i += 2) {
                const name = req.rawHeaders[i]
                const val = req.rawHeaders[i + 1]
                if (!name || val === undefined) continue
                lines.push(`${name}: ${name.toLowerCase() === 'host' ? target.host : val}`)
            }
            upstream.write(`${lines.join('\r\n')}\r\n\r\n`)
            if (head.length > 0) upstream.write(head)

            upstream.pipe(socket)
            socket.pipe(upstream)
        }

        upstream.once(isHttps ? 'secureConnect' : 'connect', onConnect)
        upstream.on('error', () => socket.destroy())
        socket.on('error', () => upstream.destroy())
    })
}

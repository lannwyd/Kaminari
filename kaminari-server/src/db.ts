import 'dotenv/config'
import { Pool, type PoolConfig } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'

const buildPoolConfig = (): PoolConfig => {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) {
        throw new Error('DATABASE_URL is required')
    }

    let ssl: PoolConfig['ssl']
    try {
        const parsed = new URL(connectionString)
        const host = parsed.hostname.toLowerCase()
        const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase()
        const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '::1'
        if (!isLocal && sslMode !== 'disable') {
            ssl = { rejectUnauthorized: process.env.PGSSL_REJECT_UNAUTHORIZED !== 'false' }
        }
    } catch {
        // Let pg handle non-standard connection strings directly
    }

    return {
        connectionString,
        max: 10,
        // Release idle sockets before cloud Postgres (e.g. Neon) sleeps at 5 minutes
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
        ...(ssl ? { ssl } : {})
    }
}

export const pool = new Pool(buildPoolConfig())

pool.on('error', (err) => {
    console.error('Unexpected Postgres pool error:', err.message)
})

export const db = drizzle(pool)

/** Run a lightweight query to verify database connectivity. */
export async function checkDbHealth(): Promise<boolean> {
    try {
        await pool.query('SELECT 1')
        return true
    } catch {
        return false
    }
}

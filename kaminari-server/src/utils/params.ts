import type { Request } from 'express'

/** Read a route parameter safely as a string. */
export function getParam(req: Request, name: string): string {
    const val = req.params[name]
    return Array.isArray(val) ? (val[0] ?? '') : (val ?? '')
}

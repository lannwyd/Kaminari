import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { checkVersions, parseSemver, syncVersions, VERSION_TARGETS } from "../../scripts/version.mjs"

describe("version tracking", () => {
    it("exposes __APP_VERSION__ matching kaminari-host/package.json", async () => {
        const pkg = (await import("../package.json", { with: { type: "json" } })).default
        expect(__APP_VERSION__).toBe(pkg.version)
        expect(parseSemver(__APP_VERSION__)).toBe(pkg.version)
    })

    it("rejects invalid semantic versions", () => {
        expect(() => parseSemver("not-a-version")).toThrow("Invalid semantic version")
        expect(parseSemver("v1.2.3-beta.1")).toBe("1.2.3-beta.1")
    })

    it("syncs and validates every tracked manifest in a repository tree", () => {
        const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kaminari-ver-"))
        try {
            for (const target of VERSION_TARGETS) {
                const abs = path.join(tmp, target.path)
                fs.mkdirSync(path.dirname(abs), { recursive: true })
                if (target.kind === "json-pkg") {
                    fs.writeFileSync(abs, JSON.stringify({ name: "pkg", version: "0.0.1" }, null, 2) + "\n")
                } else if (target.kind === "json-lock") {
                    fs.writeFileSync(
                        abs,
                        JSON.stringify({ name: "pkg", version: "0.0.1", packages: { "": { version: "0.0.1" } } }, null, 2) + "\n"
                    )
                } else if (target.kind === "cargo-toml") {
                    fs.writeFileSync(abs, '[package]\nname = "pkg"\nversion = "0.0.1"\n')
                }
            }

            syncVersions("2.4.0", tmp)
            expect(checkVersions(tmp)).toEqual({ expected: "2.4.0", mismatches: [] })

            fs.writeFileSync(
                path.join(tmp, "kaminari/package.json"),
                JSON.stringify({ name: "pkg", version: "9.9.9" }, null, 2) + "\n"
            )
            const check = checkVersions(tmp)
            expect(check.mismatches).toHaveLength(1)
            expect(check.mismatches[0]?.path).toBe("kaminari/package.json")
        } finally {
            fs.rmSync(tmp, { recursive: true, force: true })
        }
    })
})

import { Plugin } from "@opencode/plugin"
import * as fs from "fs"
import * as path from "path"
import * as https from "https"

interface CreditData {
  remaining_usd: number
  balance_usd: number
  pending_usage_usd: number
  last_updated: number
  error?: string
}

function getApiKey(): string | undefined {
  const envKey = process.env.OU_API_KEY
  if (envKey) return envKey

  const configPaths = [
    path.join(process.env.HOME || "", ".config/opencode/opencode.json"),
    path.join(process.env.HOME || "", ".config/opencode/opencode.jsonc"),
  ]

  for (const p of configPaths) {
    try {
      const raw = fs.readFileSync(p, "utf-8")
      const config = JSON.parse(raw)
      const key = config?.provider?.openuncensored?.options?.apiKey
      if (key) return key
    } catch {}
  }
  return undefined
}

function fetchCredits(apiKey: string): Promise<CreditData> {
  return new Promise((resolve) => {
    const req = https.request(
      "https://api.openuncensored.com/v1/credits",
      {
        method: "GET",
        headers: { Authorization: `Bearer ${apiKey}` },
        timeout: 10000,
      },
      (res) => {
        let body = ""
        res.on("data", (chunk: Buffer) => (body += chunk.toString()))
        res.on("end", () => {
          try {
            const json = JSON.parse(body)
            if (json.data) {
              resolve({
                remaining_usd: json.data.remaining_usd ?? 0,
                balance_usd: json.data.balance_usd ?? 0,
                pending_usage_usd: json.data.pending_usage_usd ?? 0,
                last_updated: Date.now(),
              })
            } else {
              resolve({
                remaining_usd: 0,
                balance_usd: 0,
                pending_usage_usd: 0,
                last_updated: Date.now(),
                error: json.error?.message || "unknown error",
              })
            }
          } catch {
            resolve({
              remaining_usd: 0,
              balance_usd: 0,
              pending_usage_usd: 0,
              last_updated: Date.now(),
              error: "parse error",
            })
          }
        })
      },
    )
    req.on("error", () => {
      resolve({
        remaining_usd: 0,
        balance_usd: 0,
        pending_usage_usd: 0,
        last_updated: Date.now(),
        error: "network error",
      })
    })
    req.end()
  })
}

export default Plugin.define({
  id: "ou-credits",
  async setup(ctx) {
    const apiKey = getApiKey()
    if (!apiKey) return

    const cachePath = path.join(
      process.env.HOME || "",
      ".cache/ou-credits/balance.json",
    )
    const cacheDir = path.dirname(cachePath)

    function writeCache(data: CreditData) {
      try {
        fs.mkdirSync(cacheDir, { recursive: true })
        fs.writeFileSync(cachePath, JSON.stringify(data))
      } catch {}
    }

    function readCache(): CreditData | null {
      try {
        return JSON.parse(fs.readFileSync(cachePath, "utf-8"))
      } catch {
        return null
      }
    }

    async function refresh() {
      const data = await fetchCredits(apiKey!)
      writeCache(data)
    }

    await refresh()
    setInterval(refresh, 60_000)
  },
})

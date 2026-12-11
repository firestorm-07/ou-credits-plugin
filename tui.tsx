import { Plugin } from "@opencode/plugin/tui"
import * as fs from "fs"
import * as path from "path"
import { createSignal, onCleanup } from "solid-js"

interface CreditData {
  remaining_usd: number
  balance_usd: number
  pending_usage_usd: number
  last_updated: number
  error?: string
}

function readCache(): CreditData | null {
  try {
    const cachePath = path.join(
      process.env.HOME || "",
      ".cache/ou-credits/balance.json",
    )
    return JSON.parse(fs.readFileSync(cachePath, "utf-8"))
  } catch {
    return null
  }
}

function balanceColor(remaining: number): string {
  if (remaining <= 0.5) return "#ef4444"
  if (remaining <= 2) return "#f59e0b"
  return "#22c55e"
}

function bar(remaining: number, total: number, width: number = 10): string {
  if (total <= 0) return "░".repeat(width)
  const usedPct = Math.min(1, Math.max(0, (total - remaining) / total))
  const filled = Math.round(usedPct * width)
  return "█".repeat(filled) + "░".repeat(width - filled)
}

function warnLabel(remaining: number): string {
  if (remaining <= 0.1) return " credits exhausted!"
  if (remaining <= 0.5) return " credits low!"
  if (remaining <= 2) return " credits running low"
  return ""
}

export default Plugin.define({
  id: "ou-credits.cli",
  setup(context) {
    const [data, setData] = createSignal<CreditData | null>(readCache())

    const timer = setInterval(() => {
      setData(readCache())
    }, 5000)

    onCleanup(() => clearInterval(timer))

    const unslot = context.ui.slot({
      append: "prompt.footer.status",
      render: () => {
        const d = data()
        if (!d) {
          return <text fg={context.theme.text.dimmed}>OU: loading...</text>
        }

        if (d.error) {
          return <text fg="#ef4444">OU: {d.error}</text>
        }

        const remaining = d.remaining_usd
        const total = d.balance_usd
        const spent = total - remaining
        const usedPct = total > 0 ? Math.round((spent / total) * 100) : 0
        const progressBar = bar(remaining, total)
        const warn = warnLabel(remaining)
        const color = balanceColor(remaining)

        const label = `OU: $${remaining.toFixed(2)} ${progressBar} ${usedPct}% used ($${spent.toFixed(2)} of $${total.toFixed(2)})${warn}`

        return <text fg={color}>{label}</text>
      },
    })

    context.keymap.layer(() => ({
      commands: [
        {
          id: "ou-credits.check",
          title: "Check OpenUncensored Balance",
          group: "OpenUncensored",
          slash: { name: "ou-balance" },
          run: () => {
            const d = data()
            if (!d) {
              context.ui.toast.show({
                message: "No balance data available",
                variant: "error",
              })
              return
            }
            if (d.error) {
              context.ui.toast.show({
                message: `Error: ${d.error}`,
                variant: "error",
              })
              return
            }
            context.ui.toast.show({
              title: "OpenUncensored Balance",
              message: `$${d.remaining_usd.toFixed(2)} remaining of $${d.balance_usd.toFixed(2)} (pending: $${d.pending_usage_usd.toFixed(2)})`,
              variant: d.remaining_usd <= 2 ? "error" : "info",
            })
          },
        },
      ],
    }))

    return () => {
      unslot()
    }
  },
})

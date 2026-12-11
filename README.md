# OU Credits - OpenCode Plugin

An OpenCode plugin that shows your OpenUncensored credit balance in the terminal footer. Live balance, usage bar, and low-credit warnings at a glance.

![OpenCode Plugin](https://img.shields.io/badge/OpenCode-Plugin-blue)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

## What It Shows

Balance displayed inline in the prompt footer:

```
OU: $44.26 ░░░░░░░░░░ 0% used ($0.01 of $44.27)
```

- Current remaining balance in USD
- Progress bar showing usage percentage
- Spent vs total breakdown
- Color-coded warnings when credits run low

### Color Thresholds

| Balance | Color | Meaning |
|---------|-------|---------|
| > $20 | Green | Normal |
| $10 - $20 | Yellow | "credits running low" at $10 |
| < $10 | Red | High alert |
| < $5 | Red | "credits low!" |
| < $1 | Red | "credits exhausted!" |

## Installation

### Auto-discovery (recommended)

Copy the plugin into the OpenCode plugins directory:

```bash
git clone https://github.com/firestorm-07/ou-credits-plugin.git ~/.config/opencode/plugins/ou-credits
cd ~/.config/opencode/plugins/ou-credits
npm install
```

OpenCode auto-discovers plugins in `~/.config/opencode/plugins/`.

### Manual config

Add to your `opencode.json`:

```json
{
  "plugins": ["~/.config/opencode/plugins/ou-credits"]
}
```

## Requirements

- **OpenCode** v2.4+
- **Node.js** 18+
- An **OpenUncensored** account with an API key configured in your `opencode.json`

## How It Works

- Reads your API key from your existing `opencode.json` provider config (or the `OU_API_KEY` env var)
- Calls the OpenUncensored `/v1/credits` endpoint every 60 seconds
- Caches the response locally at `~/.cache/ou-credits/balance.json`
- TUI reads the cache every 5 seconds and renders in the prompt footer

## Does It Cost Tokens?

**No.** The plugin only hits a balance metadata endpoint. Zero inference calls, zero token cost.

## Commands

| Command | Description |
|---------|-------------|
| `/ou-balance` | Show balance details as a toast notification |

## Privacy

- No API keys are hardcoded or stored by the plugin
- Reads your key from your existing OpenCode config at runtime
- The key is only sent to `api.openuncensored.com` (the provider's own endpoint)
- Balance data is cached locally, never sent elsewhere

## File Structure

```
ou-credits/
  package.json    # Plugin manifest and dependencies
  server.ts       # Server plugin: fetches credits, writes cache
  tui.tsx         # TUI plugin: renders balance in prompt footer
```

## License

MIT

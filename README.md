# token-wrapped

[简体中文](README.zh-CN.md) · MIT · Node.js 18+ · Zero runtime dependencies

**Your year in AI coding, on one card.** Find your busiest day, your most-used model and the share of requests you made past midnight. Everything runs offline.

<p>
  <img width="49%" src="docs/preview-light.png" alt="English demo in Editorial Light with a calendar heatmap and token shares">
  <img width="49%" src="docs/preview-dark.png" alt="Chinese demo in Obsidian Dark with the same fictional numbers">
</p>

## Try the demo

From this checkout on Windows, macOS or Linux, run one command. No install or account required.

```sh
node bin/cli.mjs --demo
```

The two previews above use fictional data. The demo never scans your logs. Switch language or theme, point at a heatmap square for the daily total, then click **Export PNG 2×**. The download is a 1200 × 1500 image drawn directly on a local canvas.

## Wrap your own year

```sh
node bin/cli.mjs --year 2026
```

With no arguments, the CLI uses the current local year, prints a short summary and opens a standalone HTML file in your default browser. The file stays in a private temporary folder unless you choose a destination.

| Option | Effect |
| --- | --- |
| `--year YYYY` or `--year all` | Select a calendar year or combine all years. In all-time mode the heatmap shows the latest year with activity. |
| `--lang en` or `--lang zh` | Start in English or Chinese. Default is English. |
| `--theme light` or `--theme dark` | Start in Editorial Light or Obsidian Dark. |
| `--include-dir ./logs` | Add a local log folder. Repeat to add more. |
| `--out ./wrapped.html` | Write to a chosen file, replacing existing contents. |
| `--no-open` | Save the preview without launching a browser. |
| `--json` | Emit aggregate JSON on stdout and skip the browser. With `--out`, also save the JSON there. |

## Local sources

| Tool | What counts |
| --- | --- |
| Codex CLI | Session and archive JSONL. Matches per-response usage to its event mirror and ignores unchanged cumulative totals. |
| Claude Code | Assistant usage in project JSONL. Streamed blocks with the same message ID count once. |
| Gemini CLI | Session JSON or JSONL under `~/.gemini/tmp`. Includes tool prompts and thinking, with cache hits split out. |
| Antigravity | Desktop, CLI, Insiders and local Orca conversation databases. Reads SQLite step metadata only. Older binary archives are unsupported. |
| OpenCode | Message JSON in local storage or `opencode.db`. Completed steps take priority over message totals. |
| Cline / Roo Code | API usage in `ui_messages.json` from VS Code and compatible editors. Also scans local Cline tasks. Use a `roo` folder for extra Roo exports. |
| Cursor | Save the usage export as `usage.csv` in `~/.cursor/usage` or pass its folder with `--include-dir`. No account access or transcript inference. |

JSON, JSONL, CSV and the demo work on Node.js 18+. **Use Node.js 22.13+ for SQLite** via the built-in `node:sqlite` module. Older runtimes report skipped databases. Missing tools are ignored. Damaged JSONL records are skipped individually. Only retained logs with usable counters contribute, so deleted sessions and unsupported formats leave gaps.

Set `TOKEN_WRAPPED_HOME` to scan a separate home directory layout instead of the usual locations. The native layout honors `CODEX_HOME`, `CLAUDE_CONFIG_DIR` and XDG data/config locations.

## What stays private

No telemetry, uploads, API calls, external fonts or CDN scripts. Mixed logs must pass through a local byte scanner. It skips prompt, reply, code and project-path values without decoding them as text. Opaque ID digests used for deduplication stay in memory. Each normalized observation contains only the tool, model, timestamp and four token counts. HTML and JSON contain aggregates only. Review model names and activity dates before sharing a card.

## How to read the numbers

- **Total tokens** add fresh input, output, cache reads and cache writes once each. The JSON report includes each component. Bars show the top three tools and models by share of all tokens.
- **Peak and streak** use local calendar days with positive usage. A tie goes to the earliest date. The five heatmap shades show zero and four activity bands based on the year's active days.
- **Night owl** is the share of usage records from 00:00 up to 05:00. For the latest time, 04:59 comes after 23:59. Titles reflect night activity, tool variety, volume or streak.
- **API value** estimates what the recorded usage would cost at a fixed set of public short-context rates. Actual subscriptions, negotiated discounts, long contexts and cache lifetimes can differ. Unknown models still count toward usage and appear in `unpricedTokens`. The [rate table](src/stats.mjs) uses [OpenAI](https://developers.openai.com/api/docs/pricing/), [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing), [Google](https://ai.google.dev/gemini-api/docs/pricing) and [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) reference prices, including DeepSeek off-peak rates.

Run `node --test` to check the scanners, calculations and CLI. If the project helped, a star is welcome. For a new log format, open an issue with a tiny fictional example. Please keep real logs private.

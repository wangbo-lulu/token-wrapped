# token-wrapped · 2.1

[简体中文](README.zh-CN.md) · MIT · Node.js 18+ · No runtime dependencies

**Your year in AI coding, in ten scenes.** Open a letter, follow the trail of your first recorded request, explore a solar system of local projects, and pick the project you want to remember. The HTML, three synthesized scores and poster work offline.

## Quick start

**1. Paste this into an AI assistant that can run commands on your computer**

> Run https://github.com/wangbo-lulu/token-wrapped to generate my 2026 AI coding report and open it.

> 帮我运行 https://github.com/wangbo-lulu/token-wrapped 生成我的 2026 AI 编程年度报告并打开

**2. Or run one command yourself**

```sh
npx github:wangbo-lulu/token-wrapped
```

You need Node.js, Git and a connection for the initial GitHub download. The current year's report opens automatically, in Chinese on Chinese systems and English elsewhere. After publication on npm, you can also run `npx token-wrapped`.

**3. For a personal interpretation, click ✨ AI at the top right**

Choose DeepSeek, OpenAI, GLM or a trusted custom endpoint. Paste your own key and click **Generate my AI story**. Local Ollama uses `qwen2.5:7b` without a key. Export the updated poster before refreshing the page, which restores the original report.

![Collaboration radar from the fictional demo](docs/preview-radar.png)

## Start here

```sh
node bin/cli.mjs --demo --year 2026
node bin/cli.mjs --year 2026 --repos ./my-projects --out ./wrapped.html --no-open
node bin/cli.mjs --year 2026 --anonymize --view card
```

The demo uses four fictional projects and bypasses all local scanners. Run from this checkout on Windows, macOS or Linux. Use **Node.js 22.13+** for built-in SQLite support and a recent Git with `--since-as-filter` for repositories. Older Node versions report skipped databases. No account, server, package install or audio files are required.

## Optional AI writing

**Offline by default, with zero runtime dependencies.** Opening the report, opening the dialog and switching providers make no network requests. Only clicking Generate or using `--ai` sends anonymized statistics to your chosen Chat Completions endpoint. The browser connects directly and clears the key when the dialog closes. It never writes the key to HTML, PNG, browser storage or the URL.

If the endpoint blocks browser requests (CORS), or you want the writing saved in the HTML, run `npx github:wangbo-lulu/token-wrapped --ai`. With no configured key, the terminal asks you to choose a provider and paste your key with echo off. Press Enter at the key prompt to skip. Custom endpoints also need a base URL and model. Non-interactive runs never wait for input. You can still use environment variables.

| Provider | Run from the checkout |
| --- | --- |
| DeepSeek with `DEEPSEEK_API_KEY` | `node bin/cli.mjs --ai --lang en` |
| OpenAI with `OPENAI_API_KEY` | `node bin/cli.mjs --ai --anonymize --lang en` |
| Ollama with a locally installed model | `node bin/cli.mjs --ai --anonymize --ai-base-url http://127.0.0.1:11434/v1 --ai-model qwen2.5:7b` |

Key priority is `TOKEN_WRAPPED_API_KEY` (optional `TOKEN_WRAPPED_BASE_URL` and `TOKEN_WRAPPED_MODEL`, defaults to OpenAI), then DeepSeek (`deepseek-chat`), then OpenAI (`gpt-4o-mini`). Set only the desired provider’s key. CLI overrides take precedence. Only use a trusted HTTPS endpoint as it receives the selected key. An explicit loopback URL runs without credentials.

The request includes totals, monthly activity, peak and night statistics, leading tools and models, language and engineering term counts, and up to six numbered project summaries with a leading language and up to four terms from a fixed vocabulary. Active days measure calendar dates. The writer is told to avoid inferring conversation length, turns or hours worked. Project names never leave the scanner for AI writing. Both private and masked requests use codes for projects, tools and models. Those tool and model names remain visible in the local report. Cloud usage may incur charges.

AI writes the opening, project notes, peak, night, collaboration review, persona, motto and letter in the chosen language. Switching languages shows offline copy until you switch back. Missing credentials, timeouts and invalid replies produce a warning and an offline report. `--json` stays local.

## Watch your story

Break the seal or press Right to start. Click the record to mute, or the track name to switch between original piano, ambient and 8-bit arrangements synthesized with Web Audio. Toggle FX, language or the ivory edition at any point. Navigate with the arrows, wheel, progress bar or swipes. Play advances every 12 seconds.

1. Replay the pulse of your active days. The longest streak lights up in orange.
2. Flip through four analogies under the sound wave. The estimates assume 1.35M tokens per 900k Chinese characters, 60 characters per minute, 365 days per year, 100k tokens per book, $2 per coffee and $1,299 per laptop. These are playful comparisons, not bills.
3. Tap planets to inspect projects, six at a time. Explore the language mix by file changes, changed lines and quarterly leaders.
4. Pick a colored day to see its top tool by token volume. Activity tiers start at 10% and 50% of peak usage. Tap the clock to slow the rain. Ties for latest time use the later date.
5. Tap radar axes for scoring details. The chart keeps an inner margin for legibility. Read the actual scores at the vertices. Tap a medal for the record behind it.
6. Hold for 1.2 seconds or reveal instantly. Set off fireworks, draw a fortune and choose a featured project. The **1200 × 1800 PNG** includes your latest fortune.

![Gold medals from the fictional demo](docs/preview-medals.png)

![Fortune and poster from the fictional demo](docs/preview-finale.png)

## Privacy and sharing

**The default HTML and JSON contain real project folder names.** The mask hides names on screen and in the exported poster. Anyone with the original HTML can still recover the names. Use **`--anonymize`** to omit them from the file entirely. In that mode the mask stays locked. Inspect dates, model names and tool presence before sharing.

Scanning runs locally. The scanner projects usage, times and workspace metadata from logs without decoding prompt or reply bodies. Paths and session identifiers stay in memory. Only counts of a fixed engineering vocabulary leave the title analysis. Git supplies subjects and numeric diffs. The scanner never opens source files for analysis or contacts remotes. No analytics, remote fonts, external scripts or downloads are needed to view the report.

## CLI

| Option | Effect |
| --- | --- |
| `--demo` | Generate a reproducible fictional year. |
| `--year YYYY` or `--year all` | Local year, defaulting to the current year. All-time mode shows the peak year’s calendar and latest quarterly series. |
| `--repos DIR` | Also discover repositories under a folder. Repeatable. Without it, only linked workspaces are considered. |
| `--include-dir DIR` | Add a local usage log folder. Repeatable. |
| `--anonymize` | Remove real project names from HTML or JSON. |
| `--ai` | Request AI writing for HTML. |
| `--ai-base-url URL` | Set the API base including `/v1`. |
| `--ai-model MODEL` | Select the writing model. |
| `--lang en` or `--lang zh` | Override automatic detection. The first available locale from `LC_ALL`, `LANG` or the system selects Chinese for `zh` and English otherwise. |
| `--theme dark` or `--theme light` | Use scene-specific palettes (default) or ivory. |
| `--view story` or `--view card` | Start at the letter (default) or poster. |
| `--out FILE` | Save to this file, replacing existing contents. The default HTML goes to a temporary folder. |
| `--no-open` | Do not launch a browser. |
| `--json` | Print aggregates, optionally also writing them to the output file. |

Use `TOKEN_WRAPPED_HOME` for a separate local profile. Native scans respect `CODEX_HOME`, `CLAUDE_CONFIG_DIR`, XDG configuration and data roots, Windows AppData and macOS Application Support.

## What gets counted

| Source | Evidence |
| --- | --- |
| Codex CLI | Session, archive and provider-switcher backup logs, including Orca runtime and background usage. |
| Claude Code, Gemini CLI | Streamed assistant usage or Gemini JSON/JSONL counters, including cache hits and thinking. |
| Antigravity | Step metadata in desktop, CLI, Insiders and Orca conversation SQLite files. Replayed steps count once. |
| Orca | Completed-turn dates and sessions. Provider totals stay with their native tools. |
| WorkBuddy, CodeBuddy | Per-message and function-call usage. Cached reads are part of input. Session context snapshots are excluded. |
| Qoder, QoderCLI | Desktop SQLite totals count once per session and turn. For Qoder sessions with no positive desktop totals, project logs can supply assistant usage and explicit `compactUsage` counters. Totals without a breakdown go into `unclassifiedTokens`. |
| OpenCode | Stored messages or SQLite completed steps, preferring steps to message totals. |
| Cursor, Cline, Roo Code | Cursor usage CSV in `~/.cursor/usage` or an extra folder. Cline/Roo task metadata in supported editors. |
| Other local traces | Checks common roots for GitHub Copilot, Trae, Windsurf, Kiro, Aider, Cherry Studio, DeepSeek, Doubao, ChatGPT, Claude, Continue and Zed. Reads supported session headers when available. |

### Compressed logs and accounting

All JSONL roots, including `--include-dir`, accept `.jsonl` and `.jsonl.zst`. The scanner streams one file at a time and projects selected fields from each line. It prefers [Node’s built-in Zstd decoder](https://nodejs.org/api/zlib.html#zlibcreatezstddecompressoptions) when available (22.15+ or 24+), then `zstd -dc`, then Python with `compression.zstd` or `zstandard`. No installation is required. A bundled [MIT-licensed fzstd](https://github.com/101arrowz/fzstd) adaptation handles ordinary dictionary-free frames with windows up to 128 MiB. The JS fallback skips optional checksums. Decoder errors stop the scan.

Codex response IDs are deduplicated across files. A matching `token_count` mirror and unchanged cumulative counters add nothing. Older logs use `last_token_usage` where available, otherwise the change in cumulative counters, starting over after a reset. Legacy copies match by timestamp and counters. Fresh input excludes cached reads and writes. Output already includes reasoning. Thread totals without dated calls and context-only snapshots are excluded.

A dated session without usable counters shows activity only. Tools with directory traces alone appear in a separate row. The poster shows up to ten active tools. Cloud-only activity, deleted history, opaque storage and unrecognized formats can leave gaps.

- **Attribution** uses the nearest local Git repository or a recognized project marker. Missing links stay unassigned. Shares divide by all measured tokens. Quarterly and peak leaders use linked tokens, then repository commits as a tie-breaker. Project days combine AI and Git activity.
- **Git** counts reachable local commits across refs by committer date, including collaborators. Additions and deletions come from numstat, excluding binary line counts. Languages count changed file occurrences by known suffix, including Markdown. Renames count as removal plus addition.
- **Timing** uses positive usage records and local dates. The earliest tied peak wins. Night share counts records from midnight through 04:59. The five radar scales cap at six models, 30 consecutive days, 120 records per active day, 40% night activity and eight languages. They describe usage patterns.
- **Pricing** uses the fixed [rate table](src/stats.mjs) for fresh input, output, cache reads and writes. Unknown rates and unclassified totals remain unpriced. Actual subscriptions and long-context rates can differ. Reference pages include [OpenAI](https://developers.openai.com/api/docs/pricing/), [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing), [Google](https://ai.google.dev/gemini-api/docs/pricing) and [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing).

Run `node --test` for local scanner, Git attribution, privacy, CLI and report tests. The browser test uses a local mock and an installed Chrome, Chromium or Edge. Set `CHROME_PATH` if the executable is in a nonstandard location. Use fictional examples in bug reports.

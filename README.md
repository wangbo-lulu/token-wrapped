# token-wrapped · 1.2

[简体中文](README.zh-CN.md) · MIT · Node.js 18+ · No runtime dependencies

**Your year in AI coding, in ten scenes.** Open a letter, follow the trail of your first recorded request, explore a solar system of local projects, and pick the project you want to remember. The HTML, piano score and poster work offline.

![Collaboration radar from the fictional demo](docs/preview-story.png)

## Start here

```sh
node bin/cli.mjs --demo --year 2026
node bin/cli.mjs --year 2026 --repos ./my-projects --out ./wrapped.html --no-open
node bin/cli.mjs --year 2026 --anonymize --view card
```

The demo uses four fictional projects and bypasses all local scanners. Run from this checkout on Windows, macOS or Linux. Use **Node.js 22.13+** for built-in SQLite support and a recent Git with `--since-as-filter` for repositories. Older Node versions report skipped databases. No account, server, package install or audio files are required.

## Optional AI writing

**100% offline by default, with zero runtime dependencies.** Only `--ai` for HTML sends a summary to a Chat Completions endpoint. The finished file always plays offline. Set your chosen key in the process environment before running a cloud example.

| Provider | Run from the checkout |
| --- | --- |
| DeepSeek with `DEEPSEEK_API_KEY` | `node bin/cli.mjs --ai --anonymize --lang en` |
| OpenAI with `OPENAI_API_KEY` | `node bin/cli.mjs --ai --anonymize --lang en` |
| Ollama with a locally installed model | `node bin/cli.mjs --ai --anonymize --ai-base-url http://127.0.0.1:11434/v1 --ai-model llama3.2` |

Key priority is `TOKEN_WRAPPED_API_KEY` (optional `TOKEN_WRAPPED_BASE_URL` and `TOKEN_WRAPPED_MODEL`, defaults to OpenAI), then DeepSeek (`deepseek-chat`), then OpenAI (`gpt-4o-mini`). Set only the desired provider’s key. CLI overrides take precedence. Only use a trusted HTTPS endpoint as it receives the selected key. An explicit loopback URL runs without credentials.

The request includes totals, monthly activity, peak and night statistics, leading tools and models, language and engineering term counts, and up to six numbered project summaries with a leading language and up to four terms from a fixed vocabulary. Active days measure calendar dates. The writer is told to avoid inferring conversation length, turns or hours worked. Project names never leave the scanner for AI writing. `--anonymize` also replaces tool and model names in the request with codes. Those tool and model names remain visible in the local report. Cloud usage may incur charges.

AI writes the opening, project notes, peak, night, collaboration review, persona, motto and letter in the chosen language. Switching languages shows offline copy until you switch back. Missing credentials, timeouts and invalid replies produce a warning and an offline report. `--json` stays local.

## Watch your story

Open the envelope to start the original Web Audio piano loop. The vinyl button fades it in or out. Motion starts on even when the OS reduces motion. **FX** turns off motion explicitly. Use the arrows, wheel, progress segments or phone swipes to move. The play button advances every 12 seconds. Change theme or language at any point.

1. Open the letter and see the first recorded day, active days and exchanges.
2. See total tokens, priced usage and the equivalent volume at 100,000 tokens per book.
3. Tap a planet to inspect activity, sessions, repository commits, changed lines and token share. Arrows cycle through all projects, six planets at a time.
4. Follow the language spectrum, quarterly leaders, hottest day and calendar. A ring tracks midnight requests.
5. Explore a collaboration radar and common engineering terms. Meet your leading model and the tools detected locally.
6. Pick a featured project, toggle masking, save the **1200 × 1800 PNG** or replay.

![Tool ranking from the fictional demo](docs/preview-projects.png)

## Privacy and sharing

**The default HTML and JSON contain real project folder names.** The mask hides names on screen and in the exported poster. Anyone with the original HTML can still recover the names. Use **`--anonymize`** to omit them from the file entirely. In that mode the mask stays locked. Inspect dates, model names and tool presence before sharing.

Scanning runs locally. The scanner projects usage, times and workspace metadata from logs without decoding prompt or reply bodies. Paths and session identifiers stay in memory. Only counts of a fixed engineering vocabulary leave the title analysis. Git supplies subjects and numeric diffs. The scanner never opens source files for analysis or contacts remotes. No analytics, remote fonts, external scripts or downloads are needed to view the report.

## CLI

| Option | Effect |
| --- | --- |
| `--demo` | Generate a reproducible fictional year. |
| `--year YYYY` or `--year all` | Local year, defaulting to the current year. All-time mode shows the latest calendar and quarterly series. |
| `--repos DIR` | Also discover repositories under a folder. Repeatable. Without it, only linked workspaces are considered. |
| `--include-dir DIR` | Add a local usage log folder. Repeatable. |
| `--anonymize` | Remove real project names from HTML or JSON. |
| `--ai` | Request AI writing for HTML. |
| `--ai-base-url URL` | Set the API base including `/v1`. |
| `--ai-model MODEL` | Select the writing model. |
| `--lang en` or `--lang zh` | Start in English (default) or Chinese. |
| `--theme dark` or `--theme light` | Start in midnight (default) or ivory. |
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

Run `node --test` for local scanner, Git attribution, privacy, CLI and report tests. Use fictional examples in bug reports.

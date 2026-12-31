# token-wrapped

[English](README.md) · MIT · Node.js 18+ · 零运行时依赖

**用一张卡片，回看这一年的 AI 编程。** 哪天用量最高？哪个模型陪你最久？凌晨还在写代码的次数占多少？在本机就能找到答案。

<p>
  <img width="49%" src="docs/preview-light.png" alt="英文浅白版样例，展示全年热力图和用量占比">
  <img width="49%" src="docs/preview-dark.png" alt="中文暗黑版样例，两张图使用同一套虚构数据">
</p>

## 先试一下

在 Windows、macOS 或 Linux 上进入项目目录，运行下面这行命令即可，无需安装依赖或登录。

```sh
node bin/cli.mjs --demo --lang zh
```

上面两张图均由虚构样例生成。演示模式不会扫描本机日志。打开预览后，点一下就能切换语言和配色。把鼠标移到热力图方格上查看当天用量，再点 **导出高清 PNG 2×**，即可保存由本地画布直接绘制的 1200 × 1500 战绩卡。

## 生成自己的战绩卡

```sh
node bin/cli.mjs --year 2026 --lang zh
```

默认按本机当前年份统计，在终端打印摘要，并用默认浏览器打开独立的 HTML 文件。未指定输出位置时，预览保存在系统临时目录下的独立文件夹里。

| 参数 | 用途 |
| --- | --- |
| `--year YYYY` 或 `--year all` | 指定自然年或合并所有年份。合并时热力图展示最近有活动的一年。 |
| `--lang en` 或 `--lang zh` | 初始语言为英文或中文，默认英文。 |
| `--theme light` 或 `--theme dark` | 初始配色为浅白或暗黑，默认浅白。 |
| `--include-dir ./logs` | 追加本地日志目录，可多次传入。 |
| `--out ./wrapped.html` | 写入指定文件，已有内容会被替换。 |
| `--no-open` | 保存预览，跳过自动打开浏览器。 |
| `--json` | 只向标准输出打印聚合 JSON，跳过浏览器。搭配 `--out` 还会把 JSON 写到指定文件。 |

## 可以统计哪些记录

| 工具 | 读取范围和口径 |
| --- | --- |
| Codex CLI | 会话及归档 JSONL。匹配单次请求与对应事件，跳过重复上报的累计值。 |
| Claude Code | 项目 JSONL 中助手消息的用量。同一消息的多个流式片段只计一次。 |
| Gemini CLI | `~/.gemini/tmp` 下的会话 JSON 和 JSONL。工具输入和思考用量分别计入输入、输出，缓存命中单列。 |
| Antigravity | 桌面版、CLI、Insiders 及本地 Orca 会话的 SQLite 步骤元数据。暂不支持旧版二进制归档。 |
| OpenCode | 本地消息 JSON 或 `opencode.db`。有分步用量时，优先汇总已完成的步骤。 |
| Cline / Roo Code | VS Code 及兼容编辑器的 `ui_messages.json` 请求用量，也支持本地 Cline 任务。额外导入 Roo 时，把文件放在 `roo` 目录下。 |
| Cursor | 将用量导出表存为 `~/.cursor/usage/usage.csv`，或用 `--include-dir` 指向该表所在目录。无需访问账号，也不会根据对话猜测用量。 |

演示和 JSON、JSONL、CSV 扫描支持 Node.js 18+。**扫描 SQLite 请使用 Node.js 22.13+**，程序直接调用内置的 `node:sqlite`。旧环境会提示哪些数据库被跳过。未安装的工具自动略过，损坏的 JSONL 行单独跳过。已删除的会话、缺少计数的记录和暂未支持的格式都可能使结果低于实际用量。

如需切换整套用户目录，可设置 `TOKEN_WRAPPED_HOME`。本机默认扫描也遵循 `CODEX_HOME`、`CLAUDE_CONFIG_DIR` 和 XDG 数据、配置目录设置。

## 隐私边界

不联网、不上传、无遥测，不加载外部字体或 CDN 脚本。混合日志需要在本机按字节扫描。解析器按字段跳过提示词、回复、代码和项目路径，不将这些值解码成文本。用于去重的标识摘要只在内存中短暂保留。每条标准化记录只含工具、模型、时间和四类 Token 数。HTML 和 JSON 只包含聚合结果。分享前请确认模型名称和活跃日期可以公开。

## 数字怎么算

- **总用量**合计普通输入、输出、缓存读取和缓存写入，四项互不重复。JSON 可查各项明细。横条按总用量占比展示前三个工具和模型。
- **峰值和连肝**按本机自然日统计，有正用量才算活跃。峰值并列时取较早日期。热力图共五档，零用量占一档，其余四档按当年活跃日用量的四分位划分。
- **深夜占比**按用量记录次数计算，范围从 00:00 到 05:00 之前。计算最晚时刻时，凌晨 04:59 排在 23:59 之后。称号根据深夜习惯、工具数量、总量或连续天数自动授予。
- **API 等效估值**按固定的公开短上下文单价估算。订阅、折扣、长上下文和缓存时长均可能影响实际费用。未知模型计入总量，未计价部分可查 `unpricedTokens`。[单价表](src/stats.mjs) 参考 [OpenAI](https://developers.openai.com/api/docs/pricing/)、[Anthropic](https://platform.claude.com/docs/en/about-claude/pricing)、[Google](https://ai.google.dev/gemini-api/docs/pricing) 和 [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) 的公开价格，DeepSeek 采用低峰价。

用 `node --test` 验证扫描、统计和命令行功能。如果这张卡片值得留念，欢迎点个 Star。想补充新的日志格式，可以在 Issue 里附一小段虚构样例，请勿上传真实日志。

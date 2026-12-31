# token-wrapped · 2.1

[English](README.md) · MIT · Node.js 18+ · 无运行时依赖

**把这一年和 AI 一起做过的事，收进十幕离线传记。** 打开信封，点亮真实项目，看看什么时候最忙、哪些语言用得最多。最后挑一个自己喜欢的项目，印到年度海报上。

## 快速上手

**1. 复制这句话给能操作本机的 AI 助手**

> 帮我运行 https://github.com/wangbo-lulu/token-wrapped 生成我的 2026 AI 编程年度报告并打开

**2. 或者，自己在终端运行一行命令**

```sh
npx github:wangbo-lulu/token-wrapped
```

安装 Node.js 和 Git 后即可运行。首次从 GitHub 下载需要联网。报告默认统计本地当年并自动打开，中文系统直接显示中文。发布到 npm 后也可用 `npx token-wrapped`。

**3. 想加一段专属解读，点报告右上角的「✨ AI 解读」**

选 DeepSeek、OpenAI、智谱 GLM 或可信的自定义中转站，粘贴自己的 Key，点「立即生成 AI 灵魂文案」。本地 Ollama 免 Key，默认用 `qwen2.5:7b`。网页生成的文案只在本页生效，可直接导出新海报。刷新后恢复原报告。

![虚构数据演示的珍珠白协作雷达](docs/preview-radar.png)

## 先看效果

```sh
node bin/cli.mjs --demo --year 2026 --lang zh
node bin/cli.mjs --year 2026 --repos ./my-projects --lang zh --out ./wrapped.html --no-open
node bin/cli.mjs --year 2026 --lang zh --anonymize --view card
```

在 Windows、macOS 或 Linux 上进入仓库目录运行。演示模式只用四个虚构项目，不扫描本机。建议使用 **Node.js 22.13 及以上版本**，以便读取 SQLite。旧版 Node 会提示跳过数据库。分析 Git 需要本机安装支持 `--since-as-filter` 的 Git。默认模式无需账号、服务端和额外音频文件。

## 可选的 AI 深度撰稿

**默认离线，零运行时依赖。** 打开 HTML、打开弹窗和切换预设都不发网络请求。只有点生成或在终端加 `--ai`，才会向所选 Chat Completions 接口发送脱敏摘要。浏览器直接连接该接口，Key 只在内存中使用，关闭弹窗即清除，不写入 HTML、PNG、浏览器存储或网址。

如果接口不允许浏览器跨域访问（CORS），或希望将文案保存在 HTML 里，运行 `npx github:wangbo-lulu/token-wrapped --ai`。未配置 Key 时，终端会引导你选接口并隐藏输入，直接回车跳过。自定义中转站需提供地址和模型。管道或自动化运行不会等待输入。也可提前配置环境变量。

| 服务 | 在仓库目录运行 |
| --- | --- |
| DeepSeek，配置 `DEEPSEEK_API_KEY` | `node bin/cli.mjs --ai --lang zh` |
| OpenAI，配置 `OPENAI_API_KEY` | `node bin/cli.mjs --ai --lang zh --anonymize` |
| Ollama，使用本机已安装的模型 | `node bin/cli.mjs --ai --lang zh --anonymize --ai-base-url http://127.0.0.1:11434/v1 --ai-model qwen2.5:7b` |

密钥按 `TOKEN_WRAPPED_API_KEY`、`DEEPSEEK_API_KEY`、`OPENAI_API_KEY` 的顺序选取，建议仅设置要用的那一个。第一项可配 `TOKEN_WRAPPED_BASE_URL` 和 `TOKEN_WRAPPED_MODEL`，缺省使用 OpenAI。DeepSeek 默认模型为 `deepseek-chat`，OpenAI 为 `gpt-4o-mini`。命令行参数优先。远程地址会收到所选密钥，请只使用可信的 HTTPS 接口。显式指定本机回环地址时免密钥，也不会转发云端密钥。

发送内容包括用量、月度分布、峰值、深夜统计、主力工具和模型、语言及通用工程词频，以及最多六个项目的统计摘要。项目在请求中一律使用编号，附带主语言和最多四个固定词表内的工程词。活跃天数按日历统计，提示词禁止据此推断对话轮数、长短和工作时长。即使生成私享版，请求里的工具和模型也一律换成代号，本地报告仍显示工具和模型名。云端调用可能产生费用。

AI 按 `--lang` 撰写开场、项目简评、峰值与深夜独白、协作锐评、人格、签文和来年短笺。切换到另一种语言时显示离线文案，切回后恢复原稿。缺少密钥、超时或返回内容不合格时，终端会告警并使用离线模板。`--json` 始终只在本地运行。

## 十幕怎么玩

点击火漆或按右方向键拆封。右上角黑胶唱片开关音乐，旁边的歌名可切换深夜钢琴、星际氛围与轻快 8-bit。三首原声都由 Web Audio 本机合成。点「动效」暂停动画，点太阳切换浅色典藏。电脑可用方向键、滚轮和进度条，手机可滑动翻页。底部播放键每 12 秒自动翻一幕。

| 幕次 | 玩法 |
| --- | --- |
| 01–02 | 拆封后看首尾活跃日和逐日心跳。橘色区间是最长连击，可点击重播。 |
| 03 | 点声浪下的卡片，轮换《三体》、打字年数、公开费率估值与书塔。 |
| 04 | 点选项目行星查看活跃天、会话、提交、语言和用量占比。每组六颗，左右按钮可遍历全部项目。 |
| 05 | 悬停或点按语言，看文件变更占比与增删行数，再看季度主力项目。 |
| 06 | 点选有颜色的日历格，查看当日 Token、主力工具和相对年度峰值的强度。 |
| 07–08 | 轻点时钟放慢雨幕，查看深夜占比。点按或悬停雷达顶点查看计分依据。 |
| 09 | 按用量查看搭档，点击金色勋章揭晓解锁记录。 |
| 10 | 长按 1.2 秒或直接揭晓。点空白处放烟花，摇签、切换主打项目、导出 1200 × 1800 PNG，或重播。 |

![虚构数据演示的勋章墙](docs/preview-medals.png)

![虚构数据演示的运势签和海报](docs/preview-finale.png)

## 分享前先看这段

**默认 HTML 和 JSON 含真实项目目录名。** 页面「脱敏」会同步替换屏幕和 PNG 上的项目名，适合录屏。拿到原始 HTML 的人仍可读取原名。要分享文件，请生成时加 **`--anonymize`**，这样原名不会进入输出文件，页面也不能切回原名。分享前再核对日期、模型名和工具清单。

程序在本地提取计数、时间和工作目录等元数据，不解码提示词、对话正文或代码片段。路径和会话标识只用于本机归因。会话标题和提交标题只输出白名单工程词的出现次数。仓库分析调用本机 Git 读取提交摘要和行数统计，不打开源码正文，不访问远程仓库。报告没有埋点、网络字体或外部脚本。

## 命令行选项

| 参数 | 作用 |
| --- | --- |
| `--ai` | 为 HTML 报告开启 AI 深度撰稿 |
| `--ai-base-url URL` | 指定接口根地址，含 `/v1` |
| `--ai-model MODEL` | 指定撰稿模型 |
| `--demo` | 仅使用可复现的虚构数据。 |
| `--year YYYY` 或 `--year all` | 默认本地当年。合并多年时，热力图展示峰值所在年，季度迁徙展示最近有记录的一年。 |
| `--repos DIR` | 在指定目录下额外查找 Git 仓库，可重复。不传时只跟随会话目录。 |
| `--include-dir DIR` | 添加本地日志目录，可重复。 |
| `--anonymize` | 从 HTML、JSON 中移除真实项目名。 |
| `--lang en` 或 `--lang zh` | 强制英文或中文。默认依次读取 `LC_ALL`、`LANG` 和系统区域设置，以 `zh` 开头时用中文，否则用英文。 |
| `--theme dark` 或 `--theme light` | 默认分幕剧场或浅色典藏。 |
| `--view story` 或 `--view card` | 默认从信封开始，也可直达海报。 |
| `--out FILE` | 指定输出文件，已有同名文件会被覆盖。默认保存在临时目录。 |
| `--no-open` | 只保存，不启动浏览器。 |
| `--json` | 打印汇总 JSON。配合输出参数可同时保存。 |

可用 `TOKEN_WRAPPED_HOME` 指定独立的本地用户目录。默认扫描会识别 `CODEX_HOME`、`CLAUDE_CONFIG_DIR`、XDG 配置与数据目录、Windows AppData 和 macOS Application Support。

## 工具记录怎么读

| 来源 | 统计依据 |
| --- | --- |
| Codex CLI | 会话、归档及 provider-switcher 备份，含 Orca 托管及后台任务。 |
| Claude Code、Gemini CLI | 助手流式用量或 Gemini JSON、JSONL 计数，区分缓存和思考用量。 |
| Antigravity | 桌面端、CLI、Insiders 和 Orca 托管的 SQLite 步骤元数据。相同步骤只算一次。 |
| Orca | 已完成轮次的日期和会话，底层模型用量保留在原生工具。 |
| WorkBuddy、CodeBuddy | 逐条消息和函数调用用量，输入已包含缓存命中。上下文占用快照不累加。 |
| Qoder、QoderCLI | 桌面版 SQLite 按会话和轮次去重。Qoder 会话没有正数轮次总量时，才补入项目日志中的助手用量与明确记录的 `compactUsage` 压缩用量。没有输入输出明细的部分单列为 `unclassifiedTokens`。 |
| OpenCode | 本地消息或 SQLite 步骤，有完成步骤时优先使用步骤。 |
| Cursor、Cline、Roo Code | Cursor 的用量 CSV 可放在 `~/.cursor/usage` 或额外日志目录。Cline 和 Roo 读取支持的编辑器任务元数据。 |
| 其他本机痕迹 | 探测 GitHub Copilot、Trae、Windsurf、Kiro、Aider、Cherry Studio、DeepSeek、豆包、ChatGPT、Claude、Continue、Zed 等常见目录，有支持的会话头时读取活动日期。 |

### 压缩归档和统计口径

所有 JSONL 入口（含 `--include-dir`）都支持 `.jsonl` 与 `.jsonl.zst`，逐文件流式读取、逐行提取所需字段。优先使用 [Node 内置 Zstd](https://nodejs.org/api/zlib.html#zlibcreatezstddecompressoptions)（22.15+ 或 24+，以实际接口为准），再依次探测 `zstd -dc`、Python 的 `compression.zstd` 或 `zstandard`。没有外部工具也能运行。随附的纯 JS 解码器改编自 [MIT 授权的 fzstd](https://github.com/101arrowz/fzstd)，支持窗口不超过 128 MiB 的普通无字典帧，跳过可选校验和。遇到解码错误会终止扫描并提示。

Codex 按响应 ID 跨文件去重。匹配的 `token_count` 镜像和未变化的累计计数不重复累加。旧日志优先取 `last_token_usage`，缺失时才用累计值差分，计数重置后重新起算。旧记录按时间戳和分项用量识别副本。新输入扣除缓存读写，输出已经包含推理用量。缺少逐次日期的线程累计数、仅表示上下文占用的快照不计入。

有会话但没有独立用量时，展示会话数和活跃天数。只有目录痕迹的工具单列在底部，不能据此认定当年用过。海报最多展示十个有活动记录的工具。纯云端、已删除、不透明存储和未识别的格式都可能留下缺口。

## 数字怎么算

- **项目归因**取最近的本地 Git 仓库，或有常见项目标记文件的目录。失效或无法确认的关联不硬分。占比分母是全部已测 Token。季度与峰值日先看已关联的用量，用量相同时按仓库提交数选。项目活跃日合并会话和 Git 日期。
- **仓库活动**按提交者时间统计本地各引用可达提交，含协作者。增删行来自 numstat，不计二进制行数。按已知后缀计算文件变更次数，含 Markdown。重命名计一次删除和一次新增。
- **时间与雷达**按本地日历和正用量记录统计，峰值相同时取较早日期。深夜指 00:00 至 04:59。雷达五轴分别以 6 个模型、连续 30 天、活跃日均 120 条记录、40% 深夜占比、8 种语言为满刻度，用来描述习惯。
- **趣味换算**按 90 万字约 135 万 Token、每分钟 60 字、每年 365 天、每本厚书 10 万 Token 计算。瑞幸每杯 2 美元、MacBook 每台 1,299 美元均为比喻用的假设价格。估值只含已知费率，不能当作账单。
- **当日主力**按工具当天 Token 总量选取。峰值的 10% 和 50% 为活跃与炽热分界。最晚时刻并列取较晚日期。雷达留出内圈供阅读，数字仍按原分数显示。
- **参考估值**按[固定费率表](src/stats.mjs)对新输入、输出、缓存读取和写入分别计价，未知模型及未拆分总量不计价。实际订阅费用和长上下文价格会有差别。可查阅 [OpenAI](https://developers.openai.com/api/docs/pricing/)、[Anthropic](https://platform.claude.com/docs/en/about-claude/pricing)、[Google](https://ai.google.dev/gemini-api/docs/pricing) 和 [DeepSeek](https://api-docs.deepseek.com/quick_start/pricing) 的定价页。

运行 `node --test` 验证扫描、项目归因、脱敏、命令行及报告输出。浏览器测试使用本机模拟接口和已安装的 Chrome、Chromium 或 Edge，非标准安装路径可用 `CHROME_PATH` 指定。提交问题时请用虚构样例。

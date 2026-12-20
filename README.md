<div align="center">

# DrawOffer MCP Server

**让 Claude、Cursor 等 AI 工具读取和管理你在 DrawOffer 职绘里的简历、岗位、投递进度、面试复盘、资料集与长期求职记忆**

<p>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-3f6fd8?style=flat-square"></a>
  <a href="https://www.drawoffer.com"><img alt="DrawOffer 职绘" src="https://img.shields.io/badge/在线体验-drawoffer.com-3f6fd8?style=flat-square"></a>
</p>

<p>
  <a href="https://www.drawoffer.com"><strong>在线体验</strong></a> ·
  <a href="#快速开始">快速开始</a> ·
  <a href="#工具一览">工具一览</a> ·
  <a href="#resources-与-prompts">Resources & Prompts</a> ·
  <a href="./README.en.md">English</a>
</p>

</div>

---

[DrawOffer 职绘](https://www.drawoffer.com) 是一个 AI 求职搭档：AI 改简历、按岗位 JD 调整简历、求职进度管理、AI 模拟面试、真实面试复盘与长期求职记忆。这个 MCP Server 让你在常用的 AI 工具里直接读取和操作你的 DrawOffer 数据：

- 「读一下我的后端简历，对照我保存的字节岗位 JD 帮我改项目经历」
- 「看看我明天那场面试的准备笔记和过往薄弱点，帮我预测追问链」
- 「把这家公司的投递推进到技术一面，并写上备注」
- 「巡检一下我所有进行中的投递记录和最近模拟面试的短板」

它在你的本地运行，使用你自己的 API Key 调用 DrawOffer 开放接口（`/api/open/v1`），只能访问你自己的数据。

## 快速开始

### 1. 创建 API Key

登录 [DrawOffer](https://www.drawoffer.com)，打开 **账号 → API Key**，点击「创建 Key」：

- **只读**（推荐）：读取简历、岗位、投递记录、面试复盘、资料集、模拟面试与长期记忆。
- **读写**：还能新增岗位、新建/更新投递记录以及推进求职阶段。

Key 以 `dok_` 开头，只在创建时完整显示一次，请妥善保存。

> **与 CLI 共享凭据**：如果你已通过 [drawoffer-cli](https://github.com/DrawOffer/drawoffer-cli) 运行过 `drawoffer auth login`，MCP Server 会自动读取 `~/.config/drawoffer/config.json`，无需在每个 AI 客户端里重复填写 `DRAWOFFER_API_KEY`。

### 2. 配置 AI 工具

需要 Node.js 18 或更高版本。

**Claude Code**

```bash
claude mcp add drawoffer --env DRAWOFFER_API_KEY=dok_你的Key -- npx -y drawoffer-mcp
```

**Claude Desktop、Cursor 等**：在 MCP 配置文件（Claude Desktop 为 `claude_desktop_config.json`，Cursor 为 `~/.cursor/mcp.json`）中加入：

```json
{
  "mcpServers": {
    "drawoffer": {
      "command": "npx",
      "args": ["-y", "drawoffer-mcp"],
      "env": { "DRAWOFFER_API_KEY": "dok_你的Key" }
    }
  }
}
```

## 工具一览（40 个）

| 模块 | 只读工具（`read`） | 读写工具（`read_write`） |
|---|---|---|
| **简历** | `list_resumes`、`get_resume` | `copy_resume`、`set_default_resume`、`update_resume_title` |
| **岗位与匹配** | `list_jobs`、`get_job`、`get_job_match` | `create_job`、`update_job`、`delete_job` |
| **投递与总览** | `get_career_overview`、`list_applications`、`get_application` | `create_application`、`update_application`、`add_application_stage`、`terminate_application`、`reopen_application`、`undo_application_stage` |
| **真实面试** | `list_interviews`、`get_interview` | `create_interview`、`update_interview`、`complete_interview`、`cancel_interview` |
| **个人资料集** | `list_dataset_folders`、`list_datasets`、`get_dataset` | `update_dataset_text` |
| **模拟面试** | `list_mock_interviews`、`get_mock_interview` | *(消耗积分的发起接口不通过 MCP 开放)* |
| **社区面经库** | `list_interview_notes`、`list_favorite_interview_notes`、`get_interview_note` | *(只读检索与查看)* |
| **长期记忆** | `get_memory_overview`、`get_memory_atlas`、`list_memory_constraints` | `create_memory_constraint`、`delete_memory_constraint` |

会消耗积分的 AI 生成接口（在线改简历、发起模拟面试、生成复盘）不通过 MCP 开放，请在 [DrawOffer](https://www.drawoffer.com) 中使用。

## Resources 与 Prompts

**Resources**
- `drawoffer://resumes` — 简历列表（JSON）
- `drawoffer://resumes/{resume_id}` — 单份简历 Markdown 正文
- `drawoffer://applications` — 当前进行中的投递记录
- `drawoffer://memory/overview` — 长期求职记忆概览

**Prompts（内置工作流模板）**
- `tailor-resume-for-job` — 按岗位 JD 诊断并提出逐条待确认改写建议
- `prepare-interview` — 结合简历、JD、过往复盘与薄弱点准备面试
- `review-job-pipeline` — 每周求职进度与短板巡检

## 配置项

| 配置方式 | 说明 |
|---|---|
| `DRAWOFFER_API_KEY` | 环境变量优先；未设置时自动读取 `~/.config/drawoffer/config.json` |
| `DRAWOFFER_BASE_URL` | 选填，默认 `https://www.drawoffer.com` |

## 开发与测试

```bash
git clone https://github.com/DrawOffer/drawoffer-mcp.git
cd drawoffer-mcp
npm install
npm test
DRAWOFFER_API_KEY=dok_你的Key node src/index.js
```

## 更多 DrawOffer 开源项目

- [drawoffer-cli](https://github.com/DrawOffer/drawoffer-cli)：DrawOffer 职绘命令行工具（支持人类可读表格与 `--json`）
- [drawoffer-skills](https://github.com/DrawOffer/drawoffer-skills)：15 个简历与求职 Agent Skills
- [drawoffer-prompts](https://github.com/DrawOffer/drawoffer-prompts)：复制即用的求职提示词
- [drawoffer-chinese-resume-templates](https://github.com/DrawOffer/drawoffer-chinese-resume-templates)：57 套中文简历模板

## 许可证

[MIT](./LICENSE) © 2026 DrawOffer

<div align="center">

# DrawOffer MCP Server

**Connect Claude, Cursor, and other AI tools to your DrawOffer resumes, jobs, applications, interview reviews, datasets, mock interviews, and career memory**

<p>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/License-MIT-3f6fd8?style=flat-square"></a>
  <a href="https://www.drawoffer.com"><img alt="DrawOffer" src="https://img.shields.io/badge/Website-drawoffer.com-3f6fd8?style=flat-square"></a>
</p>

<p>
  <a href="https://www.drawoffer.com"><strong>Website</strong></a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#tools">Tools</a> ·
  <a href="./README.md">中文</a>
</p>

</div>

---

Runs locally over `stdio` and calls the DrawOffer Open API (`/api/open/v1`) with your personal API key (`dok_...`). If you already signed in with [drawoffer-cli](https://github.com/DrawOffer/drawoffer-cli) (`drawoffer auth login`), the MCP server automatically reuses `~/.config/drawoffer/config.json`.

## Quick Start

```bash
claude mcp add drawoffer --env DRAWOFFER_API_KEY=dok_your_key -- npx -y drawoffer-mcp
```

## Tools (17)

- **Resumes**: `list_resumes`, `get_resume`
- **Jobs**: `list_jobs`, `get_job`, `create_job` *(read_write)*
- **Applications**: `list_applications`, `get_application`, `create_application` *(read_write)*, `update_application` *(read_write)*, `add_application_stage` *(read_write)*
- **Interviews**: `list_interviews`, `get_interview`
- **Datasets**: `list_datasets`, `get_dataset`
- **Mock Interviews (read-only)**: `list_mock_interviews`, `get_mock_interview`
- **Career Memory (read-only)**: `get_memory_overview`

Also exposes MCP **Resources** (`drawoffer://resumes`, `drawoffer://resumes/{resume_id}`, `drawoffer://applications`, `drawoffer://memory/overview`) and **Prompts** (`tailor-resume-for-job`, `prepare-interview`, `review-job-pipeline`).

## Related Projects

- [drawoffer-cli](https://github.com/DrawOffer/drawoffer-cli)
- [drawoffer-skills](https://github.com/DrawOffer/drawoffer-skills)
- [drawoffer-chinese-resume-templates](https://github.com/DrawOffer/drawoffer-chinese-resume-templates)

## License

[MIT](./LICENSE) © 2026 DrawOffer

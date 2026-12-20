import { ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";

export function registerResources(server, client) {
  server.registerResource(
    "resumes",
    "drawoffer://resumes",
    {
      title: "简历列表",
      description: "当前 DrawOffer 账号里的全部简历摘要（JSON）。",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(await client.listResumes(), null, 2) }],
    }),
  );

  server.registerResource(
    "resume-detail",
    new ResourceTemplate("drawoffer://resumes/{resume_id}", {
      list: async () => {
        const { items = [] } = await client.listResumes();
        return {
          resources: items.map((item) => ({
            uri: `drawoffer://resumes/${item.id}`,
            name: item.title,
            mimeType: "text/markdown",
          })),
        };
      },
    }),
    {
      title: "简历正文（Markdown）",
      description: "按简历 ID 读取完整 Markdown 正文。",
      mimeType: "text/markdown",
    },
    async (uri, { resume_id }) => {
      const resume = await client.getResume(String(resume_id));
      return {
        contents: [{ uri: uri.href, mimeType: "text/markdown", text: resume.content_markdown ?? "" }],
      };
    },
  );

  server.registerResource(
    "applications",
    "drawoffer://applications",
    {
      title: "进行中的投递记录",
      description: "当前 DrawOffer 账号中所有进行中（active）的求职投递记录。",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(await client.listApplications({ scope: "active" }), null, 2),
        },
      ],
    }),
  );

  server.registerResource(
    "memory-overview",
    "drawoffer://memory/overview",
    {
      title: "长期求职记忆概览",
      description: "当前账号沉淀的经历、技能、简历声明与薄弱点记忆概览（只读，不消耗积分）。",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(await client.getMemoryOverview(), null, 2) }],
    }),
  );
}

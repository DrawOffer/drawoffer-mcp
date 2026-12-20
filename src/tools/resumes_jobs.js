import { z } from "zod";

export const id = z.string().regex(/^[1-9][0-9]{0,19}$/, "ID 是正整数字符串");
export const uuid = z.string().regex(/^[0-9a-fA-F-]{36}$/, "ID 是 36 位 UUID 字符串");
export const isoDatetime = z.string().datetime({ offset: true });

export const READ = { readOnlyHint: true, openWorldHint: true };
export const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true };
export const DESTRUCTIVE = { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true };

export function registerResumeAndJobTools(tool, client) {
  tool("list_resumes", {
    title: "列出简历",
    description: "列出当前 DrawOffer 账号里的全部简历（ID、标题、是否默认简历、更新时间）。",
    annotations: READ,
  }, () => client.listResumes());

  tool("get_resume", {
    title: "读取简历",
    description: "读取一份简历的正文（Markdown）。适合用来按岗位改简历、准备面试或写求职信。",
    inputSchema: { resume_id: id.describe("简历 ID，来自 list_resumes") },
    annotations: READ,
  }, ({ resume_id }) => client.getResume(resume_id));

  tool("copy_resume", {
    title: "复制简历",
    description: "复制一份现有简历作为新版本（例如为某个岗位定制简历前先建副本）。需要读写权限 Key。",
    inputSchema: {
      resume_id: id.describe("源简历 ID"),
      title: z.string().min(1).max(200).optional().describe("新简历标题（不填则自动加「- 副本」）"),
    },
    annotations: WRITE,
  }, ({ resume_id, title }) => client.copyResume(resume_id, title ? { title } : {}));

  tool("set_default_resume", {
    title: "设为默认简历",
    description: "将指定简历设为账号默认简历。需要读写权限 Key。",
    inputSchema: { resume_id: id.describe("简历 ID") },
    annotations: WRITE,
  }, ({ resume_id }) => client.setDefaultResume(resume_id));

  tool("update_resume_title", {
    title: "修改简历标题",
    description: "修改一份简历的标题。需要读写权限 Key。",
    inputSchema: {
      resume_id: id.describe("简历 ID"),
      title: z.string().min(1).max(200).describe("新标题"),
    },
    annotations: WRITE,
  }, ({ resume_id, title }) => client.updateResumeTitle(resume_id, { title }));

  tool("list_jobs", {
    title: "列出岗位",
    description: "列出账号里保存的岗位 JD，支持关键词搜索和分页。",
    inputSchema: {
      keyword: z.string().max(200).optional().describe("按岗位名、公司、城市、描述等搜索"),
      cursor: z.string().max(4096).optional().describe("上一页返回的 next_cursor"),
      limit: z.number().int().min(1).max(100).optional().describe("每页条数，默认 20"),
    },
    annotations: READ,
  }, (args) => client.listJobs(args));

  tool("get_job", {
    title: "读取岗位",
    description: "读取一个岗位的完整 JD、城市、薪资、技能要求和个人备注。",
    inputSchema: { job_id: id.describe("岗位 ID，来自 list_jobs") },
    annotations: READ,
  }, ({ job_id }) => client.getJob(job_id));

  tool("create_job", {
    title: "新增岗位",
    description: "保存一个岗位 JD 并自动生成「待投递」记录。需要读写权限 Key。",
    inputSchema: {
      job_title: z.string().min(1).max(200).describe("岗位名称"),
      company_name: z.string().min(1).max(200).describe("公司名称"),
      description: z.string().max(200000).optional().describe("JD 正文"),
      skills: z.array(z.string().max(100)).max(100).optional().describe("技能关键词"),
      work_city: z.string().max(100).optional().describe("工作城市"),
      salary_text: z.string().max(128).optional().describe("薪资原文"),
      source_url: z.string().url().max(2048).optional().describe("岗位原始链接"),
      notes: z.string().max(16000).optional().describe("个人备注"),
    },
    annotations: WRITE,
  }, (args) => client.createJob(args));

  tool("update_job", {
    title: "更新岗位",
    description: "更新已保存岗位的 JD、城市、薪资、技能关键词或备注。需要读写权限 Key。",
    inputSchema: {
      job_id: id.describe("岗位 ID"),
      job_title: z.string().min(1).max(200).optional(),
      company_name: z.string().min(1).max(200).optional(),
      description: z.string().max(200000).optional(),
      skills: z.array(z.string().max(100)).max(100).optional(),
      work_city: z.string().max(100).optional(),
      salary_text: z.string().max(128).optional(),
      source_url: z.string().url().max(2048).optional(),
      notes: z.string().max(16000).optional(),
    },
    annotations: WRITE,
  }, ({ job_id, ...body }) => client.updateJob(job_id, body));

  tool("delete_job", {
    title: "删除岗位",
    description: "永久删除一个已保存的岗位 JD。需要读写权限 Key，执行前应向用户确认。",
    inputSchema: { job_id: id.describe("岗位 ID") },
    annotations: DESTRUCTIVE,
  }, ({ job_id }) => client.deleteJob(job_id));

  tool("get_job_match", {
    title: "查看简历与岗位匹配报告",
    description: "读取指定简历与指定岗位的匹配分析结果（纯本地计算，不消耗积分）。",
    inputSchema: {
      job_id: id.describe("岗位 ID"),
      resume_id: id.describe("简历 ID"),
    },
    annotations: READ,
  }, ({ job_id, resume_id }) => client.getJobMatch(job_id, resume_id));
}

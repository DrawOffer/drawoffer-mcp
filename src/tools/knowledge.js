import { z } from "zod";
import { DESTRUCTIVE, id, READ, uuid, WRITE } from "./resumes_jobs.js";

export function registerKnowledgeTools(tool, client) {
  // ---- Datasets ----
  tool("list_dataset_folders", {
    title: "列出资料文件夹",
    description: "列出用户在 DrawOffer 个人资料库中的分类文件夹。",
    annotations: READ,
  }, () => client.listDatasetFolders());

  tool("list_datasets", {
    title: "列出个人资料集",
    description: "列出上传到 DrawOffer 资料库的项目文档、笔记、面经等资料。",
    inputSchema: {
      keyword: z.string().max(200).optional(),
      asset_kind: z.enum(["document", "image", "audio", "video"]).optional(),
      parse_status: z.enum(["queued", "processing", "succeeded", "failed"]).optional(),
      limit: z.number().int().min(1).max(200).optional(),
    },
    annotations: READ,
  }, (args) => client.listDatasets(args));

  tool("get_dataset", {
    title: "读取资料正文",
    description: "读取一条个人资料的元数据与解析后的 Markdown 正文。",
    inputSchema: { dataset_id: id.describe("资料 ID") },
    annotations: READ,
  }, ({ dataset_id }) => client.getDataset(dataset_id));

  tool("update_dataset_text", {
    title: "更新文本资料内容",
    description: "覆盖更新一条 MD/TXT 个人资料的正文文本。需要读写权限 Key。",
    inputSchema: {
      dataset_id: id.describe("资料 ID"),
      text: z.string().max(500000).describe("新的 Markdown/纯文本正文"),
    },
    annotations: WRITE,
  }, ({ dataset_id, text }) => client.updateDatasetText(dataset_id, { text }));

  // ---- Mock Interviews ----
  tool("list_mock_interviews", {
    title: "列出模拟面试记录",
    description: "列出账号里的 AI 模拟面试记录、得分与状态（只读，不消耗积分）。",
    inputSchema: {
      status: z.string().max(32).optional(),
      limit: z.number().int().min(1).max(100).optional(),
    },
    annotations: READ,
  }, (args) => client.listMockInterviews(args));

  tool("get_mock_interview", {
    title: "读取模拟面试详情与报告",
    description: "读取一场模拟面试的逐题问答记录与已生成的评估报告（只读，不消耗积分）。",
    inputSchema: { interview_id: uuid.describe("模拟面试公开 ID（UUID）") },
    annotations: READ,
  }, ({ interview_id }) => client.getMockInterview(interview_id));

  // ---- Interview Notes Library ----
  tool("list_interview_notes", {
    title: "搜索社区面经库",
    description: "按关键词、公司、方向、面试轮次搜索 DrawOffer 社区真实面经，用于针对性备面。",
    inputSchema: {
      q: z.string().max(100).optional().describe("关键词搜索"),
      company: z.string().max(100).optional().describe("公司名"),
      direction: z.string().max(32).optional().describe("岗位方向"),
      round: z.array(z.enum(["round_1", "round_2", "round_3", "round_4_plus", "hr", "technical", "comprehensive"])).optional(),
      employment: z.array(z.enum(["campus", "internship", "experienced"])).optional(),
      since: z.enum(["1m", "3m", "6m"]).optional(),
      has_follow_up: z.boolean().optional(),
      sort: z.enum(["latest", "likes"]).optional(),
      cursor: z.string().max(41).optional(),
    },
    annotations: READ,
  }, (args) => client.listInterviewNotes(args));

  tool("list_favorite_interview_notes", {
    title: "列出收藏的面经",
    description: "查看当前账号收藏的社区面经列表。",
    inputSchema: { cursor: z.string().max(6).optional() },
    annotations: READ,
  }, (args) => client.listFavoriteInterviewNotes(args));

  tool("get_interview_note", {
    title: "读取面经详情",
    description: "读取一篇面经的完整题目列表与面试官追问链。",
    inputSchema: { note_id: id.describe("面经 ID") },
    annotations: READ,
  }, ({ note_id }) => client.getInterviewNote(note_id));

  // ---- Career Memory ----
  tool("get_memory_overview", {
    title: "读取长期求职记忆概览",
    description: "读取 DrawOffer 沉淀的长期求职记忆：经历、技能、简历声明、历史薄弱点与目标（零积分）。",
    annotations: READ,
  }, () => client.getMemoryOverview());

  tool("get_memory_atlas", {
    title: "读取知识点掌握图谱",
    description: "读取长期记忆中的知识点图谱：曾被问到的考点与当前掌握深度（零积分）。",
    annotations: READ,
  }, () => client.getMemoryAtlas());

  tool("list_memory_constraints", {
    title: "列出记忆纠偏约束",
    description: "查看用户手动添加的长期记忆纠偏与屏蔽约束。",
    annotations: READ,
  }, () => client.listMemoryConstraints());

  tool("create_memory_constraint", {
    title: "新增记忆纠偏约束",
    description: "为长期求职记忆添加一条纠偏或屏蔽规则（例如禁止提及某主题或纠正结论）。需要读写权限 Key。",
    inputSchema: {
      kind: z.string().min(1).max(32).describe("约束类型，如 forbid_topic / dispute 等"),
      target: z.record(z.string(), z.unknown()).describe("约束目标对象"),
    },
    annotations: WRITE,
  }, (args) => client.createMemoryConstraint(args));

  tool("delete_memory_constraint", {
    title: "删除记忆纠偏约束",
    description: "删除一条已有的长期记忆纠偏约束。需要读写权限 Key。",
    inputSchema: { constraint_id: id.describe("约束 ID") },
    annotations: DESTRUCTIVE,
  }, ({ constraint_id }) => client.deleteMemoryConstraint(constraint_id));
}

import { z } from "zod";
import { id, isoDatetime, READ, WRITE } from "./resumes_jobs.js";

export function registerPipelineTools(tool, client) {
  tool("get_career_overview", {
    title: "读取求职总览统计",
    description: "查看当前求职看板的整体统计数据（进行中投递数、各阶段分布、近期面试等）。",
    annotations: READ,
  }, () => client.getOverview());

  tool("list_applications", {
    title: "列出投递记录",
    description: "列出求职进度：支持按进行中(active)/已归档(archived)/全部(all)和关键词筛选。",
    inputSchema: {
      scope: z.enum(["active", "archived", "all"]).optional().describe("active 进行中（默认）、archived 已归档、all 全部"),
      keyword: z.string().max(200).optional().describe("按公司或岗位名搜索"),
      cursor: z.string().max(4096).optional().describe("分页游标"),
      limit: z.number().int().min(1).max(200).optional().describe("每页条数，默认 50"),
    },
    annotations: READ,
  }, (args) => client.listApplications(args));

  tool("get_application", {
    title: "读取投递记录",
    description: "读取一条投递记录的当前阶段、状态、关联岗位与简历。",
    inputSchema: { application_id: id.describe("投递记录 ID") },
    annotations: READ,
  }, ({ application_id }) => client.getApplication(application_id));

  tool("create_application", {
    title: "新建投递记录",
    description: "为已保存岗位新建投递记录（不填 applied_at 为待投递，填了为筛选中）。需要读写权限 Key。",
    inputSchema: {
      job_description_id: id.describe("岗位 ID"),
      resume_id: id.optional().describe("关联简历 ID"),
      applied_at: isoDatetime.optional().describe("投递时间（ISO 8601 且带时区）"),
      notes: z.string().max(16000).optional().describe("备注"),
    },
    annotations: WRITE,
  }, (args) => client.createApplication(args));

  tool("update_application", {
    title: "更新投递记录",
    description: "更新投递记录的关联简历、投递时间、渠道、备注或收藏状态。需要读写权限 Key。",
    inputSchema: {
      application_id: id.describe("投递记录 ID"),
      resume_id: id.optional(),
      applied_at: isoDatetime.optional(),
      applied_channel: z.string().max(100).optional(),
      notes: z.string().max(16000).optional(),
      is_favorite: z.boolean().optional(),
    },
    annotations: WRITE,
  }, ({ application_id, ...body }) => client.updateApplication(application_id, body));

  tool("add_application_stage", {
    title: "推进求职阶段",
    description: "为投递记录新增/推进到下一阶段（笔试、一面、二面、HR、OC、Offer 等）。需要读写权限 Key。",
    inputSchema: {
      application_id: id.describe("投递记录 ID"),
      stage_type: z.enum(["screening", "assessment", "written_test", "ai_interview", "interview", "hr", "oc", "offer"]),
      stage_label: z.string().max(100).optional().describe("阶段名称（interview 时必填）"),
      interview_round_no: z.number().int().min(1).max(65535).optional(),
      applied_at: isoDatetime.optional(),
      applied_channel: z.string().max(100).optional(),
      resume_id: id.optional(),
      notes: z.string().max(16000).optional(),
    },
    annotations: WRITE,
  }, ({ application_id, ...body }) => client.addApplicationStage(application_id, body));

  tool("terminate_application", {
    title: "终止或归档投递",
    description: "将一条进行中的投递标记为已终止/归档（如未通过、主动放弃、拒 Offer 等）。需要读写权限 Key。",
    inputSchema: {
      application_id: id.describe("投递记录 ID"),
      reason: z.enum(["company_rejected", "user_withdrew", "offer_declined", "completed", "other"]).describe("终止原因"),
      applied_at: isoDatetime.optional(),
    },
    annotations: WRITE,
  }, ({ application_id, ...body }) => client.terminateApplication(application_id, body));

  tool("reopen_application", {
    title: "重新打开投递",
    description: "将已终止/归档的投递重新恢复为进行中。需要读写权限 Key。",
    inputSchema: { application_id: id.describe("投递记录 ID") },
    annotations: WRITE,
  }, ({ application_id }) => client.reopenApplication(application_id));

  tool("undo_application_stage", {
    title: "撤销上一求职阶段",
    description: "撤销最近一次阶段推进，恢复到上一阶段。需要读写权限 Key。",
    inputSchema: { application_id: id.describe("投递记录 ID") },
    annotations: WRITE,
  }, ({ application_id }) => client.undoApplicationStage(application_id));

  // ---- Interviews ----
  tool("list_interviews", {
    title: "列出面试排期与记录",
    description: "列出真实面试排期和历史面试记录，支持按投递 ID、状态和时间范围筛选。",
    inputSchema: {
      application_id: id.optional(),
      status: z.enum(["scheduled", "completed", "cancelled"]).optional(),
      start_at: isoDatetime.optional(),
      end_at: isoDatetime.optional(),
      cursor: z.string().max(4096).optional(),
      limit: z.number().int().min(1).max(200).optional(),
    },
    annotations: READ,
  }, (args) => client.listInterviews(args));

  tool("get_interview", {
    title: "读取面试详情与复盘",
    description: "读取单场面试的排期、准备笔记、面试题、准备清单、复盘总结与 AI 复盘报告。",
    inputSchema: { session_id: id.describe("面试场次 ID") },
    annotations: READ,
  }, ({ session_id }) => client.getInterview(session_id));

  tool("create_interview", {
    title: "新建面试排期",
    description: "为一条投递记录新建面试排期（含时间、方式、会议链接与准备笔记）。需要读写权限 Key。",
    inputSchema: {
      application_id: id.describe("投递记录 ID"),
      stage_type: z.enum(["interview", "hr", "offer", "other"]).optional(),
      round_no: z.number().int().min(1).max(65535).optional(),
      stage_label: z.string().min(1).max(100).describe("场次名称，如「技术一面」"),
      start_at: isoDatetime.describe("开始时间（ISO 8601 且带时区）"),
      end_at: isoDatetime.describe("结束时间（ISO 8601 且带时区）"),
      timezone: z.string().max(64).optional().describe("时区，默认 Asia/Shanghai"),
      mode: z.enum(["video", "onsite", "phone", "other"]).optional(),
      meeting_url: z.string().max(2048).optional(),
      location: z.string().max(500).optional(),
      interviewer_name: z.string().max(100).optional(),
      interviewer_title: z.string().max(100).optional(),
      preparation_note: z.string().max(64000).optional(),
    },
    annotations: WRITE,
  }, ({ application_id, ...body }) => client.createInterview(application_id, body));

  tool("update_interview", {
    title: "更新面试笔记与复盘内容",
    description: "更新单场面试的准备笔记、面试题记录、复盘总结、改进建议、地点或会议链接。需要读写权限 Key。",
    inputSchema: {
      session_id: id.describe("面试场次 ID"),
      mode: z.enum(["video", "onsite", "phone", "other"]).optional(),
      meeting_url: z.string().max(2048).optional(),
      location: z.string().max(500).optional(),
      interviewer_name: z.string().max(100).optional(),
      interviewer_title: z.string().max(100).optional(),
      preparation_note: z.string().max(64000).optional(),
      questions_markdown: z.string().max(200000).optional(),
      review_summary: z.string().max(200000).optional(),
      improvement_markdown: z.string().max(200000).optional(),
    },
    annotations: WRITE,
  }, ({ session_id, ...body }) => client.updateInterview(session_id, body));

  tool("complete_interview", {
    title: "标记面试完成",
    description: "将已排期的面试标记为已完成，并可记录本轮结果与复盘笔记。需要读写权限 Key。",
    inputSchema: {
      session_id: id.describe("面试场次 ID"),
      round_result: z.enum(["pending", "passed", "rejected"]).optional(),
      questions_markdown: z.string().max(200000).optional(),
      review_summary: z.string().max(200000).optional(),
      improvement_markdown: z.string().max(200000).optional(),
    },
    annotations: WRITE,
  }, ({ session_id, ...body }) => client.completeInterview(session_id, body));

  tool("cancel_interview", {
    title: "取消面试排期",
    description: "取消一场已排期的面试，可选填写取消原因。需要读写权限 Key。",
    inputSchema: {
      session_id: id.describe("面试场次 ID"),
      reason: z.string().max(500).optional(),
    },
    annotations: WRITE,
  }, ({ session_id, ...body }) => client.cancelInterview(session_id, body));
}

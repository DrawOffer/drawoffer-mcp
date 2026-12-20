import { z } from "zod";

export function registerPrompts(server) {
  server.registerPrompt(
    "tailor-resume-for-job",
    {
      title: "按岗位 JD 诊断并改简历",
      description: "读取指定简历与岗位 JD，基于真实经历输出匹配诊断和逐条待确认的改写建议（不编造事实）。",
      argsSchema: {
        resume_id: z.string().optional().describe("简历 ID（不填时先调用 list_resumes 选择）"),
        job_id: z.string().optional().describe("岗位 ID（不填时先调用 list_jobs 选择）"),
      },
    },
    ({ resume_id, job_id }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              "请帮我对照目标岗位 JD 诊断并优化我的 DrawOffer 简历：",
              resume_id ? `- 请先调用 get_resume(resume_id="${resume_id}") 读取简历正文。` : "- 请先调用 list_resumes 列出我的简历，选择默认或最相关的一份并用 get_resume 读取。",
              job_id ? `- 请调用 get_job(job_id="${job_id}") 读取目标岗位完整 JD。` : "- 请调用 list_jobs 列出已保存岗位，向我确认或选择最相关的岗位并用 get_job 读取。",
              "- 如有需要，可调用 list_datasets 补充查阅相关项目资料。",
              "- 严格基于已有事实，不编造数字、职责或经历；先给 3–5 条按影响排序的诊断发现，再给出逐条附原文位置与理由的待确认改写建议。",
            ].join("\n"),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "prepare-interview",
    {
      title: "针对性面试准备",
      description: "结合即将到来的面试、关联简历、岗位 JD、过往复盘与长期记忆薄弱点，生成高频追问链与回答骨架。",
      argsSchema: {
        interview_id: z.string().optional().describe("面试排期 ID（不填时先调用 list_interviews 查找最近一场）"),
      },
    },
    ({ interview_id }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              "请结合我在 DrawOffer 中的真实求职数据帮我准备面试：",
              interview_id ? `- 先调用 get_interview(session_id="${interview_id}") 读取这场面试的排期与准备笔记。` : "- 先调用 list_interviews 查找我最近的一场面试并用 get_interview 读取详情。",
              "- 同步拉取关联简历（get_resume）、岗位 JD（get_job）、近期模拟面试（list_mock_interviews）和长期求职记忆（get_memory_overview）。",
              "- 输出：1）岗位核心考察点与我的证据映射；2）最容易被深挖追问的 3 个位置及追问链；3）结合过往薄弱点的 STAR 回答骨架与反问清单。",
            ].join("\n"),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    "review-job-pipeline",
    {
      title: "每周求职进度巡检",
      description: "梳理所有进行中的投递记录、近期面试排期与长期记忆薄弱点，给出本周行动优先级。",
    },
    () => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text: [
              "请帮我做一次 DrawOffer 求职进度巡检：",
              "1. 调用 list_applications(scope=\"active\") 查看所有进行中的投递记录；",
              "2. 调用 list_interviews 查看近期面试排期与已完成待复盘的场次；",
              "3. 调用 get_memory_overview 查看当前暴露的高频知识或项目薄弱点；",
              "4. 按紧急程度总结：本周重点准备的面试、需要跟进的投递、以及最值得优先补强的 3 个短板。",
            ].join("\n"),
          },
        },
      ],
    }),
  );
}

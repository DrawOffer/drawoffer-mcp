// HTTP client for the DrawOffer Open API (/api/open/v1). The API key only travels in the
// Authorization header and is never logged or echoed back in error messages.

export const DEFAULT_BASE_URL = "https://www.drawoffer.com";

const ERROR_MESSAGES = {
  API_KEY_INVALID: "API Key 无效、已删除，或账号已停用。请在 DrawOffer 账号页重新创建 Key，并更新 DRAWOFFER_API_KEY 或重新运行 drawoffer auth login。",
  API_KEY_SCOPE_DENIED: "这把 API Key 是只读的，不能执行写入操作。如需写入，请在 DrawOffer 账号页创建一把「读写」Key。",
  API_KEY_RATE_LIMITED: "请求太频繁（每把 Key 每分钟最多 60 次），请稍后再试。",
  NOT_FOUND: "没有找到这条记录，或它不属于当前账号。",
  INVALID_QUERY: "查询参数格式不正确，请检查时间或分页游标参数。",
  INVALID_APPLICATION: "投递记录参数不正确，请检查字段值与时区格式。",
  INVALID_STAGE: "求职阶段参数不正确，例如面试阶段需要提供 stage_label。",
  INVALID_INTERVIEW: "面试排期参数不正确，请检查起止时间、时区与阶段字段。",
  INVALID_CONSTRAINT: "记忆约束参数不正确，请检查 kind 与 target 格式。",
  AUTH_SERVICE_UNAVAILABLE: "DrawOffer 鉴权服务暂时不可用，请稍后再试。",
};

export class DrawOfferError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function createClient({ apiKey, baseUrl = DEFAULT_BASE_URL, fetchImpl = globalThis.fetch } = {}) {
  if (!apiKey || !apiKey.startsWith("dok_")) {
    throw new DrawOfferError(
      0,
      "API_KEY_MISSING",
      "缺少 DrawOffer API Key。请在 DrawOffer 账号页创建 Key，通过环境变量 DRAWOFFER_API_KEY 传入，或使用 drawoffer auth login 保存本地配置。",
    );
  }
  const root = baseUrl.replace(/\/+$/, "") + "/api/open/v1";

  async function request(method, path, { query, body } = {}) {
    const url = new URL(root + path);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value === undefined || value === null || value === "") continue;
      if (Array.isArray(value)) {
        for (const item of value) url.searchParams.append(key, String(item));
      } else {
        url.searchParams.set(key, String(value));
      }
    }
    let response;
    try {
      response = await fetchImpl(url, {
        method,
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (error) {
      throw new DrawOfferError(0, "NETWORK_ERROR", `无法连接 ${new URL(root).origin}：${error?.message ?? "网络错误"}`);
    }
    if (response.status === 204) return { ok: true };
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const code = typeof data?.error === "string" ? data.error : `HTTP_${response.status}`;
      let message = ERROR_MESSAGES[code] ?? `DrawOffer 返回错误 ${response.status}（${code}）。`;
      if (code === "API_KEY_RATE_LIMITED" && response.headers.get("retry-after")) {
        message += `建议 ${response.headers.get("retry-after")} 秒后重试。`;
      }
      throw new DrawOfferError(response.status, code, message);
    }
    return data;
  }

  const id = (value) => encodeURIComponent(String(value));
  return {
    // Resumes
    listResumes: () => request("GET", "/resumes"),
    getResume: (resumeId) => request("GET", `/resumes/${id(resumeId)}`),
    copyResume: (resumeId, body = {}) => request("POST", `/resumes/${id(resumeId)}/copy`, { body }),
    setDefaultResume: (resumeId) => request("PUT", `/resumes/${id(resumeId)}/default`),
    updateResumeTitle: (resumeId, body) => request("PATCH", `/resumes/${id(resumeId)}`, { body }),
    // Jobs & Match
    listJobs: (query) => request("GET", "/jobs", { query }),
    getJob: (jobId) => request("GET", `/jobs/${id(jobId)}`),
    createJob: (body) => request("POST", "/jobs", { body }),
    updateJob: (jobId, body) => request("PATCH", `/jobs/${id(jobId)}`, { body }),
    deleteJob: (jobId) => request("DELETE", `/jobs/${id(jobId)}`),
    getJobMatch: (jobId, resumeId) => request("GET", `/jobs/${id(jobId)}/match`, { query: { resume_id: resumeId } }),
    // Overview & Applications
    getOverview: () => request("GET", "/overview"),
    listApplications: (query) => request("GET", "/applications", { query }),
    getApplication: (applicationId) => request("GET", `/applications/${id(applicationId)}`),
    createApplication: (body) => request("POST", "/applications", { body }),
    updateApplication: (applicationId, body) => request("PATCH", `/applications/${id(applicationId)}`, { body }),
    addApplicationStage: (applicationId, body) => request("POST", `/applications/${id(applicationId)}/stages`, { body }),
    terminateApplication: (applicationId, body) => request("POST", `/applications/${id(applicationId)}/terminate`, { body }),
    reopenApplication: (applicationId) => request("POST", `/applications/${id(applicationId)}/reopen`),
    undoApplicationStage: (applicationId) => request("POST", `/applications/${id(applicationId)}/undo-stage`),
    // Interviews
    listInterviews: (query) => request("GET", "/interviews", { query }),
    getInterview: (sessionId) => request("GET", `/interviews/${id(sessionId)}`),
    createInterview: (applicationId, body) => request("POST", `/applications/${id(applicationId)}/interviews`, { body }),
    updateInterview: (sessionId, body) => request("PATCH", `/interviews/${id(sessionId)}`, { body }),
    completeInterview: (sessionId, body = {}) => request("POST", `/interviews/${id(sessionId)}/complete`, { body }),
    cancelInterview: (sessionId, body = {}) => request("POST", `/interviews/${id(sessionId)}/cancel`, { body }),
    // Datasets
    listDatasetFolders: () => request("GET", "/datasets/folders"),
    listDatasets: (query) => request("GET", "/datasets", { query }),
    getDataset: (datasetId) => request("GET", `/datasets/${id(datasetId)}`),
    updateDatasetText: (datasetId, body) => request("PUT", `/datasets/${id(datasetId)}/text`, { body }),
    // Mock Interviews
    listMockInterviews: (query) => request("GET", "/mock-interviews", { query }),
    getMockInterview: (interviewId) => request("GET", `/mock-interviews/${id(interviewId)}`),
    // Interview Notes
    listInterviewNotes: (query) => request("GET", "/interview-notes", { query }),
    listFavoriteInterviewNotes: (query) => request("GET", "/interview-notes/favorites", { query }),
    getInterviewNote: (noteId) => request("GET", `/interview-notes/${id(noteId)}`),
    // Career Memory
    getMemoryOverview: () => request("GET", "/memory/overview"),
    getMemoryAtlas: () => request("GET", "/memory/atlas"),
    listMemoryConstraints: () => request("GET", "/memory/constraints"),
    createMemoryConstraint: (body) => request("POST", "/memory/constraints", { body }),
    deleteMemoryConstraint: (constraintId) => request("DELETE", `/memory/constraints/${id(constraintId)}`),
  };
}

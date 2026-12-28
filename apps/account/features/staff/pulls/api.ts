import { apiFetch as request, isRecord } from "@/lib/api-client";

export type PullVerdict = "comment" | "request_changes" | "approve" | "reject";
export type PullState = "open" | "draft" | "closed" | "merged";

export type PullAuthor = {
  login: string;
  avatarUrl: string | null;
};

export type OpenPull = {
  number: number;
  title: string;
  url: string;
  state: PullState;
  author: PullAuthor | null;
  labels: string[];
  createdAt: string;
  updatedAt: string;
};

export type PullFile = {
  path: string;
  previousPath: string | null;
  status: "added" | "modified" | "removed" | "renamed";
  additions: number;
  deletions: number;
  patch: string | null;
};

export type PullCommit = {
  sha: string;
  shortSha: string;
  url: string;
  message: string;
  authorName: string | null;
  authorLogin: string | null;
  avatarUrl: string | null;
  date: string | null;
};

export type PullThreadEntry = {
  id: string;
  kind: "comment" | "review";
  state: string | null;
  author: PullAuthor | null;
  body: string;
  url: string | null;
  createdAt: string;
};

export type PullPresence = {
  name: string;
  slug: string;
  folder: string;
  description: string | null;
  longDescription: string | null;
  category: string | null;
  color: string | null;
  domains: string[];
  authorName: string | null;
  authorGithub: string | null;
  assets: {
    thumbnail: string;
    logo: string;
    icon: string;
  };
};

export type PullDetail = OpenPull & {
  body: string;
  headSha: string;
  headRef: string;
  headRepo: string | null;
  baseRef: string;
  additions: number | null;
  deletions: number | null;
  changedFiles: number;
  presence: PullPresence | null;
  files: PullFile[];
  commits: PullCommit[];
  thread: PullThreadEntry[];
};

export class PullApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, code: string | null) {
    super(code ?? `HTTP_${status}`);
    this.status = status;
    this.code = code;
  }
}

const readJson = async <T>(response: Response): Promise<T> => {
  if (response.ok) return (await response.json()) as T;

  const body: unknown = await response.json().catch(() => null);

  const code = isRecord(body) && typeof body.error === "string" ? body.error : null;
  throw new PullApiError(response.status, code);
};

export const fetchOpenPulls = async (): Promise<OpenPull[]> =>
  (
    await readJson<{
      items: OpenPull[];
    }>(await request("/presence-pulls"))
  ).items;

export const fetchPull = async (number: number): Promise<PullDetail> => readJson<PullDetail>(await request(`/presence-pulls/${number}`));

export const previewPullReview = async (
  number: number,
  input: {
    verdict: PullVerdict;
    message: string;
  }
): Promise<{
  comment: string;
  rewritten: boolean;
}> =>
  readJson<{
    comment: string;
    rewritten: boolean;
  }>(
    await request(`/presence-pulls/${number}/preview`, {
      method: "POST",
      body: JSON.stringify(input)
    })
  );

export const sendPullReview = async (number: number, input: {
  verdict: PullVerdict;
  comment: string;
  headSha: string;
}): Promise<void> => {
  await readJson<unknown>(
    await request(`/presence-pulls/${number}/reviews`, {
      method: "POST",
      body: JSON.stringify(input)
    })
  );
};
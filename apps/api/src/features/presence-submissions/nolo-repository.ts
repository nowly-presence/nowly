import { GithubError, type GithubClient } from "@/shared/github-app";
import { serverEnv } from "@nowly/env/server";
import { presenceSlug, type CreatorDefinition } from "@nowly/presence-creator";
import { z } from "zod";

const HTTP_NOT_FOUND = 404;
const HTTP_UNPROCESSABLE = 422;
const FILE_MODE = "100644";
const PR_LABELS = ["presence", "creator"];

export type TreeEntry = {
  path: string;
  mode: string;
  type: "blob";
  content?: string;
  sha?: string | null;
};

const ShaSchema = z.object({ sha: z.string() });
const RefSchema = z.object({ object: ShaSchema });
const CommitSchema = z.object({ tree: ShaSchema });
const ContentListSchema = z.array(
  z.object({
    path: z.string(),
    type: z.string(),
    sha: z.string().optional()
  })
);
const PullSchema = z.object({
  number: z.number().int(),
  html_url: z.string().url(),
  merged_at: z.string().nullish()
});
const PullListSchema = z.array(PullSchema);
const PullStateSchema = z.object({
  state: z.string(),
  merged_at: z.string().nullish(),
  merge_commit_sha: z.string().nullish()
});
const TreeSchema = z.object({
  truncated: z.boolean().optional(),
  tree: z.array(
    z.object({
      path: z.string(),
      type: z.string(),
      sha: z.string().optional()
    })
  )
});
const PRESENCE_METADATA = /^(src\/[^/]+\/([^/]+))\/metadata\.json$/;
const GENERATED_FILE = /\.(?:[cm]?js|[cm]?ts|jsx|tsx)$|\/locales\/[^/]+\.json$/i;
const METADATA_FILE = "metadata.json";
const FileSchema = z.object({ content: z.string() });

const decodeBase64 = (value: string): string => Buffer.from(value.replace(/\s/g, ""), "base64").toString("utf8");

const repoPath = (path: string): string => `/repos/${serverEnv.NOLO_REPOSITORY}${path}`;

const encodePath = (path: string): string => path.split("/").map(encodeURIComponent).join("/");

const atRef = (path: string, ref: string): string => repoPath(`/contents/${encodePath(path)}?ref=${encodeURIComponent(ref)}`);

const onBase = (path: string): string => atRef(path, serverEnv.NOLO_BASE_BRANCH);

const plain = (value: string): string => `\`${value.replace(/[`\r\n]/g, " ").trim()}\``;

const notFoundAs =
  <T>(fallback: T) =>
  (error: unknown): T => {
    if (error instanceof GithubError && error.status === HTTP_NOT_FOUND) return fallback;

    throw error;
  };

export type Contributor = {
  name: string;
  discordId: string | null;
};

const credit = ({ name, discordId }: Contributor): string => (discordId ? `${plain(name)} ([Discord](https://discord.com/users/${discordId}))` : plain(name));

export const textEntry = (path: string, content: string): TreeEntry => ({
  path,
  mode: FILE_MODE,
  type: "blob",
  content
});

export const deletedEntry = (path: string): TreeEntry => ({
  path,
  mode: FILE_MODE,
  type: "blob",
  sha: null
});

export const fileExists = (github: GithubClient, path: string): Promise<boolean> => github("GET", onBase(path)).then(() => true, notFoundAs(false));

export const listFolderFiles = (github: GithubClient, path: string, ref?: string): Promise<string[]> =>
  github("GET", ref ? atRef(path, ref) : onBase(path)).then(
    (body) =>
      ContentListSchema.parse(body)
        .filter((item) => item.type === "file")
        .map((item) => item.path),
    notFoundAs<string[]>([])
  );

export const folderTreeSha = (github: GithubClient, folder: string, ref: string): Promise<string | null> =>
  github("GET", atRef(folder.slice(0, folder.lastIndexOf("/")), ref)).then(
    (body) => ContentListSchema.parse(body).find((item) => item.type === "dir" && item.path === folder)?.sha ?? null,
    notFoundAs(null)
  );

export const baseCommitSha = async (github: GithubClient): Promise<string> =>
  RefSchema.parse(await github("GET", repoPath(`/git/ref/heads/${encodePath(serverEnv.NOLO_BASE_BRANCH)}`))).object.sha;

export const presenceCodeFiles = async (github: GithubClient, folder: string, ref: string): Promise<Record<string, string> | null> => {
  const commit = ref === serverEnv.NOLO_BASE_BRANCH ? RefSchema.parse(await github("GET", repoPath(`/git/ref/heads/${encodePath(ref)}`))).object.sha : ref;
  const treeSha = CommitSchema.parse(await github("GET", repoPath(`/git/commits/${encodePath(commit)}`))).tree.sha;
  const tree = TreeSchema.parse(await github("GET", repoPath(`/git/trees/${treeSha}?recursive=1`)));

  if (tree.truncated) throw new Error("The presence code tree is incomplete.");

  const prefix = `${folder}/`;
  const entries = tree.tree.filter((entry) => entry.type === "blob" && entry.path.startsWith(prefix) && GENERATED_FILE.test(entry.path));

  const exists = tree.tree.some((entry) => entry.type === "tree" && entry.path === folder) || entries.length > 0;

  if (!exists) return null;

  return Object.fromEntries(
    entries.map((entry) => [
      entry.path.slice(prefix.length),
      entry.sha ?? ""
    ])
  );
};

export const baseContributors = async (github: GithubClient, folder: string): Promise<unknown[]> => {
  const file = await github("GET", onBase(`${folder}/${METADATA_FILE}`)).then((body) => FileSchema.parse(body), notFoundAs(null));

  if (!file) return [];

  try {
    const { contributors } = JSON.parse(decodeBase64(file.content)) as {
      contributors?: unknown;
    };
    return Array.isArray(contributors) ? contributors : [];
  } catch {
    return [];
  }
};

export const uploadBlob = async (github: GithubClient, path: string, bytes: Buffer): Promise<TreeEntry> => {
  const blob = ShaSchema.parse(
    await github("POST", repoPath("/git/blobs"), {
      content: bytes.toString("base64"),
      encoding: "base64"
    })
  );
  return {
    path,
    mode: FILE_MODE,
    type: "blob",
    sha: blob.sha
  };
};

export const branchHead = (github: GithubClient, branch: string): Promise<string | null> =>
  github("GET", repoPath(`/git/ref/heads/${encodePath(branch)}`)).then((body) => RefSchema.parse(body).object.sha, notFoundAs(null));

export const commitOnParent = async (github: GithubClient, parentSha: string, tree: TreeEntry[], message: string): Promise<string> => {
  const baseTree = CommitSchema.parse(await github("GET", repoPath(`/git/commits/${encodePath(parentSha)}`))).tree.sha;
  const treeSha = ShaSchema.parse(
    await github("POST", repoPath("/git/trees"), {
      base_tree: baseTree,
      tree
    })
  ).sha;
  return ShaSchema.parse(
    await github("POST", repoPath("/git/commits"), {
      message,
      tree: treeSha,
      parents: [parentSha]
    })
  ).sha;
};

export const commitOnBase = async (github: GithubClient, tree: TreeEntry[], message: string): Promise<string> =>
  commitOnParent(github, await baseCommitSha(github), tree, message);

export const pushBranch = async (github: GithubClient, branch: string, sha: string, exists: boolean): Promise<void> => {
  if (exists) {
    await github("PATCH", repoPath(`/git/refs/heads/${encodePath(branch)}`), {
      sha,
      force: false
    });
    return;
  }

  await github("POST", repoPath("/git/refs"), {
    ref: `refs/heads/${branch}`,
    sha
  });
};

export const pullRequestState = async (github: GithubClient, number: number): Promise<
  | "open"
  | "closed"
  | {
      merged: string;
    }
> => {
  const pull = PullStateSchema.parse(await github("GET", repoPath(`/pulls/${number}`)));

  if (pull.merged_at && pull.merge_commit_sha) return {
    merged: pull.merge_commit_sha
  };

  return pull.state === "open" ? "open" : "closed";
};

export const findReusablePullRequest = async (github: GithubClient, branch: string) => {
  const [owner] = serverEnv.NOLO_REPOSITORY.split("/");
  const head = encodeURIComponent(`${owner}:${branch}`);
  const [open] = PullListSchema.parse(await github("GET", repoPath(`/pulls?state=open&head=${head}`)));

  if (open) return open;

  const [closed] = PullListSchema.parse(await github("GET", repoPath(`/pulls?state=closed&head=${head}&sort=created&direction=desc&per_page=1`)));

  if (!closed || closed.merged_at) return null;

  const reopened = await github("PATCH", repoPath(`/pulls/${closed.number}`), { state: "open" }).then(
    () => true,
    () => false
  );
  return reopened ? closed : null;
};

export const refreshPullRequest = async (github: GithubClient, number: number, input: {
  title: string;
  body: string;
}): Promise<void> => {
  await github("PATCH", repoPath(`/pulls/${number}`), input).catch(() => undefined);
};

export const createPullRequest = async (github: GithubClient, input: {
  branch: string;
  title: string;
  body: string;
}) => {
  const created = PullSchema.parse(
    await github("POST", repoPath("/pulls"), {
      title: input.title,
      head: input.branch,
      base: serverEnv.NOLO_BASE_BRANCH,
      body: input.body,
      maintainer_can_modify: true
    })
  );
  await github("POST", repoPath(`/issues/${created.number}/labels`), { labels: PR_LABELS }).catch(() => undefined);
  return created;
};

export const pullRequestBody = (input: {
  submissionId: string;
  definition: CreatorDefinition;
  author: Contributor;
  proposer?: Contributor;
}): string => {
  const { definition, author, proposer } = input;
  return [
    `Presence sent from the Nowly creator: ${serverEnv.ACCOUNT_URL.replace(/\/$/, "")}/creations/${input.submissionId}`,
    "",
    `Author: ${credit(author)}`,
    ...(proposer ? [`Proposed by: ${credit(proposer)}`] : []),
    `Domains: ${definition.domains.map(plain).join(", ")}`,
    `Pages: ${definition.pages.map((page) => plain(page.name)).join(", ")}`,
    "",
    "Files are generated by the server from the reviewed definition."
  ].join("\n");
};

const IMAGE_EXTENSION = /^(?:png|jpe?g|webp)$/i;

export const updatePresenceAssetOnBase = async (github: GithubClient, input: {
  slug: string;
  kind: "thumbnail" | "logo" | "icon";
  fileName: string;
  bytes: Buffer;
  message: string;
}): Promise<{
  commit: string;
} | null> => {
  const baseSha = RefSchema.parse(await github("GET", repoPath(`/git/ref/heads/${encodePath(serverEnv.NOLO_BASE_BRANCH)}`))).object.sha;
  const baseTree = CommitSchema.parse(await github("GET", repoPath(`/git/commits/${encodePath(baseSha)}`))).tree.sha;
  const { tree } = TreeSchema.parse(await github("GET", repoPath(`/git/trees/${baseTree}?recursive=1`)));
  const folder = tree.flatMap((entry) => {
    const match = PRESENCE_METADATA.exec(entry.path);
    return match && presenceSlug(match[2]) === input.slug ? [match[1]] : [];
  })[0];

  if (!folder) return null;

  const blob = await uploadBlob(github, `${folder}/assets/${input.fileName}`, input.bytes);

  const assetPrefix = `${folder}/assets/${input.kind}.`;
  const replaced = tree
    .filter(
      (entry) =>
        entry.type === "blob" && entry.path.startsWith(assetPrefix) && IMAGE_EXTENSION.test(entry.path.slice(assetPrefix.length)) && entry.path !== blob.path
    )
    .map((entry) => deletedEntry(entry.path));

  const commit = await commitOnParent(github, baseSha, [blob, ...replaced], input.message);

  await github("PATCH", repoPath(`/git/refs/heads/${encodePath(serverEnv.NOLO_BASE_BRANCH)}`), {
    sha: commit,
    force: false
  });
  return { commit };
};

export const removePresenceFolder = async (github: GithubClient, slug: string): Promise<"removed" | "missing"> => {
  const baseSha = RefSchema.parse(await github("GET", repoPath(`/git/ref/heads/${encodePath(serverEnv.NOLO_BASE_BRANCH)}`))).object.sha;
  const baseTree = CommitSchema.parse(await github("GET", repoPath(`/git/commits/${baseSha}`))).tree.sha;
  const { tree } = TreeSchema.parse(await github("GET", repoPath(`/git/trees/${baseTree}?recursive=1`)));
  const folder = tree.flatMap((entry) => {
    const match = PRESENCE_METADATA.exec(entry.path);
    return match && presenceSlug(match[2]) === slug ? [match[1]] : [];
  })[0];

  if (!folder) return "missing";

  const files = tree.filter((entry) => entry.type === "blob" && entry.path.startsWith(`${folder}/`)).map((entry) => deletedEntry(entry.path));

  const commit = await commitOnBase(github, files, `chore(${slug}): remove the presence`);
  await github("PATCH", repoPath(`/git/refs/heads/${encodePath(serverEnv.NOLO_BASE_BRANCH)}`), {
    sha: commit,
    force: false
  });
  return "removed";
};
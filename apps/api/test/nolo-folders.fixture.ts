import { generateKeyPairSync } from "node:crypto";
import { vi } from "vitest";

const REPOSITORY = "/repos/nowly-presence/presences";

const privateKey = generateKeyPairSync("rsa", { modulusLength: 2048 })
  .privateKey.export({
    type: "pkcs8",
    format: "pem"
  })
  .toString();

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });

export const fakeNoloFolders = () => {
  const trees = new Map<string, string>();
  const codeFiles = new Map<string, Map<string, string>>();
  const calls: string[] = [];
  let failing = false;

  const answer = async (input: string | URL | Request): Promise<Response> => {
    const url = new URL(String(input));
    const path = decodeURIComponent(url.pathname);
    calls.push(path);

    if (failing) return json(500, { message: "boom" });
    if (path.startsWith("/app/installations/")) return json(201, { token: "installation-token" });

    if (path.startsWith(`${REPOSITORY}/git/ref/heads/`)) {
      const ref = path.slice(`${REPOSITORY}/git/ref/heads/`.length);
      return json(200, {
        object: { sha: `commit-${ref}` }
      });
    }

    if (path.startsWith(`${REPOSITORY}/git/commits/`)) {
      const commit = path.slice(`${REPOSITORY}/git/commits/`.length);
      return json(200, {
        tree: { sha: `tree-${commit.replace(/^commit-/, "")}` }
      });
    }

    if (path.startsWith(`${REPOSITORY}/git/trees/`)) {
      const ref = path.slice(`${REPOSITORY}/git/trees/tree-`.length);
      const tree = [...trees].flatMap(([key, sha]) => {
        const [at, folder] = key.split(":");

        if (at !== ref) return [];

        return [
          {
            path: folder,
            type: "tree",
            sha
          },
          ...[...(codeFiles.get(key) ?? [])].map(([file, fileSha]) => ({
            path: file,
            type: "blob",
            sha: fileSha
          }))
        ];
      });
      return json(200, {
        truncated: false,
        tree
      });
    }

    const parent = path.slice(`${REPOSITORY}/contents/`.length);
    const ref = url.searchParams.get("ref") ?? "";
    const entries = [...trees].flatMap(([key, sha]) => {
      const [at, folder] = key.split(":");
      return at === ref && folder.slice(0, folder.lastIndexOf("/")) === parent
        ? [
            {
              path: folder,
              type: "dir",
              sha
            }
          ]
        : [];
    });

    return entries.length ? json(200, entries) : json(404, { message: "Not Found" });
  };

  return {
    calls,
    set: (ref: string, folder: string, sha: string) => {
      const key = `${ref}:${folder}`;
      trees.set(key, sha);
      codeFiles.set(key, new Map([[`${folder}/presence.ts`, sha]]));
    },
    setCode: (ref: string, folder: string, file: string, sha: string) => {
      const key = `${ref}:${folder}`;
      const files = codeFiles.get(key) ?? new Map<string, string>();
      files.set(`${folder}/${file}`, sha);
      codeFiles.set(key, files);
    },
    fail: () => {
      failing = true;
    },
    install: () => {
      trees.clear();
      calls.length = 0;
      failing = false;
      vi.stubEnv("NOLO_APP_ID", "1");
      vi.stubEnv("NOLO_INSTALLATION_ID", "2");
      vi.stubEnv("NOLO_PRIVATE_KEY", privateKey);
      vi.stubGlobal("fetch", vi.fn(answer));
    }
  };
};
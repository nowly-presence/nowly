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
  const calls: string[] = [];
  let failing = false;

  const answer = async (input: string | URL | Request): Promise<Response> => {
    const url = new URL(String(input));
    const path = decodeURIComponent(url.pathname);
    calls.push(path);

    if (failing) return json(500, { message: "boom" });
    if (path.startsWith("/app/installations/")) return json(201, { token: "installation-token" });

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
    set: (ref: string, folder: string, sha: string) => trees.set(`${ref}:${folder}`, sha),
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
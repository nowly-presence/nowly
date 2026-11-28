import { vi } from "vitest";

type Translate = (html: string, to: string) => string;

export const fakeAzure = (translate: Translate = (html, to) => `${to}: ${html}`) => {
  const requests: Array<{
    url: URL;
    headers: Headers;
    texts: string[];
    to: string[];
  }> = [];

  const fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(String(input));
    const to = url.searchParams.getAll("to");
    const body = JSON.parse(String(init?.body)) as Array<{
      Text: string;
    }>;
    requests.push({
      url,
      headers: new Headers(init?.headers),
      texts: body.map((entry) => entry.Text),
      to
    });
    return Response.json(
      body.map(({ Text }) => ({
        translations: to.map((language) => ({
          text: translate(Text, language),
          to: language
        }))
      }))
    );
  });

  return { fetch, requests };
};
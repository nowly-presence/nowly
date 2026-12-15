import { hasTranslator, splitMarkdown, translateTexts } from "@/shared/translation";
import { fromTranslationHtml, toTranslationHtml } from "@/shared/translation/protect";
import { SUPPORTED_LOCALES } from "@nowly/locales";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeAzure } from "./azure.fixture";

const DAY_MS = 86_400_000;
let clock = Date.parse("2030-01-01T00:00:00Z");

beforeEach(() => {
  // The pacing queue is process wide: every test starts well after the previous one.
  vi.useFakeTimers();
  vi.setSystemTime((clock += DAY_MS));
  vi.stubEnv("AZURE_TRANSLATOR_KEY", "translator-test-placeholder");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const settle = async <T>(promise: Promise<T>): Promise<T> => {
  promise.catch(() => undefined);
  await vi.runAllTimersAsync();
  return promise;
};

const statuses = (...list: number[]) => {
  const azure = fakeAzure();
  const fetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
    const status = list.shift();
    return status ? new Response("{}", { status }) : azure.fetch(input, init);
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

describe("translateTexts", () => {
  it("sends one multi-target request and maps the results to the asked locales", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);

    const result = await settle(
      translateTexts(["Hello", "Bye"], {
        from: "en-US",
        to: ["de-DE", "pt-BR"]
      })
    );

    expect(azure.requests).toHaveLength(1);
    const [request] = azure.requests;
    expect(request.url.origin + request.url.pathname).toBe("https://api.cognitive.microsofttranslator.com/translate");
    expect(request.url.search).toBe("?api-version=3.0&textType=html&from=en&to=de&to=pt");
    expect(request.headers.get("Ocp-Apim-Subscription-Key")).toBe("translator-test-placeholder");
    expect(request.headers.has("Ocp-Apim-Subscription-Region")).toBe(false);
    expect(request.texts).toEqual(["Hello", "Bye"]);
    expect([...result]).toEqual([
      [
        "de-DE",
        ["de: Hello", "de: Bye"]
      ],
      [
        "pt-BR",
        ["pt: Hello", "pt: Bye"]
      ]
    ]);
  });

  it("uses a verified Azure code for every supported locale", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);
    await settle(
      translateTexts(["Hello"], {
        from: "en",
        to: [...SUPPORTED_LOCALES]
      })
    );
    expect(azure.requests[0].to).toEqual(["en", "fr", "es", "de", "pt", "pl", "ja", "ko", "tr", "ms", "el"]);
  });

  it("sends nothing without texts", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);
    expect(
      (
        await translateTexts([], {
          from: "en",
          to: ["fr"]
        })
      ).get("fr")
    ).toEqual([]);
    expect(azure.fetch).not.toHaveBeenCalled();
  });

  it("splits on the character limit, counted across targets", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);
    const texts = ["a", "b", "c"].map((letter) => letter.repeat(2_400));

    const to = ["fr", "es", "de", "pt", "pl", "ja", "ko", "tr", "ms", "el"];

    const result = await settle(
      translateTexts(texts, {
        from: "en",
        to
      })
    );

    expect(azure.requests.map((request) => request.texts.length)).toEqual([2, 1]);
    expect(result.get("el")).toEqual(texts.map((text) => `el: ${text}`));
  });

  it("splits on the element limit", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);
    await settle(
      translateTexts(
        Array.from({ length: 1_001 }, () => "a"),
        {
          from: "en",
          to: ["fr"]
        }
      )
    );
    expect(azure.requests.map((request) => request.texts.length)).toEqual([1_000, 1]);
  });

  it("refuses a single text larger than a request", async () => {
    vi.stubGlobal("fetch", fakeAzure().fetch);
    await expect(
      translateTexts(["a".repeat(50_001)], {
        from: "en",
        to: ["fr"]
      })
    ).rejects.toThrow("too long");
  });

  it("paces requests at the free-tier allocation reserved for Nowly", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);
    await translateTexts(["a".repeat(19_000)], {
      from: "en",
      to: ["fr"]
    });

    const next = translateTexts(["b"], {
      from: "en",
      to: ["fr"]
    });
    await vi.advanceTimersByTimeAsync(59_000);
    expect(azure.requests).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1_000);
    await next;
    expect(azure.requests).toHaveLength(2);
  });

  it("gives up instead of queuing longer than the caller accepts", async () => {
    const azure = fakeAzure();
    vi.stubGlobal("fetch", azure.fetch);
    await translateTexts(["a".repeat(33_000)], {
      from: "en",
      to: ["fr"]
    });

    await expect(
      translateTexts(["b"], {
        from: "en",
        to: ["fr"],
        maxWaitMs: 10_000
      })
    ).rejects.toThrow("queue");
    expect(azure.requests).toHaveLength(1);
  });

  it("retries a 429 and a 5xx", async () => {
    const fetch = statuses(429, 503);
    const result = await settle(
      translateTexts(["Hello"], {
        from: "en",
        to: ["fr"]
      })
    );
    expect(result.get("fr")).toEqual(["fr: Hello"]);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("gives up after four rate limited attempts", async () => {
    const fetch = statuses(429, 429, 429, 429);
    await expect(
      settle(
        translateTexts(["Hello"], {
          from: "en",
          to: ["fr"]
        })
      )
    ).rejects.toThrow("Azure Translator answered 429");
    expect(fetch).toHaveBeenCalledTimes(4);
  });

  it("does not retry a client error", async () => {
    const fetch = statuses(401);
    await expect(
      settle(
        translateTexts(["Hello"], {
          from: "en",
          to: ["fr"]
        })
      )
    ).rejects.toThrow("Azure Translator answered 401");
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("refuses an answer that misses a result", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json([]))
    );
    await expect(
      translateTexts(["Hello"], {
        from: "en",
        to: ["fr"]
      })
    ).rejects.toThrow("incomplete");
  });

  it("is configured only with a key", () => {
    expect(hasTranslator()).toBe(true);
    vi.stubEnv("AZURE_TRANSLATOR_KEY", "");
    expect(hasTranslator()).toBe(false);
  });
});

describe("protection", () => {
  const original = 'Watch {title} on https://nowly.me/a?b=1&c=2.\n`a < b` & "ok" <br> Nowly Desktop, Rich Presence, Example Tube, example.com';

  it("keeps variables, URLs, code, product names, the presence name and domains out of the translation", () => {
    const html = toTranslationHtml(original, ["Example Tube"]);

    for (const kept of ["{title}", "https://nowly.me/a?b=1&amp;c=2", "`a &lt; b`", "Nowly Desktop", "Rich Presence", "Example Tube", "example.com"]) {
      expect(html).toContain(`<span class="notranslate">${kept}</span>`);
    }

    expect(html).toContain("<br>");
    expect(html).toContain("&lt;br&gt;");
    expect(fromTranslationHtml(html)).toBe(original);
  });

  it("leaves ordinary words and abbreviations translatable", () => {
    expect(toTranslationHtml("Edgecases, e.g. the cutting edge")).toBe("Edgecases, e.g. the cutting edge");
  });

  it("decodes the entities the translator may answer with", () => {
    expect(fromTranslationHtml("L&#39;&#x41;pp &quot;a&quot;<br/>&amp;lt;")).toBe('L\'App "a"\n&lt;');
  });
});

describe("splitMarkdown", () => {
  const content = [
    "## Maintenance",
    "",
    "> Your **saved activities** are `safe`.",
    "- [x] See [status](https://nowly.me/status)",
    "1. Again",
    "```",
    "do not translate",
    "```",
    "---"
  ].join("\n");

  it("keeps line prefixes, code blocks and rules out of the translated text", () => {
    const markdown = splitMarkdown(content);

    expect(markdown.segments).toEqual(["Maintenance", "Your **saved activities** are `safe`.", "See [status](https://nowly.me/status)", "Again"]);
    expect(markdown.join(markdown.segments.map((segment) => `fr: ${segment}`))).toBe(
      content.replace("## ", "## fr: ").replace("> ", "> fr: ").replace("- [x] ", "- [x] fr: ").replace("1. ", "1. fr: ")
    );
  });

  it("returns nothing when a link or a marker does not survive", () => {
    const markdown = splitMarkdown("Read **the** [status](https://nowly.me/status) `now`");
    const broken = [
      "Lire **le** [statut](https://evil.example) `now`",
      "Lire ** le ** [statut](https://nowly.me/status) `now`",
      "Lire **le** statut https://nowly.me/status `now`",
      "Lire **le** [statut](https://nowly.me/status) maintenant"
    ];

    for (const translation of broken) expect(markdown.join([translation])).toBeNull();

    expect(markdown.join(["**Le** [statut](https://nowly.me/status)。`now`"])).not.toBeNull();
  });

  it("accepts a URL followed by other punctuation", () => {
    expect(splitMarkdown("See https://nowly.me.").join(["https://nowly.me。"])).toBe("https://nowly.me。");
  });
});
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { addressSourceValid, readAddressPart, splitAtIdentifiers, type AddressSource } from "./creator-address";
import { HELPER_SOURCES } from "./creator-codegen";

const HREFS = [
  "https://site.test/movie/12345?v=abc&page=2",
  "https://site.test/movie/12345/",
  "https://site.test/a%20b/c%E0%A4",
  "https://site.test/",
  "https://site.test/watch?v=&x=1",
  "https://site.test/user/42/posts?v=a%20b"
];

const SOURCES: AddressSource[] = [
  {
    kind: "addressSegment",
    index: 1
  },
  {
    kind: "addressSegment",
    index: 2
  },
  {
    kind: "addressSegment",
    index: 3
  },
  {
    kind: "addressQuery",
    name: "v"
  },
  {
    kind: "addressQuery",
    name: "page"
  },
  {
    kind: "addressQuery",
    name: "missing"
  }
];

const generated = (source: AddressSource, href: string): string | undefined => {
  const helper = source.kind === "addressSegment" ? HELPER_SOURCES.addressSegment : HELPER_SOURCES.addressQuery;
  const call = source.kind === "addressSegment" ? `readAddressSegment(${source.index})` : `readAddressQuery(${JSON.stringify(source.name)})`;
  const code = ts.transpileModule(`${helper.join("\n")}\nconst run = () => ${call}`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const url = new URL(href);

  return new Function("window", `${code}\nreturn run`)({
    location: {
      pathname: url.pathname,
      search: url.search
    }
  })();
};

describe("address variables", () => {
  it("reads the same value in the preview and in the generated code", () => {
    for (const source of SOURCES)
      for (const href of HREFS) expect(generated(source, href), JSON.stringify({ source, href })).toBe(readAddressPart(href, source));
  });

  it("reads segments and query parameters", () => {
    expect(
      readAddressPart(HREFS[0], {
        kind: "addressSegment",
        index: 2
      })
    ).toBe("12345");
    expect(
      readAddressPart(HREFS[0], {
        kind: "addressQuery",
        name: "page"
      })
    ).toBe("2");
    expect(
      readAddressPart(HREFS[3], {
        kind: "addressSegment",
        index: 1
      })
    ).toBeUndefined();
    expect(
      readAddressPart(HREFS[4], {
        kind: "addressQuery",
        name: "v"
      })
    ).toBeUndefined();
  });

  it("validates the source", () => {
    expect(
      addressSourceValid({
        kind: "addressSegment",
        index: 0
      })
    ).toBe(false);
    expect(
      addressSourceValid({
        kind: "addressSegment",
        index: 3
      })
    ).toBe(true);
    expect(
      addressSourceValid({
        kind: "addressQuery",
        name: " "
      })
    ).toBe(false);
    expect(
      addressSourceValid({
        kind: "addressQuery",
        name: "v"
      })
    ).toBe(true);
  });

  it("splits an address at its identifiers", () => {
    expect(splitAtIdentifiers("/movie/12345")).toEqual({
      prefix: "/movie/",
      parts: [
        {
          index: 2,
          name: "id"
        }
      ]
    });
    expect(splitAtIdentifiers("/user/42/posts/99")).toEqual({
      prefix: "/user/",
      parts: [
        {
          index: 2,
          name: "id"
        },
        {
          index: 4,
          name: "id2"
        }
      ]
    });
    expect(splitAtIdentifiers("/watch")).toEqual({
      prefix: "/watch",
      parts: []
    });
  });
});
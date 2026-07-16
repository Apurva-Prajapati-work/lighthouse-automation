import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { uniqueSlug, urlToSlug } from "../src/utils/url-slug";

describe("urlToSlug", () => {
  it("maps root path to homepage", () => {
    assert.equal(urlToSlug("https://example.com/"), "homepage");
    assert.equal(urlToSlug("https://example.com"), "homepage");
  });

  it("maps nested paths to kebab-case slugs", () => {
    assert.equal(urlToSlug("https://example.com/about"), "about");
    assert.equal(urlToSlug("https://example.com/blog/post-one"), "blog-post-one");
  });

  it("sanitizes unsafe characters", () => {
    assert.equal(urlToSlug("https://example.com/hello%20world!"), "hello-20world-");
  });
});

describe("uniqueSlug", () => {
  it("returns the base slug when unused", () => {
    const used = new Set<string>();
    assert.equal(uniqueSlug("about", used), "about");
    assert.ok(used.has("about"));
  });

  it("appends a hash suffix on collision", () => {
    const used = new Set<string>(["about"]);
    const second = uniqueSlug("about", used);
    assert.match(second, /^about-[a-f0-9]{6}$/);
    assert.ok(used.has(second));
  });
});

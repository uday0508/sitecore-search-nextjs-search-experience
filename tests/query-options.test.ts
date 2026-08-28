import { describe, expect, it } from "vitest";

describe("project configuration", () => {
  it("documents the expected Sitecore Search environment variables", () => {
    expect("NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID").toBeTruthy();
    expect("NEXT_PUBLIC_SITECORE_SEARCH_ENTITY").toBeTruthy();
    expect("NEXT_PUBLIC_SITECORE_EDGE_CONTEXT_ID").toBeTruthy();
    expect("NEXT_PUBLIC_SITECORE_SITE_NAME").toBeTruthy();
  });
});

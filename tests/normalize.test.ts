import { describe, expect, it } from "vitest";
import { normalizeSearchResponse } from "@/lib/sitecore-search/normalize";

describe("normalizeSearchResponse", () => {
  it("normalizes Search widget content and facets", () => {
    const response = {
      widgets: [
        {
          content: [
            {
              id: "1",
              title: "XM Cloud",
              description: "Sitecore content",
              url: "/xm-cloud",
              type: "content",
              source_id: "123"
            }
          ],
          facet: [
            {
              name: "product",
              label: "Product",
              value: [
                {
                  id: "facet-1",
                  text: "XM Cloud",
                  count: 12
                }
              ]
            }
          ],
          total_item: 12,
          offset: 0,
          limit: 10
        }
      ]
    };

    expect(normalizeSearchResponse(response, 0, 10)).toEqual({
      results: [
        {
          id: "1",
          title: "XM Cloud",
          description: "Sitecore content",
          url: "/xm-cloud",
          type: "content",
          source_id: "123",
          imageUrl: undefined
        }
      ],
      facets: [
        {
          name: "product",
          label: "Product",
          value: [
            {
              id: "facet-1",
              text: "XM Cloud",
              count: 12
            }
          ]
        }
      ],
      total: 12,
      offset: 0,
      limit: 10
    });
  });

  it("handles an empty or malformed response", () => {
    expect(normalizeSearchResponse({}, 0, 10)).toEqual({
      results: [],
      facets: [],
      total: 0,
      offset: 0,
      limit: 10
    });
  });
});

import {
  Context,
  getWidgetData,
  SearchWidgetItem,
  WidgetRequestData,
} from "@sitecore-cloudsdk/search/browser";

import type {
  SearchEntity,
  SearchRequestOptions,
} from "./types";

import { normalizeSearchResponse } from "./normalize";

const DEFAULT_LIMIT = 10;

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export async function executeSearch(
  options: SearchRequestOptions
) {
  const widgetId = getRequiredEnv(
    "NEXT_PUBLIC_SITECORE_SEARCH_WIDGET_ID"
  );

  const entity =
    (process.env.NEXT_PUBLIC_SITECORE_SEARCH_ENTITY as
      | SearchEntity
      | undefined) ?? "content";

  const limit = options.limit || DEFAULT_LIMIT;

  const widgetRequest = new SearchWidgetItem(
    entity,
    widgetId
  );

  // Request the available content attributes configured
  // for the Sitecore Search widget.
  widgetRequest.content = {};

  widgetRequest.limit = limit;
  widgetRequest.offset = options.offset;

  if (options.keyword.trim()) {
    widgetRequest.query = {
      keyphrase: options.keyword.trim(),
    };
  }

  widgetRequest.facet = {
    all: true,
  };

  const context = new Context({
    locale: {
      language: "en",
      country: "us",
    },
  });

  const response = await getWidgetData(
    new WidgetRequestData([widgetRequest]),
    context
  );

  return normalizeSearchResponse(
    response,
    options.offset,
    limit
  );
}
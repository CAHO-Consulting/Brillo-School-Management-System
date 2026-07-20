export const DOCUMENT_FILTERS = ["all", "expiring", "expired"] as const;
export type DocumentFilter = typeof DOCUMENT_FILTERS[number];

export const FILTER_LABEL_KEYS: Record<DocumentFilter, string> = {
  all: "common.all",
  expiring: "docs.expiring_soon",
  expired: "docs.expired_filter",
};

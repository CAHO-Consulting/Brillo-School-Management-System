import type { ActivityPost } from "@workspace/api-client-react";

export function groupByDate(
  posts: ActivityPost[],
  lang: string,
  t: (key: string) => string
): { label: string; posts: ActivityPost[] }[] {
  const locale = lang === "es" ? "es-MX" : "en-US";
  const today = new Date().toDateString();
  const yesterday = new Date(Date.now() - 86400000).toDateString();

  const groups = new Map<string, ActivityPost[]>();
  for (const post of posts) {
    const key = new Date(post.createdAt).toDateString();
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(post);
  }

  return [...groups.entries()].map(([key, posts]) => {
    let label: string;
    if (key === today) label = t("activity_feed.today");
    else if (key === yesterday) label = t("activity_feed.yesterday");
    else label = new Date(key).toLocaleDateString(locale, { weekday: "long", month: "long", day: "numeric" });
    return { label, posts };
  });
}

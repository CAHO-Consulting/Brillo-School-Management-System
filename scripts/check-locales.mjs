// Fails when en.json and es.json have different keys or different {placeholders}.
import { readFileSync } from "node:fs";

const load = (lang) =>
  JSON.parse(readFileSync(new URL(`../artifacts/brillo/src/locales/${lang}.json`, import.meta.url), "utf8"));
const placeholders = (text) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort().join(" ");

const en = load("en");
const es = load("es");
const problems = [];

for (const key of Object.keys(en)) {
  if (!(key in es)) problems.push(`es.json is missing "${key}"`);
  else if (!es[key].trim()) problems.push(`es.json has no text for "${key}"`);
  else if (placeholders(en[key]) !== placeholders(es[key])) {
    problems.push(`"${key}" placeholders differ: en [${placeholders(en[key])}], es [${placeholders(es[key])}]`);
  }
}
for (const key of Object.keys(es)) {
  if (!(key in en)) problems.push(`en.json is missing "${key}"`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`Translations match (${Object.keys(en).length} keys).`);

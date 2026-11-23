// Regenerates the "Checked" ledger in README.md. No secrets: public URLs and the public GitHub API only.
// Run: node scripts/check.mjs   (GITHUB_TOKEN optional, only raises the API rate limit)
import { readFileSync, writeFileSync } from "node:fs";

const SITES = [
  ["DeadlineSF", "https://deadlinesf.net"],
  ["PrestigeMCP", "https://prestigemcp.com"],
  ["CITED", "https://citedglobal.netlify.app"],
  ["FieldQ", "https://fieldq.netlify.app"],
  ["Free AB 2013 patch", "https://claimfreepatch.netlify.app"],
];
const REPOS = ["prestigesf/deadlinesf-net", "prestigesf/deadlinesf-cali", "prestigesf/claimfreepatch", "prestigesf/prestigesf"];

async function site([name, url]) {
  const t0 = performance.now();
  try {
    const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15000) });
    const ms = Math.round(performance.now() - t0);
    return `| ${name} | [${new URL(url).host}](${url}) | ${r.ok ? "up" : "DOWN"} · HTTP ${r.status} | ${ms} ms |`;
  } catch (e) {
    return `| ${name} | [${new URL(url).host}](${url}) | DOWN · ${e.name} | - |`;
  }
}
async function repo(full) {
  const h = { accept: "application/vnd.github+json", "user-agent": "prestigesf-profile-check" };
  if (process.env.GITHUB_TOKEN) h.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  try {
    const r = await fetch(`https://api.github.com/repos/${full}`, { headers: h, signal: AbortSignal.timeout(15000) });
    const j = await r.json();
    if (!r.ok) return `| [${full}](https://github.com/${full}) | not readable (HTTP ${r.status}) |`;
    return `| [${full}](https://github.com/${full}) | last push ${pt(new Date(j.pushed_at))} |`;
  } catch (e) {
    return `| [${full}](https://github.com/${full}) | not readable (${e.name}) |`;
  }
}
function pt(d) {
  return d.toLocaleString("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
}

const now = new Date();
const sites = await Promise.all(SITES.map(site));
const repos = await Promise.all(REPOS.map(repo));
const block = [
  "<!-- CHECKED:START -->",
  `Checked ${pt(now)} (${now.toISOString().replace(/\.\d+Z$/, "Z")}) by [scripts/check.mjs](scripts/check.mjs). If a line says DOWN, it is down.`,
  "",
  "| Product | Site | Status | Response |",
  "|---|---|---|---|",
  ...sites,
  "",
  "| Public repo | Activity |",
  "|---|---|",
  ...repos,
  "<!-- CHECKED:END -->",
].join("\n");

const file = new URL("../README.md", import.meta.url);
const md = readFileSync(file, "utf8");
const re = /<!-- CHECKED:START -->[\s\S]*?<!-- CHECKED:END -->/;
if (!re.test(md)) throw new Error("README.md is missing the CHECKED markers");
writeFileSync(file, md.replace(re, block));
console.log(block);

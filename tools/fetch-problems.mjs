// 抓取 ZZULI ACM OJ 题面 -> data/problems.json + problems/<id>.md
// 用法: node oj-zzuli/tools/fetch-problems.mjs [startId] [endId]
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "oj-zzuli");
const DATA_DIR = path.join(ROOT, "data");
const PROB_DIR = path.join(ROOT, "problems");
fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(PROB_DIR, { recursive: true });

const START = Number(process.argv[2] || 1000);
const END = Number(process.argv[3] || 1199);
const BASE = "https://acm.zzuli.edu.cn/problem.php?id=";
const CONC = 8;

function decodeEntities(s) {
  return s
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
}
function htmlToText(h) {
  let s = h
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p\s*>/gi, "\n")
    .replace(/<p[^>]*>/gi, "")
    .replace(/<[^>]+>/g, "");
  s = decodeEntities(s);
  s = s.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  return s;
}
function rawTextOf(h) {
  // 用于样例：只去标签+解实体，尽量保留空格与换行
  return decodeEntities(h.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "")).replace(/\r/g, "");
}

function parseProblem(id, html) {
  const titleM = html.match(/<h3>\s*(\d+)\s*:\s*([\s\S]*?)<\/h3>/);
  const title = titleM ? decodeEntities(titleM[2].replace(/<[^>]+>/g, "")).trim() : "";
  const tM = html.match(/<span fd='time_limit'[^>]*>\s*([\d.]+)\s*<\/span>/);
  const mM = html.match(/内存限制:\s*<\/span>\s*([\d.]+)\s*MB/);
  const sec = { description: "", input: "", output: "", hint: "", source: "" };
  let sampleInput = "", sampleOutput = "";

  const panelRe = /<div class='panel panel-default'[^>]*>\s*<div class='panel-heading'[^>]*>([\s\S]*?)<\/div>\s*<div[^>]*?class='panel-body[^>]*>([\s\S]*?)<\/div>\s*<\/div>/g;
  let m;
  while ((m = panelRe.exec(html))) {
    const head = decodeEntities(m[1].replace(/<[^>]+>/g, "")).replace(/\s+/g, "");
    const body = m[2];
    if (head.includes("样例输入")) {
      const s = body.match(/id=["']?sampleinput["']?[^>]*>([\s\S]*?)<\/span>/);
      sampleInput = s ? rawTextOf(s[1]) : htmlToText(body);
    } else if (head.includes("样例输出")) {
      const s = body.match(/id=["']?sampleoutput["']?[^>]*>([\s\S]*?)<\/span>/);
      sampleOutput = s ? rawTextOf(s[1]) : htmlToText(body);
    } else if (head.includes("题目描述") || head === "描述" || head.includes("题目")) {
      sec.description = htmlToText(body);
    } else if (head === "输入") {
      sec.input = htmlToText(body);
    } else if (head === "输出") {
      sec.output = htmlToText(body);
    } else if (head.includes("提示")) {
      sec.hint = htmlToText(body);
    } else if (head.includes("来源") || head.includes("分类")) {
      sec.source = htmlToText(body);
    }
  }
  // 兜底：样例
  if (!sampleInput) { const s = html.match(/id=["']?sampleinput["']?[^>]*>([\s\S]*?)<\/span>/); if (s) sampleInput = rawTextOf(s[1]); }
  if (!sampleOutput) { const s = html.match(/id=["']?sampleoutput["']?[^>]*>([\s\S]*?)<\/span>/); if (s) sampleOutput = rawTextOf(s[1]); }

  return {
    id, title,
    timeLimit: tM ? Number(tM[1]) : null,
    memoryLimit: mM ? Number(mM[1]) : null,
    url: BASE + id,
    description: sec.description,
    input: sec.input,
    output: sec.output,
    sampleInput: sampleInput.replace(/^\n+|\n+$/g, ""),
    sampleOutput: sampleOutput.replace(/^\n+|\n+$/g, ""),
    hint: sec.hint,
    source: sec.source,
    ok: !!titleM && sec.description.length > 0,
  };
}

function toMarkdown(p) {
  const L = [];
  L.push("# " + p.id + ": " + p.title);
  L.push("");
  L.push("> 题目链接: " + p.url + "  ");
  L.push("> 时间限制: " + (p.timeLimit ?? "-") + " Sec   内存限制: " + (p.memoryLimit ?? "-") + " MB");
  L.push("");
  L.push("## 题目描述");
  L.push("");
  L.push(p.description || "(无)");
  L.push("");
  L.push("## 输入");
  L.push("");
  L.push(p.input || "(无)");
  L.push("");
  L.push("## 输出");
  L.push("");
  L.push(p.output || "(无)");
  L.push("");
  L.push("## 样例输入");
  L.push("");
  L.push("~~~text");
  L.push(p.sampleInput);
  L.push("~~~");
  L.push("");
  L.push("## 样例输出");
  L.push("");
  L.push("~~~text");
  L.push(p.sampleOutput);
  L.push("~~~");
  L.push("");
  if (p.hint) { L.push("## 提示"); L.push(""); L.push(p.hint); L.push(""); }
  if (p.source) { L.push("## 来源/分类"); L.push(""); L.push(p.source); L.push(""); }
  return L.join("\n");
}

async function fetchOne(id) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 20000);
      const res = await fetch(BASE + id, { signal: ctrl.signal, headers: { "User-Agent": "Mozilla/5.0 (learning-solutions-fetcher)" } });
      clearTimeout(to);
      const html = await res.text();
      return parseProblem(id, html);
    } catch (e) {
      if (attempt === 3) return { id, title: "", ok: false, error: String(e && e.message || e) };
      await new Promise(r => setTimeout(r, 500 * attempt));
    }
  }
}

const ids = [];
for (let i = START; i <= END; i++) ids.push(i);
const results = new Array(ids.length);
let cursor = 0, done = 0;
async function worker() {
  while (true) {
    const idx = cursor++;
    if (idx >= ids.length) return;
    results[idx] = await fetchOne(ids[idx]);
    done++;
    if (done % 25 === 0) console.error("[progress] " + done + "/" + ids.length);
  }
}
await Promise.all(Array.from({ length: CONC }, worker));

const good = results.filter(r => r.ok);
const bad = results.filter(r => !r.ok);
fs.writeFileSync(path.join(DATA_DIR, "problems.json"), JSON.stringify(results, null, 1), "utf8");
for (const p of good) fs.writeFileSync(path.join(PROB_DIR, p.id + ".md"), toMarkdown(p), "utf8");
console.log(JSON.stringify({ total: results.length, ok: good.length, failed: bad.map(b => ({ id: b.id, error: b.error || "no-title/desc" })) }));

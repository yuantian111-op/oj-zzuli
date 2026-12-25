// 校验题解：抓代码 -> gcc 编译 -> 跑 OJ 样例 -> 比对输出
// 用法: node oj-zzuli/tools/verify-solutions.mjs [起始id] [结束id]
// 说明: 本机 DSH 沙箱禁止 Node 用管道抓子进程输出，所以统一用 shell 重定向到文件。
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(process.cwd(), "oj-zzuli");
const SOL = path.join(ROOT, "solutions");
const BUILD = path.join(ROOT, ".build");
fs.mkdirSync(BUILD, { recursive: true });
fs.mkdirSync(SOL, { recursive: true });

const problems = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "problems.json"), "utf8"));
const byId = new Map(problems.map((p) => [String(p.id), p]));
const manualCases = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "manual-cases.json"), "utf8"));

const args = process.argv.slice(2);
const lo = args[0] ? Number(args[0]) : 0;
const hi = args[1] ? Number(args[1]) : 999999;

const FENCE = "```";
function extractCode(md) {
  const re = new RegExp(FENCE + "c(?:pp)?\\s*\\n([\\s\\S]*?)" + FENCE);
  const m = md.match(re);
  return m ? m[1] : null;
}
function norm(s) {
  return String(s == null ? "" : s).replace(/\r\n/g, "\n").split("\n")
    .map((l) => l.replace(/[ \t]+$/, ""))
    .join("\n").replace(/\n+$/, "").trim();
}
function shown(s, n) {
  const t = norm(s);
  return t.length > n ? t.slice(0, n) + "…" : t;
}
function runShell(cmdline, timeout) {
  return spawnSync(cmdline, { shell: true, stdio: "ignore", timeout });
}
function readIf(p) { try { return fs.readFileSync(p, "utf8"); } catch { return ""; } }

const report = [];
const files = fs.readdirSync(SOL).filter((f) => /^\d+\.md$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));
for (const f of files) {
  const id = f.replace(".md", "");
  const n = Number(id);
  if (n < lo || n > hi) continue;
  const md = fs.readFileSync(path.join(SOL, f), "utf8");
  const p = byId.get(id);
  const rec = { id: n, status: "OK", notes: [] };
  if (!p) rec.notes.push("数据里没有这道题");

  const code = extractCode(md);
  if (!code || code.trim() === "") { rec.status = "NO_CODE"; report.push(rec); continue; }
  for (const sec of ["题意", "思路", "参考代码", "易错点"]) {
    if (!new RegExp("##\\s*" + sec).test(md)) rec.notes.push("缺少小节:" + sec);
  }

  const cfile = path.join(BUILD, id + ".c");
  const exe = path.join(BUILD, id + ".exe");
  const inF = path.join(BUILD, id + ".in");
  const outF = path.join(BUILD, id + ".out");
  const errF = path.join(BUILD, id + ".err");
  fs.writeFileSync(cfile, code, "utf8");

  const comp = runShell('gcc -std=gnu99 -O2 -w -o "' + exe + '" "' + cfile + '" 2> "' + errF + '"', 60000);
  if (comp.status !== 0) {
    rec.status = "COMPILE_ERROR";
    rec.notes.push(shown(readIf(errF), 600).replace(/\n/g, " | "));
    report.push(rec); continue;
  }

  const mc = manualCases[id];
  if (mc) {
    rec.notes.push("手工用例校验");
    fs.writeFileSync(inF, mc.in || "", "utf8");
    const run = runShell('"' + exe + '" < "' + inF + '" > "' + outF + '" 2> "' + errF + '"', 5000);
    const got = readIf(outF);
    if (run.error || run.status !== 0) {
      rec.status = "RUNTIME_ERROR";
      rec.notes.push(String((run.error && run.error.message) || ("exit=" + run.status + " " + shown(readIf(errF), 200))));
    } else if (norm(got) !== norm(mc.out)) {
      rec.status = "WA_SAMPLE";
      rec.notes.push("期望=" + JSON.stringify(shown(mc.out, 160)) + " 实际=" + JSON.stringify(shown(got, 160)));
    }
  } else if (p && p.sampleInput !== undefined && p.sampleOutput !== undefined) {
    const input = (p.sampleInput === "无" || p.sampleInput == null) ? "" : p.sampleInput;
    const expected = (p.sampleOutput === "无" || p.sampleOutput == null) ? "" : p.sampleOutput;
    if (expected === "" || /^\.+$/m.test(expected)) {
      rec.notes.push("OJ 样例为空或被省略号截断，仅编译检查");
    } else {
      fs.writeFileSync(inF, input, "utf8");
      const run = runShell('"' + exe + '" < "' + inF + '" > "' + outF + '" 2> "' + errF + '"', 5000);
      if (run.error) {
        rec.status = "RUNTIME_ERROR";
        rec.notes.push(String(run.error.message || run.error));
      } else if (run.status !== 0) {
        rec.status = "RUNTIME_ERROR";
        rec.notes.push("exit=" + run.status + " " + shown(readIf(errF), 200));
      } else {
        const got = readIf(outF);
        if (norm(got) !== norm(expected)) {
          rec.status = "WA_SAMPLE";
          rec.notes.push("期望=" + JSON.stringify(shown(expected, 120)) + " 实际=" + JSON.stringify(shown(got, 120)));
        }
      }
    }
  } else {
    rec.notes.push("无样例，仅编译检查");
  }
  report.push(rec);
}

fs.writeFileSync(path.join(ROOT, "data", "verify-report.json"), JSON.stringify(report, null, 1), "utf8");
const bad = report.filter((r) => r.status !== "OK");
console.log("checked=" + report.length + " ok=" + (report.length - bad.length) + " issues=" + bad.length);
for (const b of bad) console.log("[" + b.status + "] " + b.id + "  " + b.notes.join(" || ").slice(0, 600));
if (bad.length === 0 && report.length > 0) console.log("全部通过！");

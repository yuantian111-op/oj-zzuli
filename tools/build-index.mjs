// 生成 INDEX.md 与可搜索的 index.html
// 用法: node oj-zzuli/tools/build-index.mjs
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(process.cwd(), "oj-zzuli");
const problems = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "problems.json"), "utf8"));
const SOL = path.join(ROOT, "solutions");
fs.mkdirSync(SOL, { recursive: true });

function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function inline(s) {
  return esc(s)
    .replace(/(?:`)([^`]+)(?:`)/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}
const FENCE = "```";
function md2html(md) {
  const lines = String(md).replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let i = 0;
  while (i < lines.length) {
    const ln = lines[i];
    let m;
    if ((m = ln.match(/^```(\w*)\s*$/))) {
      const lang = m[1] || "text";
      const buf = []; i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) { buf.push(lines[i]); i++; }
      i++;
      out.push('<div class="codewrap"><div class="codebar"><span class="lang">' + esc(lang) + '</span><button class="copy" type="button">复制</button></div><pre class="code"><code>' + esc(buf.join("\n")) + "</code></pre></div>");
      continue;
    }
    if ((m = ln.match(/^(#{1,6})\s+(.*)$/))) {
      const lvl = m[1].length;
      out.push("<h" + lvl + ">" + inline(m[2]) + "</h" + lvl + ">"); i++; continue;
    }
    if (/^\s*[-*]\s+/.test(ln)) {
      const buf = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { buf.push(lines[i].replace(/^\s*[-*]\s+/, "")); i++; }
      out.push("<ul>" + buf.map((b) => "<li>" + inline(b) + "</li>").join("") + "</ul>"); continue;
    }
    if (/^\s*>\s?/.test(ln)) {
      const buf = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) { buf.push(lines[i].replace(/^\s*>\s?/, "")); i++; }
      out.push("<blockquote>" + buf.map((b) => inline(b)).join("<br>") + "</blockquote>"); continue;
    }
    if (/^\s*\|.*\|\s*$/.test(ln)) {
      const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { rows.push(lines[i]); i++; }
      const cells = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      let html = "<table>";
      rows.forEach((r, idx) => {
        if (/^[\s|:-]+$/.test(r)) return;
        const tag = idx === 0 ? "th" : "td";
        html += "<tr>" + cells(r).map((c) => "<" + tag + ">" + inline(c) + "</" + tag + ">").join("") + "</tr>";
      });
      out.push(html + "</table>"); continue;
    }
    if (ln.trim() === "") { i++; continue; }
    const buf = [ln]; i++;
    while (i < lines.length && lines[i].trim() !== "" && !/^(#{1,6}\s|```|\s*[-*]\s|\s*>|\s*\|)/.test(lines[i])) { buf.push(lines[i]); i++; }
    out.push("<p>" + buf.map((b) => inline(b)).join("<br>") + "</p>");
  }
  return out.join("\n");
}

const meta = {};
const solFiles = fs.readdirSync(SOL).filter((f) => /^\d+\.md$/.test(f));
for (const f of solFiles) {
  const id = Number(f.replace(".md", ""));
  const raw = fs.readFileSync(path.join(SOL, f), "utf8");
  const dm = raw.match(/难度[:：]\s*([^·\n|]+)/);
  const km = raw.match(/考点[:：]\s*([^·\n|]+)/);
  meta[id] = { has: true, difficulty: dm ? dm[1].trim() : "", tags: km ? km[1].trim() : "", html: md2html(raw), raw };
}

const rows = problems.map((p) => {
  const s = meta[p.id];
  return {
    id: p.id, title: p.title || "(非公开题目)",
    url: p.url || ("https://acm.zzuli.edu.cn/problem.php?id=" + p.id),
    tl: p.timeLimit, ml: p.memoryLimit,
    desc: p.description || "", input: p.input || "", output: p.output || "",
    sin: p.sampleInput || "", sout: p.sampleOutput || "", hint: p.hint || "",
    ok: !!p.ok, hasSol: !!(s && s.has),
    difficulty: s ? s.difficulty : "", tags: s ? s.tags : "",
    sol: s ? s.html : "", solRaw: s ? s.raw : "",
  };
});

const lines = [];
lines.push("# ZZULI ACM OJ 题解索引（1000–1199）");
lines.push("");
lines.push("> 共 " + rows.length + " 题；已写题解 " + rows.filter((r) => r.hasSol).length + " 题。");
lines.push("> 在线查看器：打开 [index.html](index.html)（可搜索、可直接输题号跳转）。");
lines.push("> 格式规范：[SOLUTION_FORMAT.md](SOLUTION_FORMAT.md)。");
lines.push("");
lines.push("| 题号 | 题目 | 难度 | 考点 | 题解 | 原题面 | 状态 |");
lines.push("|------|------|------|------|------|--------|------|");
for (const r of rows) {
  const link = r.hasSol ? "[题解](solutions/" + r.id + ".md)" : "—";
  const st = !r.ok ? "题面非公开" : (r.hasSol ? "已完成" : "待补");
  lines.push("| " + r.id + " | " + r.title.replace(/\|/g, "\\|") + " | " + (r.difficulty || "—") + " | " + (r.tags || "—") + " | " + link + " | " + (r.ok ? "[原题](" + r.url + ")" : "—") + " | " + st + " |");
}
fs.writeFileSync(path.join(ROOT, "INDEX.md"), lines.join("\n"), "utf8");

const payload = { generatedAt: new Date().toISOString(), problems: rows };
const script = [
  "const DATA = " + JSON.stringify(payload) + ";",
  "const listEl = document.getElementById('list');",
  "const detailEl = document.getElementById('detail');",
  "const searchEl = document.getElementById('search');",
  "const countEl = document.getElementById('count');",
  "let cur = null;",
  "function escHtml(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}",
  "function filtered(q){",
  "  q=(q||'').trim().toLowerCase();",
  "  if(!q) return DATA.problems;",
  "  return DATA.problems.filter(function(p){",
  "    return String(p.id).indexOf(q)===0 || p.title.toLowerCase().indexOf(q)>=0 || (p.tags||'').toLowerCase().indexOf(q)>=0 || (p.solRaw||'').toLowerCase().indexOf(q)>=0 || (p.desc||'').toLowerCase().indexOf(q)>=0;",
  "  });",
  "}",
  "function renderList(q){",
  "  const arr=filtered(q);",
  "  const solved=DATA.problems.filter(function(p){return p.hasSol;}).length;",
  "  countEl.textContent='共 '+DATA.problems.length+' 题 · 已解 '+solved+' · 命中 '+arr.length;",
  "  listEl.innerHTML=arr.map(function(p){",
  "    return '<a class=\"item'+(p.hasSol?'':' nosol')+(cur===p.id?' active':'')+'\" href=\"#'+p.id+'\">'",
  "      +'<span class=\"pid\">'+p.id+'</span><span class=\"ptitle\">'+escHtml(p.title)+'</span>'",
  "      +(p.hasSol?'<span class=\"dot ok\"></span>':'<span class=\"dot\"></span>')+'</a>';",
  "  }).join('');",
  "}",
  "function select(id){",
  "  const p=DATA.problems.find(function(x){return x.id===id;});",
  "  if(!p){detailEl.innerHTML='<p>未找到题目 '+id+'</p>';return;}",
  "  cur=id;",
  "  const stmt = '<div class=\"card\"><h2 class=\"ttl\">'+p.id+' · '+escHtml(p.title)+'</h2>'",
  "    +'<div class=\"badges\"><span class=\"badge\">'+(p.difficulty?escHtml(p.difficulty):'未分类')+'</span>'",
  "    +(p.tags?'<span class=\"badge tag\">'+escHtml(p.tags)+'</span>':'')",
  "    +'<span class=\"badge\">'+(p.tl==null?'-':p.tl)+' s / '+(p.ml==null?'-':p.ml)+' MB</span>'",
  "    +'<a class=\"badge link\" href=\"'+p.url+'\" target=\"_blank\" rel=\"noopener\">去 OJ 提交</a></div>'",
  "    +(p.ok?'':'<div class=\"warn\">该题仅比赛内可见，公网抓不到原题面（题号 '+p.id+'）。</div>')",
  "    +'<div class=\"sec\"><div class=\"sh\">题目描述</div><div class=\"pb\">'+escHtml(p.desc).replace(/\\n/g,'<br>')+'</div></div>'",
  "    +'<div class=\"sec\"><div class=\"sh\">输入</div><div class=\"pb\">'+escHtml(p.input).replace(/\\n/g,'<br>')+'</div></div>'",
  "    +'<div class=\"sec\"><div class=\"sh\">输出</div><div class=\"pb\">'+escHtml(p.output).replace(/\\n/g,'<br>')+'</div></div>'",
  "    +'<div class=\"cols\"><div class=\"sec\"><div class=\"sh\">样例输入</div><pre class=\"sample\">'+escHtml(p.sin)+'</pre></div>'",
  "    +'<div class=\"sec\"><div class=\"sh\">样例输出</div><pre class=\"sample\">'+escHtml(p.sout)+'</pre></div></div>'",
  "    +(p.hint?'<div class=\"sec\"><div class=\"sh\">提示</div><div class=\"pb\">'+escHtml(p.hint).replace(/\\n/g,'<br>')+'</div></div>':'')",
  "    +'</div>';",
  "  const sol = p.hasSol ? '<div class=\"card solcard\">'+p.sol+'</div>' : '<div class=\"card solcard\"><div class=\"todo\">本题题解待补。</div></div>';",
  "  detailEl.innerHTML=stmt+sol;",
  "  Array.prototype.forEach.call(detailEl.querySelectorAll('button.copy'),function(b){",
  "    b.addEventListener('click',function(){",
  "      const code=b.parentNode.parentNode.querySelector('code').innerText;",
  "      navigator.clipboard.writeText(code).then(function(){b.textContent='已复制';setTimeout(function(){b.textContent='复制';},1200);});",
  "    });",
  "  });",
  "  renderList(searchEl.value);",
  "  window.scrollTo(0,0);",
  "}",
  "function route(){",
  "  const h=(location.hash||'').replace('#','').trim();",
  "  if(h){const id=Number(h);if(!isNaN(id)&&id>0){select(id);return;}}",
  "  if(DATA.problems.length) select(DATA.problems[0].id);",
  "}",
  "searchEl.addEventListener('input',function(){renderList(searchEl.value);});",
  "searchEl.addEventListener('keydown',function(e){",
  "  if(e.key==='Enter'){e.preventDefault();const a=filtered(searchEl.value)[0];if(a){location.hash='#'+a.id;}}",
  "});",
  "window.addEventListener('hashchange',route);",
  "renderList('');",
  "route();",
].join("\n");

const html = (`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ZZULI OJ 1000–1199 题解库</title>
<style>
:root{--bg:#f5f6f8;--card:#fff;--fg:#1f2430;--muted:#6b7280;--accent:#0b63c5;--line:#e3e6ea;--code:#0f172a;}
*{box-sizing:border-box}
body{margin:0;font-family:system-ui,"Microsoft YaHei",sans-serif;background:var(--bg);color:var(--fg);font-size:15px;line-height:1.75}
header{position:sticky;top:0;z-index:10;background:#fff;border-bottom:1px solid var(--line);padding:10px 18px;display:flex;gap:14px;align-items:center;flex-wrap:wrap}
header h1{font-size:17px;margin:0;white-space:nowrap}
header .sub{color:var(--muted);font-size:12.5px}
#search{flex:1;min-width:220px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;font-size:14px;outline:none}
#search:focus{border-color:var(--accent)}
#count{color:var(--muted);font-size:12.5px;white-space:nowrap}
#app{display:grid;grid-template-columns:320px 1fr;align-items:start}
aside{position:sticky;top:57px;height:calc(100vh - 57px);overflow:auto;background:#fff;border-right:1px solid var(--line)}
#list{display:flex;flex-direction:column}
.item{display:flex;align-items:center;gap:8px;padding:7px 12px;text-decoration:none;color:var(--fg);border-bottom:1px solid #f0f1f3;font-size:13.5px}
.item:hover{background:#f0f6ff}
.item.active{background:#e5f0ff;box-shadow:inset 3px 0 0 var(--accent)}
.item .pid{color:var(--accent);font-family:ui-monospace,Consolas,monospace;width:44px;flex:none}
.item .ptitle{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.item.nosol .pid{color:#9aa3af}
.dot{width:7px;height:7px;border-radius:50%;background:#d1d5db;flex:none}
.dot.ok{background:#16a34a}
main{padding:18px 22px 80px;max-width:1000px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:18px 20px;margin-bottom:16px}
.ttl{font-size:20px;margin:0 0 10px}
.badges{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
.badge{background:#eef2f7;color:#374151;border-radius:999px;padding:2px 10px;font-size:12px}
.badge.tag{background:#e8f5e9;color:#1b5e20}
.badge.link{background:#e3f0ff;color:var(--accent);text-decoration:none}
.warn{background:#fff7e6;border:1px solid #f5d9a8;color:#8a5a00;padding:8px 12px;border-radius:8px;margin-bottom:12px;font-size:13px}
.sec{margin:14px 0}
.sh{font-weight:700;font-size:14px;color:#111827;border-left:3px solid var(--accent);padding-left:8px;margin-bottom:6px}
.pb{color:#333c4d}
.cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}
pre.sample{background:#f7f8fa;border:1px solid var(--line);border-radius:8px;padding:10px 12px;overflow:auto;font-family:ui-monospace,Consolas,monospace;font-size:13px;margin:0}
.solcard h1{font-size:19px;border-bottom:2px solid var(--line);padding-bottom:8px}
.solcard h2{font-size:16.5px;margin-top:22px;color:#0b3d78}
.solcard h3{font-size:15px}
.solcard blockquote{border-left:3px solid #cbd5e1;margin:8px 0;padding:2px 12px;color:var(--muted);font-size:13px;background:#fafbfc}
.solcard code{background:#eef2f7;border-radius:4px;padding:1px 5px;font-family:ui-monospace,Consolas,monospace;font-size:13px}
.codewrap{margin:10px 0;border-radius:10px;overflow:hidden;border:1px solid #1e293b}
.codebar{display:flex;justify-content:space-between;align-items:center;background:#1e293b;color:#cbd5e1;padding:5px 12px;font-size:12px}
.codebar .copy{background:#334155;color:#e2e8f0;border:0;border-radius:6px;padding:3px 10px;cursor:pointer;font-size:12px}
.codebar .copy:hover{background:#475569}
pre.code{margin:0;background:var(--code);color:#e2e8f0;padding:14px 16px;overflow:auto;font-family:ui-monospace,Consolas,monospace;font-size:13.5px;line-height:1.65;tab-size:4}
pre.code code{background:transparent;padding:0;border:0;border-radius:0;font-size:inherit;color:inherit;font-family:inherit;white-space:pre}
.solcard table{border-collapse:collapse;margin:10px 0}
.solcard th,.solcard td{border:1px solid var(--line);padding:5px 10px;font-size:13.5px}
.solcard ul{padding-left:22px}
.todo{color:var(--muted);padding:8px 0}
.muted{color:var(--muted)}
@media(max-width:860px){#app{grid-template-columns:1fr}aside{position:static;height:auto;max-height:45vh;border-right:0;border-bottom:1px solid var(--line)}main{padding:14px}.cols{grid-template-columns:1fr}}
</style>
</head>
<body>
<header>
  <h1>ZZULI OJ 题解库 <span class="sub">1000–1199</span></h1>
  <input id="search" placeholder="搜索题号 / 标题 / 考点 / 正文（回车跳转第一条）" autocomplete="off">
  <span id="count"></span>
</header>
<div id="app">
  <aside><div id="list"></div></aside>
  <main id="detail"></main>
</div>
<script>
@@SCRIPT@@
</script>
</body>
</html>`).replace("@@SCRIPT@@", script);

fs.writeFileSync(path.join(ROOT, "index.html"), html, "utf8");
console.log("INDEX.md + index.html 已生成: 题目 " + rows.length + " 道, 已写题解 " + rows.filter((r) => r.hasSol).length + " 道, html " + html.length + " 字节");

# ZZULI ACM OJ 题解库（题号 1000–1199）

> 对象：郑州轻工业大学 ACM 在线评测系统 <https://acm.zzuli.edu.cn>
> 范围：**前 200 道练习题 = 题号 1000–1199**（其中 1040 / 1041 / 1042 / 1053 仅比赛内可见，公网抓不到题面）

## 怎么随时看 / 怎么按题号查

### 方式一：查题号（推荐）

1. 打开 [index.html](index.html)（双击即可，不用联网、不用起服务器）；
2. 顶部搜索框输入 **题号**（如 `1004`）或**标题关键词**（如 `鸡兔`），回车跳到第一条；
3. 左侧列表点任意一题，右侧同时显示**原题面**（描述/输入/输出/样例）和**题解**（题意/思路/参考代码/易错点）；
4. 地址栏形如 `index.html#1004` 的链接可直接分享/收藏到某一题；右上「去 OJ 提交」直达原题。

### 方式二：看 Markdown

- 总索引：[INDEX.md](INDEX.md)（表格：题号 / 题目 / 难度 / 考点 / 题解 / 原题面 / 状态）
- 单题题解：`solutions/<题号>.md`；原题面：`problems/<题号>.md`

## 目录结构

| 路径 | 说明 |
|------|------|
| `index.html` | 自包含的可搜索查看器（原题面 + 题解都在里面，离线可用） |
| `INDEX.md` | Markdown 版总索引 |
| `solutions/<题号>.md` | 每题一份题解（题意 / 思路 / 参考代码 / 易错点） |
| `problems/<题号>.md` | 从 OJ 抓下来的原题面 |
| `data/problems.json` | 结构化题面数据（供生成器使用） |
| `data/verify-report.json` | 最近一次自动校验结果 |
| `tools/fetch-problems.mjs` | 抓题面（`node oj-zzuli/tools/fetch-problems.mjs 1000 1199`） |
| `tools/verify-solutions.mjs` | 校验：抽代码 → gcc 编译 → 跑样例 → 比对输出 |
| `tools/build-index.mjs` | 重新生成 INDEX.md 与 index.html |
| `SOLUTION_FORMAT.md` | 题解格式规范（撰写者必读） |

## 常用命令

```powershell
# 校验某个区间（会打印每个失败题号的原因）
node oj-zzuli/tools/verify-solutions.mjs 1000 1199

# 重新生成索引与查看页（新增/修改题解后执行）
node oj-zzuli/tools/build-index.mjs

# 重新抓取题面（需要联网）
node oj-zzuli/tools/fetch-problems.mjs 1000 1199
```

## 质量保证

每道题的参考代码都经过**自动校验**：从题解里抽出唯一的 C 代码块 → `gcc -std=gnu99` 编译 →
用 OJ 的样例输入运行 → 输出与样例输出逐行比对（忽略行尾空白和末尾空行）。
校验报告见 `data/verify-report.json`。

## 分工

- 1000–1049：逐题撰写
- 1050–1199：先批量生成初稿，再统一回收、自动校验（见上节）
- 全流程规范见 [SOLUTION_FORMAT.md](SOLUTION_FORMAT.md)

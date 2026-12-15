# MORPHÉ · 英法双语词形练习室

为「英语专业 + 二外法语」学习场景做的词汇变形练习工具：一边练**英语词性转换**，一边练**法语直陈式现在时变位**。把词形变化从零散的记忆点，变成可以按组抽取、当场批改、错题反复重做的练习流程。

纯静态网页，零依赖、零构建、无外部请求；双击 `index.html` 即可使用，也可以直接托管到 GitHub Pages。

![MORPHÉ 首页](docs/screenshots/home-en.webp)

## 功能

| 模块 | 说明 |
| --- | --- |
| 双模式切换 | **English · 词性转换**（45 题）与 **Français · 直陈式现在时**（40 题）。切换后整套界面配色、题型说明、示例、题库与错题本都会跟着切换 |
| 随机出题 | 内置基础词库，可选 5 / 10 / 15 / 20 题；从题库中随机抽取且同一组内不重复，也可以练「我的词库」，或直接重做错题 |
| 即时判分 | 每题提交后立刻批改：答对标绿、答错标红并抖动，同时显示你的答案、正确答案和解析；不会做可以点「不会，揭晓答案」。练习最后给出得分、正确率、用时与逐题复盘 |
| 错题本 | 答错自动收录，记录错误次数、上次作答、解析与最近出错时间；支持单题重做、全部重做、移出、清空；重做时答对会自动移出 |
| 自定义词库 | 支持逐行文本或 JSON 导入自己的题目，逐题校验、自动去重，内置可下载的示例文件；EN / FR 词库互相独立，可一键清空 |

细节：

- **多答案宽容判分**：一题可登记多个正确写法（如 `organize` / `organise`、`judgment` / `judgement`），提交时忽略首尾空格、连续空白、大小写、弯直引号与 Unicode 组合差异。
- **空答案保护**：没写就提交会抖动提示，不会直接把空答案记成错题；确实不会时再选「不会，揭晓答案」。
- **退出保护**：练习中途点「退出练习」或切换导航会先确认，避免误触丢失进度；已作答的题目、统计与错题在每题提交时就已经保存。
- **答题即反馈**：反馈出现后焦点自动落在「下一题」按钮，直接按 `Enter` 就能进入下一题；桌面端开局自动聚焦输入框。
- **本地存储与降级**：错题本、统计、自定义词库和上次模式都存在浏览器 `localStorage`；若浏览器禁用存储，顶部会出现提示条，功能退回本次会话内可用。
- **模态框可访问性**：`role="dialog"`、`aria-modal`，支持 `Esc` 关闭、`Tab` 焦点陷阱、点击遮罩关闭，关闭后焦点回到触发按钮。
- **响应式**：手机、平板、桌面分别适配；已被验证在 320–1920px 宽度下无横向溢出。

| 答对反馈 | 答错反馈（法语模式） |
| --- | --- |
| ![答对](docs/screenshots/quiz-correct.webp) | ![法语答错](docs/screenshots/quiz-fr.webp) |

| 结果与逐题复盘 | 错题本 |
| --- | --- |
| ![结果页](docs/screenshots/result.webp) | ![错题本](docs/screenshots/wrongbook.webp) |

| 导入自定义词库 | 法语模式首页 |
| --- | --- |
| ![导入](docs/screenshots/import.webp) | ![法语首页](docs/screenshots/home-fr.webp) |

<p>
  <img src="docs/screenshots/mobile-home.webp" width="30%" alt="移动端首页">
  <img src="docs/screenshots/mobile-feedback.webp" width="30%" alt="移动端答错反馈">
  <img src="docs/screenshots/mobile-wrong.webp" width="30%" alt="移动端错题本">
</p>

## 快速开始

### 方式一：直接打开（最快）

下载本仓库后双击 `index.html`。所有功能（随机组卷、判分、错题本、自定义词库）都在浏览器本地运行，无需联网、无需服务器。

### 方式二：本地静态服务器

```bash
# 在仓库根目录执行
python3 -m http.server 8080
# 然后访问 http://localhost:8080
```

### 方式三：部署到 GitHub Pages

1. 新建仓库，把本目录的全部文件推送到默认分支（`main`）。
2. 打开仓库 **Settings → Pages**。
3. **Build and deployment** 选择 `Deploy from a branch`，分支选 `main`，目录选 `/ (root)`，保存。
4. 一两分钟后访问 `https://<你的用户名>.github.io/<仓库名>/`。

页面资源全部为相对路径，无需构建、无需改配置。

## 使用说明

### 练一组题

1. 在首页「练习设置」里选模式：**English · 词性转换** 或 **Français · 直陈式现在时**。
2. 选题量（5 / 10 / 15 / 20）和题库来源（内置题库 / 我的词库）。若题库题量少于所选数量，会按题库实际题量组卷并在下方说明。
3. 点「开始随机练习」。每题在横线处填入正确词形，按 `Enter` 或点「提交」批改。
4. 看反馈里的正确答案与解析，按 `Enter` 或点「下一题」继续；不会就点「不会，揭晓答案」。
5. 全部做完进入结果页：大分数、正确率、用时、本次题量 / 答对 / 答错，以及逐题复盘。可直接「重做本次错题」或「再练一组」。

### 错题本

- 顶部导航「错题本」可随时进入，EN / FR 分开显示，最近出错的排在前面。
- 每张错题卡显示：模式、错误次数、原题、上次作答（划线）、正确答案、解析、最近出错时间。
- 操作：**重做这题**、**移出**、**重做全部错题**、**清空当前错题**（需确认）。
- 在错题本里重做并答对，该题会自动移出，结果页会告诉你移出了几道；再次答错则错误次数继续累计。
- 某模式没有错题时显示空状态，可直接「去练一组」。

### 键盘操作

| 场景 | 按键 |
| --- | --- |
| 答题阶段 | 在输入框输入后按 `Enter` 提交 |
| 反馈阶段（焦点在「下一题」按钮上） | `Enter` 进入下一题 / 查看结果 |
| 弹窗打开 | `Esc` 关闭；`Tab` / `Shift + Tab` 在弹窗内循环 |
| 结果页、错题本 | `Tab` 在按钮间移动，`Enter` 触发 |

## 自定义词库

在首页右侧或设置区点「导入 / 管理词库」打开弹窗，可以粘贴文本、选择 `.json` / `.txt` 文件（300 KB 以内），也可以先点「下载 JSON 示例」照着改后再导入。导入的内容按模式分开保存，导入成功后会自动切到「我的词库」。

### 格式一：逐行文本

每行一题，用竖线 `|` 分隔 3–5 个字段；空行与 `#` 开头的注释行会被忽略：

```text
题干（含一个 ___） | 基础词 / 动词原形 | 答案 | 提示（可选） | 解析（可选）
```

示例（英语）：

```text
The editor praised the ___ (clear) of the argument. | clear | clarity | 名词 · the ... of | clear 变为名词 clarity，表示“清晰”。
The findings ___ (emphasis) the need for caution. | emphasis | emphasize/emphasise | 动词 · 主语为复数 | emphasis 变为动词 emphasize（英式 emphasise），主语 findings 为复数，用动词原形。
```

示例（法语）：

```text
Vous ___ le français depuis deux ans. | étudier | étudiez | vous · 第一组 -er | étudier 的 vous 现在时是 étudiez。
```

### 格式二：JSON

JSON 数组，每个元素一道题：

```json
[
  {
    "prompt": "Her ___ (confident) grew during the presentation.",
    "lemma": "confident",
    "answer": "confidence",
    "hint": "名词 · 所有格后",
    "explanation": "confident 去 t 加 -ce 构成名词 confidence，表示“自信”。"
  }
]
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `prompt`（或 `sentence`） | 是 | 题干，必须**恰好包含一个**由 2 个及以上下划线组成的填空位（如 `___`），最多 500 字符 |
| `lemma`（或 `base` / `word`） | 是 | 基础词 / 动词原形，最多 40 字符 |
| `answer` 或 `answers` | 是 | 答案；字符串可用 `/` 分隔多个可接受写法，`answers` 可直接给数组；每个答案最多 60 字符 |
| `hint` | 否 | 提示，最多 80 字符；缺省时英语题为「自定义题目 · 注意句法位置」，法语题为「自定义题目 · 注意主语人称」 |
| `explanation` | 否 | 解析，最多 600 字符；缺省为「复习词形：lemma → answer。」 |

### 校验规则

- 一次最多导入 300 题；全部校验通过才会写入，有任何一题不合法都不会导入，弹窗内会列出具体到第几题的错误原因（最多显示 8 条）。
- 每道题会按「题干 + 答案」生成稳定 ID；重复导入同一道题会被跳过，并在提示中告诉你跳过几道；全部重复时会提示无需重复导入。
- 同一模式下「我的词库」的题量少于所选题量时，本次按实际题量抽取。
- 「清空当前自定义词库」只清空当前模式的题库并回到内置题库，已收进错题本的题目快照不受影响。

## 判分与错题规则

```text
判分：用户答案与 item.answers 中任意一个经规范化后完全相等 → 正确
规范化：去首尾空白 → 连续空白折叠为一个空格 → 弯引号转直引号 → 转小写 → Unicode NFC
```

- 大小写不敏感（`Widen`、`widen` 都算对）；句末多余空格、多个空格不影响判分。
- 法语重音符号是词形的一部分（`étudiez` 与 `etudiez` 不等价），这是有意的：变位练习需要把重音写对。
- 空答案提交会被拦截并提示；选择「不会，揭晓答案」时按"未作答"处理：判错、收录进错题本，上次作答记为「（未作答）」。
- 全局统计按「题次」累计：每提交一题，累计作答 +1，答对则正确次数 +1，首页显示「累计作答 / 平均正确率 / 待复习错题」。
- 错题按模式分开保存；同一题再次答错时错误次数 +1、更新上次作答与时间；答对则整条移出。

## 内置题库

两套题库都在 [`js/banks.js`](js/banks.js) 中，通过 `window.MorpheBanks = { en, fr }` 暴露，每题结构为：

```js
item('en-015',
  "The author's ___ (judge) of the situation seems too harsh.", // 题干，恰好一个 ___
  'judge',                                                       // 基础词 / 动词原形
  'judgment',                                                    // 首选答案
  '名词 · 所有格后',                                              // 提示
  'judge 去 e 加 -ment 构成名词 judgment；英式英语也可拼作 judgement。', // 解析
  ['judgement']                                                  // 可选：其他可接受写法
)
```

| 题库 | 数量 | 覆盖内容 |
| --- | --- | --- |
| English · 词性转换 | 45 题 | 名词后缀（`-tion` `-ment` `-ness` `-ity` `-ce` `-th`）、形容词后缀（`-al` `-ful` `-ive` `-able` `-ic`）、动词化（`en-`、`-en`、`-ize/-ise`、`-ify`）、副词（`-ly`）、否定前缀（`in-` `im-` `un-`）等；多题同时接受英式与美式拼写（如 `organize` / `organise`） |
| Français · 直陈式现在时 | 40 题 | 第一组 `-er`（含 `manger` `commencer` 拼写变化、`préférer` `acheter` 重音变化）、第二组 `-ir`（`finir` `choisir` `réussir`）、常见第三组不规则动词（`être` `avoir` `aller` `faire` `venir` `prendre` `voir` `pouvoir` `vouloir` `devoir` `savoir` `dire` `lire` `écrire` `boire` `mettre` `partir` `sortir` `dormir` `connaître` `attendre` `répondre` `croire`） |

如何增改题目：

1. 在 `js/banks.js` 里对应的数组后追加（或修改）一条 `item(...)`，保证 `id` 唯一、题干里恰好一个 `___`。
2. 多写法用最后一个参数 `alternatives` 传入，例如 `['emphasise']`。
3. 刷新页面即可；首页的题量、组卷、判分与错题本都会自动使用新题库。

## 数据存储与隐私

- 所有数据只保存在**当前浏览器**的 `localStorage` 中，不上传、不联网、无账号、无统计脚本。

| 键 | 内容 |
| --- | --- |
| `morphe.wrong.v1` | 错题本：`{ en: [...], fr: [...] }`，含错误次数、上次作答、解析与时间 |
| `morphe.stats.v1` | 累计统计：`{ answered, correct }` |
| `morphe.custom.v1` | 自定义词库：`{ en: [...], fr: [...] }` |
| `morphe.mode.v1` | 上次使用的模式（`en` / `fr`） |

- 清除数据：在浏览器中清除本站点数据，或在错题本里「清空当前错题」、在导入弹窗里「清空当前自定义词库」。
- 若浏览器禁用了存储（如部分隐私模式），页面顶部会出现「本地存储不可用」提示，练习与错题本仍可在本次会话内使用，但关闭页面后不会保留。
- 换浏览器、换设备或清除站点数据后记录不会同步——这是纯本地工具的取舍。

## 项目结构

```text
project-2-morphe/
├── index.html              # 页面骨架：头部导航、存储提示、#app 挂载点、弹窗根、toast、noscript
├── styles.css              # 全部样式（点阵纸背景、粗描边与硬阴影、EN 钴蓝 / FR 珊瑚红主题、响应式）
├── js/
│   ├── banks.js            # 内置题库：EN 45 题 + FR 40 题（window.MorpheBanks）
│   └── app.js              # 应用逻辑：状态机、组卷、判分、错题本、自定义词库、存储、键盘与焦点
├── docs/screenshots/       # README 用预览截图
├── LICENSE
└── .gitignore
```

- 两个脚本都是普通 `<script defer>`，不使用 ES Module、不发起任何网络请求。
- 视图由 `renderApp()` 按状态整体重绘（`home` / `quiz` / `result` / `wrong` + 模态框），事件用委托绑定在 `#app` 与 `#modalRoot` 上；页面配色由 `body[data-mode]` 驱动。
- 字体为系统字体栈，图标全部是内联 SVG，favicon 为 data URI。

## 浏览器兼容

在最新版 Chrome / Edge / Chromium 上完整测试（桌面 1440px、平板 768–1024px、手机 320–390px）；Firefox、Safari 近两年的版本使用到的能力（`Set`、`Map`、模板字符串、`Array.prototype.includes`、CSS 自定义属性与 Grid）均被支持。不支持 IE。

## 已知限制

- 仅覆盖「英语词性转换」与「法语直陈式现在时」两类题型，没有听力、拼写整句或其它时态。
- 判分基于字符串规范化匹配，不接受同义改写；法语变位需要写对重音和拼写（如 `préfère`、`commencent`）。
- 错题与统计只保存在当前浏览器，不同步、不跨设备；自定义词库上限为 300 题/次。
- 内置题库为学习高频词，不等于完整考纲词表。

## License

[MIT](LICENSE)

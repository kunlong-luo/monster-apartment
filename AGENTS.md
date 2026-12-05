# 怪物公寓当前工程约束

## 唯一正式路由
`/`、`/apartment/`、`/workshop/`、`/town/`、`/orders/`、`/characters/`、`/warehouse/`。

禁止重建 `/classic`、`/legacy`、`/survival`、`/workshop-lab` 和独立 V2 HTML 游戏。

## 技术分工
- Next.js 16、React 19、TypeScript（strict）及 Tailwind CSS v4 负责 UI。
- Motion for React 管临时交互动效；PixiJS 8 管 2D 场景和环境粒子。
- R14 统一经营：`engine/src/workshop-engine.ts` 及其领域模块是公寓、工坊、市集、委托的唯一经济与时间来源；退役 Cozy V1 住房小游戏，禁止恢复独立租金、星币和时钟。
- `engine/src/runtime.ts`、`engine/src/workshop-lab-stage.ts` 是当前工坊 Pixi 资源，不是旧页面。
- 工坊原存档键不得擅自清除或更换；旧 Cozy V1 原始记录保留只读导出，未经批准不换算余额、不删除玩家数据。人物剧情与收藏的专项存档保持兼容。
- 保持满屏绘景与小型 HUD；不增加重复菜单、无意义按钮或整页长滚动后台。
- 只为七个当前路由维护 Vitest 与 Playwright 测试。
- 只有质量检查与 Pages 部署均成功后才声称已上线。


## 默认研发原则：成熟依赖优先、快速迭代（长期有效）
- **优先复用成熟方案，不重复造轮子**：每次设计新功能，先确认现有 Next.js / React / Tailwind / Motion / PixiJS / Zustand / Dexie / Lucide 是否已有可靠实现；若没有，再选择维护活跃、社区广泛验证的稳定库或官方插件。不要为了少量简单逻辑随意增加依赖。
- **可以直接采用符合条件的稳定库**：重点核对维护情况、许可证、安全公告、TypeScript 支持、包体积、移动端性能、Next.js 静态导出及 GitHub Pages 子路径兼容性；锁定可复现版本并记录选择理由。不追逐尚不稳定的新版本，不为换库而破坏存档、交互或视觉基线。
- **优先集成而非自研复杂基础设施**：动画、图标、状态管理、缓存与持久化、图片加载、绘图、路由、表单等领域优先选择既有成熟能力；自研代码只保留游戏独有的领域规则、创意玩法和必要胶水。
- **前期测试精简、风险分层**：普通提交只要求 TypeScript、Lint、核心 Vitest、必要的依赖与美术检查、Next 静态构建、资源路径审计、Pixi 类型与构建；不再把全量 Playwright E2E 设为每次提交/Pages 自动部署的硬门槛。
- **关键改动做定向验证**：修改抽卡概率/资源扣除、存档迁移、支付性质操作、路由、图片兼容性或核心玩法时，补最小相关单测；需要浏览器行为的改动可单独跑少量 Playwright 冒烟，避免“完全不测”。
- **阶段/里程碑再做完整 E2E**：在准备正式版本、重大玩法变更、发布基线或 UI 人工视觉审核时，使用 GitHub Actions 手动触发 `Gameplay Browser Review` 的 `full` 选项；日常可手动选择 `smoke`。完整 E2E 失败不忽视，但日常研发不等待它。
- **只保留有价值的测试**：优先测试真实输出/行为和数据不变量，不为满足脆弱的源码字符串断言而限制重构；禁止通过删除真正的安全/存档检查来提速。
- **交付必须玩家可见**：视觉改动给出确切页面入口与版号；涉及截图的阶段审核输出真实浏览器截图；区分“代码已提交”“CI 已通过”“Pages 已部署”，不可混称。
- **用户体验基线不变**：按既定黑紫酒红/细金原图布局，保持中央绘景、精致人物、角落 HUD、七条正式路由和原存档；优先解决真实错误，不堆无意义的按钮。
- **每次新对话参与本仓库工作前，先阅读本文件**。这份仓库规则用于跨会话延续研发约定；不要仅依赖聊天记忆。

## 设计工作流与 Impeccable（项目常驻）

- 开始任何 PC 或移动端 UI 修改前先读 `PRODUCT.md` 和 `DESIGN.md`。已批准的酒红、紫黑、细金、全屏绘景与中央人物构图不能被通用 SaaS 风格覆盖。
- 仓库已固定 `vendor/impeccable` 官方 Git 子模块和 `.agents/skills/impeccable` 链接；首次 clone 执行 `git submodule update --init --recursive` 后由支持的编码代理读取官方 `SKILL.md`。完整流程与 Hook 安全限制见 `docs/IMPECCABLE.md`。
- 默认依次 `critique → polish → audit`；不要为局部美化改动抽卡概率、存档或路由。禁止 Sparkles / WandSparkles 等闪光星 icon；请使用 Diamond、MoonStar、Crown、Gem 等语义图标。
- 新版卡面不展示「CG 制作中」等开发者话语；要在代码与文档中诚实保留“肖像过渡，尚无正式全身 CG”的资源事实。
- 改动后执行 `pnpm check:design`；涉及布局须用真实 1440×900 与 390×844 浏览器截图验收，不等同于自动 Hooks 已启用。

## V3.77 · 单一设计系统
唯一 UI 色板由 `app/layout.tsx` 引入 `gothic-premium-tokens.css` 的 `:root`；`--moon-ui-*`、Tailwind `--color-gothic-*` 不允许另起颜色定义。通用导航、按钮、资源胶囊、弹窗、面板请复用 `gothic-hud.tsx` 和全站材质变量；各页面允许独立的绘景、角色和稀有度语义色。禁止 Sparkles/WandSparkles。每次提交跑 `pnpm check:design` 与质量检查，跨页面修改运行至少一个真实 PC 视觉浏览器检查。

## 跨会话快速迭代统一入口（2026-11-22）

- **先读 [文档索引](docs/README.md)**，按 [快速迭代执行手册](docs/engineering/ITERATION-PLAYBOOK.md) 做最小可见切片、风险分层检查、证据化交付。
- 现行缺口与风险登记在 [2026-11-22 台账](docs/engineering/GAP-REGISTER-2026-11-22.md)；任何 `DONE` 都需用对应页面、源码/资源清单、CI SHA 与必要人审验证。
- V0.x 原型计划、旧 Phaser/Vite 技术记录已退役至[固定 Git 历史](https://github.com/kunlong-luo/monster-apartment/tree/f3a3b708f4ae8cda2ef1d4ee9088c71c9eef36ac/docs)；以当前 PRODUCT、DESIGN、架构及最新 ADR 为准，不恢复旧原型路由或数值。
- 2026-12-05：PR #65 已按固定候选完成 U16 主线整合、正式部署及线上七路由内容核验；历史分支经祖先核查后已清理，实际仅 `main`。后续默认在 main 小步研发，不再新建长期候选分支，不得绕过高风险改动的验收、发布门槛或实际分支规则；不能在提交前获得必要验证时停止推进，需新临时候选时先获用户授权。主线保护以 GitHub 实际规则及 Issue #9 为准；直接提交不是保护机制的替代。唯一当前任务见风险台账。

## 任务停止与收口规则（长期有效）

- 开始任务时冻结范围、完成条件与证据；仅修复破坏当前验收条件的阻塞缺陷。非阻塞美术/体验/性能欠账登记原台账或 Issue，不滚入当前任务。
- 同一问题连续三次验收失败，停止试探性修补，单独定位根因、复现与证据，再决定最小修复；不降低安全/存档/零 flaky 门禁。
- 原定条件全部满足即关闭任务，不主动扩展优化；代码未变且 SHA 相同的有效 CI 不重复执行。新 SHA 按风险与当前里程碑的实际门禁独立核验，不把旧 SHA 写成新 SHA 已通过。
- 一个原子任务一个会话；在现行台账写明证据、残余缺陷、下一唯一任务与玩家验收入口。规则只维护主规范，历史细节使用固定 Git SHA，不新建重复报告、不用文档数量代替交付。
- 正式合并/上线仍受同 SHA CI、实际人工验收及主线 Quality/Pages 约束；见[执行手册](docs/engineering/ITERATION-PLAYBOOK.md)。

## 美术资源统一管理（R12.52）

- 新增、迁移、删除原画前先读 [美术资源总目录](docs/ART-RESOURCE-CATALOG.md) 与 [源图清单](art-sources/source-catalog.json)。角色/用途稳定目录，英文小写连字符；不要重新建立批次号目录。保留原始 PNG、来源与哈希；候选不等于 production。
- 删除或改名正式、审稿及 Pixi 资源前，核对实际代码、动态路径、CSS、manifest、测试与文档链接，保留必要回退；重复临时媒体不入 Git。先修改引用再删除旧路径，不能绕过人审与原生像素门槛。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->


## 目录约束（R12.74）
根目录职责见 README，新增一级目录必须先明确唯一责任并同步更新 `scripts/audit-repository-layout.mjs`、README 和设计/工程文档；禁止恢复 `.aistudio/`、`management/`、`artwork/`、`docs/prototypes/` 及旧平台 metadata.json。活跃任务仅 GitHub Issues + 当前风险台账，历史版本使用固定 Git SHA 追溯，不再另存重复计划或未运行原型。`engine/` 是工坊运行时；旧 `v2/` 根目录退役，禁止恢复。


R12.75：工坊设备美术规范统一至 `docs/design/WORKSHOP-ASSET-SPEC.md`；禁止在 `engine/docs/` 新建文档。目录治理执行 `pnpm audit:engine-paths`，逐项检查非字面路径、脚本工作目录、导出产物及部署；保存键和浏览器公开 URL 不随源码目录更名。

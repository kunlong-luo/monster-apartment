# 当前架构（R12.91 复审）

现行架构以 V3.109.0、R12.90 主线 `ef5aa5bc01c2d54d52ab7a666ebe3dcafaff7132` 为证据基线。实际 Quality 92/92 组件及样式可达、19 份 CSS、321/321 Vitest；历史实现记录不用于推断当前资产或数量。评分及后续重构优先级见[风险台账](engineering/GAP-REGISTER-2026-11-22.md)。

- Next.js App Router + React + TypeScript strict + Tailwind CSS v4 + Motion；PixiJS 8 独立工坊运行时。根 `package.json` 声明 Zustand 与 Dexie；依赖声明不等同全站实际用法，未完成逐模块使用审计，不再断言不存在。
- 七个游戏路由见[根 README](../README.md)；研究页独立。根布局挂载共享导航、过渡、错误边界、发布提示和工坊自动运行。现行大厅采用顶角地图而非旧底部 Dock，见[现行视觉合同](design/R12-37-CURRENT-VISUAL-CONTRACT-2026-11-24.md)。
- R14.1-U 候选：公寓与工坊统一读取 `engine/src/workshop-engine.ts` 的经营快照，旧 Cozy V1 独立运行退役；旧记录只读保留，不自动兑换。人物收藏和剧情独立领域数据暂保持兼容；本候选尚待完整发布门禁。U04 在共享 HUD 删除旧幸福度/入住图标分支，并在现有 `pnpm audit:engine-paths` 增加退役住房名称、路径和旧键的专项报告/门禁；历史文档及旧档保护测试不属于第二经营引擎，既有只读导出边界保留。U05 已通过专项自动验收（e088d41）：删除四份 CSS 中已退役住房抽屉、警告/救援、旧房门入住状态及专属动画样式；共享故事面板、现行四位人物房门、绘景、研究模式、可达焦点及减弱动效规则保留。现有路径审计对旧住房表现标识新增全仓文本门禁；同 SHA Quality、桌面/手机真实 Chromium、像素和完整玩法已通过；详见风险台账。文本审计不证明任意动态拼接或 CSS 全覆盖，截图已归档但尚未人工阅图。
- `engine/src/runtime.ts`、`engine/src/workshop-lab-stage.ts`、`engine/scripts/build.mjs` 与 `engine/art/` 是当前 Pixi sidecar，不得按名称清除。
- 当前 19 份 CSS（含 `app/globals.css`），全局视觉 token 为 `src/components/game/gothic-premium-tokens.css`。布局导入 tokens、globals、red-gold、desktop-ui；大厅导入 lobby、polish、reference-layout、lobby-navigation；共享导航和图鉴分别导入自己的样式，工人房间仍导入 polish。未证明全量 CSS 规则使用情况，不据数量删除。
- 正式欢迎图/大厅 V4、四间房间观景、PC 工坊与街区新绘景的实际路径见[资源目录](ART-RESOURCE-CATALOG.md)。生产、过渡、审稿、回退分开。房间故事热点与观景层分离；Pixi 精密建造、手机与旧档保持。
- 工程验证按 [迭代手册](engineering/ITERATION-PLAYBOOK.md)，以实际 CI SHA 与浏览器结果为准。

## R12.68 · 组件引用关系

当前已为 app/src、测试、脚本及 Pixi 代码建立只读 [组件引用审计](../scripts/audit-component-usage.mjs)，使用现有 TypeScript AST、tsconfig 路径解析与 CSS 导入关系。结果区分 app 可达、辅助可达、待审不可达；不据文件名删除。R12.68 [实际 CI 日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45374117852/job/138375617179) 扫描 330 文件、11 app 根、94 模块：93 可达、1 不可达、0 辅助独占，未解析本地引用及未知动态导入均为 0。CSS 选择器级覆盖与非字面量动态引用需后续独立审查。操作规范见[迭代手册](engineering/ITERATION-PLAYBOOK.md)。

## R12.69 · 删除旧召唤与重复图鉴

删除 `src/components/game/character-summon-reveal.tsx`（唯一审计不可达，0 入边），保留 `SummonRitualModal` → `SummonResultStage` → `CharacterContractCard`；现有结果对话框和单抽/十连结算契约不变。`MoonworkWorld` 的正式调用者只传 town/orders/warehouse；`app/characters/page.tsx` 使用 `CharactersSceneRouter` → `CharacterGalleryScene` / `GothicSummonScreen`，原 `world-characters.tsx` 仅因旧分支静态导入而可达。本轮收窄 `WorldArea`，删除该分支、旧房间 URL 手工状态、旧图鉴组件，并从 `gothic-world.css` 删除 31 条仅匹配旧 `.mw.mw-gothic[data-area="characters"]` 根的规则；现行图鉴根为 `.cg-scene`。无范围限定的选择器、19 个 CSS 文件、现有页面样式及其他资源暂保留，等待独立覆盖审查。首轮 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45374555765) 的静态导出/Pixi/类型/Lint通过，Vitest 319/320；旧迁移测试通过 readFileSync 直接读取已删图鉴（未被 import 图覆盖），Pages 跳过。R12.70 前置修复将断言迁往现行图鉴真实派工链接，保留订单/仓库/旧选择器检查，明确禁止恢复旧文件；后续 R12.70 Quality 三项作业均成功，Vitest 321/321，修复已验证；浏览器和 Pages 独立核对。

## R12.71 · 字节与引用门禁

基线 [R12.70 checks](https://github.com/kunlong-luo/monster-apartment/actions/runs/45375073618/job/138379023352)：328 文件、92 组件及样式、91 app 可达、1 不可达（character-adornment）、0 未解析/未知动态引用。由于 R12.69 遗漏了 readFileSync 直接读取路径，增强引用审计：字面源码路径另列引用与不存在路径，报告不改变 app 可达性；刻意不存在的旧文件断言也可能出现，人工核对后再删除。R12.71 [实际审计日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45375389700/job/138380152391) 确认 character-adornment 无导入/字面路径引用，R12.72 删除；现行图鉴的装备栏和锻造不变。另增 [媒体字节去重门禁](../scripts/audit-media-duplicates.mjs)，禁止未登记的完全重复跟踪素材，保留唯一现有审稿证据例外。依赖锁职责以根 README 为准。

## R12.72 · 图鉴原生像素预算

`CharacterGalleryArtwork` 将已解码的 naturalWidth/naturalHeight 与实时 DPR 分开存储，通过 useSyncExternalStore 订阅 resize 与 resolution media query；DPR 改变后重绑监听并更新 contain 画框，不重新下载图片，卸载清理监听。预算仍至少按 DPR2，保持原始分辨率上限。Chromium 回归覆盖同一张已加载画作在 DPR3/2 变化时的 CSS 预算和 URL；新增测试待 CI。

## 历史架构演进（原记录，仅供追溯）

## 单一 UI 所有权与样式边界（2026-10）

- React + TypeScript：控制按钮、工匠清单、设备目录、委托面板、仓库数据、资源 HUD。工坊按钮与列表收敛在 `src/components/moonwork/workshop-controls.tsx`。
- PixiJS：独立打包的 2D 场景、机器绘景、角色动画、格子命中和视觉反馈。运行时 `engine/src/main.ts` 只负责挂载、派发指令、暂态选择及本地存档；不得用 `innerHTML` 或逐个更新 React 控件。
- 正式工坊仅挂载在 Next 的 `/workshop/`；`engine/src/runtime.ts`、`engine/scripts/build.mjs` 是必需的 Pixi 资源入口及编译工具，不是旧 UI。
- CSS：共七份，`app/globals.css` 负责 Tailwind 主题；其他文件目前仍包含复杂哥特式绘景、响应式布局与特殊视觉效果。继续将普通控件样式迁移至 Tailwind，但不机械删除已在场景中使用的规则。
- JavaScript：无 `.js`/`.jsx` 正式源文件。六个 `.mjs` 仅用于 lint/PostCSS、构建、资源审核与本地静态服务；这些属于现代 Node 工具链，不需要强制改成 TS。
- 技术债：工坊规则模块及 `engine/src/workshop-lab-stage.ts` 仍按实际职责与缺陷治理。旧 `src/core/cozy-engine.ts` 已在 R14.1-U 候选退役，不恢复或拆分旧系统。工坊 React 与 Pixi 暂态选中状态已采用显式 TypeScript 类型回调接口，不再通过 DOM dataset/custom events 反向读取状态；保留现有存档键及行为。

## 工坊领域模块（第二轮拆分）

- `engine/src/workshop-model.ts`：序列化数据类型、设备/工匠静态配置、经济常数与棋盘拓扑。
- `engine/src/workshop-guidance.ts`：纯函数新手引导、下一步目标；不引用任何 UI。
- `engine/src/workshop-town.ts`：街区交易、每日交易次数、居民委托与材料库存变化。
- `engine/src/workshop-production.ts`：单日产出流水线、原料转移、订单和月纱的结算规则。
- `engine/src/workshop-engine.ts`：设备升级与派工、委托选择、预测逻辑、存档校验；同时重导出原有公共接口，旧模块引用不需要修改。

以上模块不引用 React、DOM 或 PixiJS，且与原 V2 存档 JSON 结构兼容。新领域功能应优先进入职责明确的模块，不继续增加巨型单文件。

## Pixi 场景与 Tailwind 组件边界（第三轮）

- `engine/src/workshop-painted-art.ts`：容错加载绘制 AVIF 贴图；失败时沿用现有 GPU 精灵的安全降级路径。
- `engine/src/workshop-floating-feedback.ts`：临时数字贴图的数量上限、逐帧位移、透明度、生命周期；始终不截获地块点击。
- `engine/src/workshop-shift-effects.ts`：依据已结算的真实班次结果生成产量、缺料、交付提示，不重复触发存档重载时的动画。
- `engine/src/workshop-lab-stage.ts`：仍管理 Pixi 容器层级、场景交互、贴图合成与屏幕自适应；不再重复管理以上三个子模块。
- 库存数字行、快捷链接布局以及行为结果提示改用 React 组件及 Tailwind v4 类；删除 `world.css` 中无引用的 `.mw-stock`、`.mw-message`、`.mw-context-links` 等历史选择器。复杂绘景 CSS 暂时保留。

## 运行时到 React 的类型化同步（第四轮）

- `engine/src/workshop-runtime-contract.ts` 声明 `WorkshopSelectionSnapshot` 和 `WorkshopSelectionListener`，作为 React 与单独打包的 Pixi IIFE 的稳定类型契约。
- `mountWorkshopGame(root, assetBase, onSelectionChange)` 在每次工坊暂态选择变更后调用监听器；React 直接接受对象并比较字段，取消监听器无需清除 DOM 自定义事件。
- `#status`、`#summary` 为运行时保留的明确状态节点；`#stage` 的 `data-*` 属性仍用于场景诊断和 E2E，并不作为 React 业务状态来源。
- `WorkshopAction` 联合类型与 `WorkshopRuntimeController.dispatch` 是 React 按钮到运行时的唯一指令通道。工坊按钮的 `onClick` 直接发命令，已经去除 root DOM 点击委托、CSS 选择器查找与 `data-worker/data-build` 输入解析。Pixi 地块仍使用自己的 pointertap，不改变生产或存档模型。

## 场景快捷入口的样式所有权（第四轮）

角色图鉴的派工链接、订单/仓库绘景上的快捷入口统一使用 `world-primitives.tsx` 的 `WORLD_LINK_CLASS` Tailwind v4 组件样式，不再依赖 `gothic-world.css` 中覆盖按钮的 `!important`。已删除 `world.css` 的未使用 `.mw-action-button`、旧工匠链接和快捷入口规则。

## 类型化工坊指令通道（第五轮）

- `engine/src/workshop-runtime-contract.ts` 定义可穷尽的 `WorkshopAction`（选择工匠/设备、移动、升级、拆除、生产、重开、月纱接单与补货）及 `WorkshopRuntimeController`（`dispatch`、`destroy`）。
- React 通过 `gameController.current?.dispatch(action)` 调用运行时；由生命周期内的 controller 同时负责卸载销毁，不向 `window` 暴露全局游戏实例。
- 控件的 DOM `id` 和 `data-testid` 保留以兼容样式与测试，但不再被逻辑事件委托读取。初始角色导览、Pixi 地块点击、订单自动结算、已有 V2 存档不变。

## 大厅主绘景清晰度与返回路由（第六轮）

- `public/lobby-hero.webp` 用 Next 静态图导入，`next/image` 的 `unoptimized` 保留原始像素，生成的图片 URL 由构建系统正确处理 GitHub Pages basePath，不再拼接相对于路由的 `./lobby-hero.webp`。
- 工坊低像素原型图不再作为大厅备用贴图；图片不可加载时退回无模糊的暗色渐变。主绘景不应用持续性 scale/translate GPU 重采样。
- 鼠标轻微互动只移动烛光/氛围图层；雾层使用渐变羽化，不给整屏增加模糊滤镜。
- `gothic-lobby.spec.ts` 检查从工坊返回大厅后主图完成解码、URL 与像素尺寸不变。

## 大厅沉浸式 HUD 精修

- `GothicDock` 支持可选 `compact`，仅大厅启用较小的半透明哥特纹章导航，不影响其他场景控制尺寸；键盘聚焦和文字仍完整。
- 缩减大厅右侧快捷入口与底部任务条的覆盖面积，不再为大厅主画增加额外 dashboard 大卡片。对比度与夜色玻璃质感保留。

## 跨场景导航与清晰背景（第七轮）
- 根布局挂载单一常驻 `GothicRouteTransition`；只在七个正式路由间切换时运行暗金场景幕，不阻拦 Next 路由或历史返回，也不把主绘景缩放、模糊。尊重系统/游戏减弱动效偏好；跳转失败最多 1.7 秒自动复位且永远不截获输入。
- `gothic-apartment.tsx` 与 `world-ui.tsx` 同大厅一样静态导入高质量 WebP，用编译后的图片 `.src` 生成背景 URL，消除 `../lobby-hero.webp` 在无结尾斜线的浏览器路径下指向错误目录的问题。
- 工坊标题区新增可访问的直接“返回大厅”，避免多次跳转才能回首页；`GothicDock` 增加轻微悬停辉光、按压回馈且保留 reduced-motion 行为。
- Playwright 新增往返公寓/工坊/大厅、链接无阻挡、禁用动画以及各正式场景背景解析检查。

## 月光和烛火层次（第八轮）

- 大厅与公寓共享 `GothicSceneIllumination` 透明装饰层：克制的金属边线、渐变月光束、左右烛光光晕。只动画光照（Motion），不变换主背景纹理，不做整屏 CSS Blur，不盖住交互目标。
- `ga-backdrop` 取消 `scale(1.017)`，避免二次重采样影响返回公寓的清晰度。
- 用户关闭动态特效、系统 Reduced Motion、公寓暂停时不会继续播放烛光循环动画。
- `GothicAtmosphere` 补充异步卸载保护，不再在切页后给已卸载的舞台 DOM 写错误标记。保留已有 PixiJS 运行时与存档。
- Vitest 与 Playwright 补充双场景主图清晰度、层级、动画偏好和返回路径的回归检查。

## 动效与 HUD 质量门禁（第九轮）

- 大厅主线任务使用真实存档的库存、订单目标计算进度条，并在库存已满足时显示就绪状态。数值经过 0～100% 限制并提供原生 progressbar ARIA 信息，不增加多余操作按钮。
- 地图弹窗移除重复的委托入口。原有路由和游戏数据不变。
- `GothicRouteTransition` 监听 document 冒泡点击，让 React/Next 以及控件的 `preventDefault()` 先运行；阻止跳转不再触发暗金遮罩。历史返回只用 pathname 的入场渐隐，避免 popstate 的离场状态覆盖入场。过渡仍然永远不可点击且有兜底恢复。
- Playwright 检查导航取消、真实任务进度、历史往返和弹窗入口去重。

## 第九轮原画实装与真实任务 HUD

- `public/art/lobby-hero-v2.webp`：去除烘焙假 UI 后的哥特城堡/月纱双光源绘景，1030×645；替换大厅、公寓、街区/委托/角色/仓库及工坊 React 外层背景，原全屏 SVG/AVIF 原型背景不再充当主大厅绘景。
- `public/art/yuesha-portrait-v2.webp`：450×510，替换大厅头像、公寓头像、角色页及工坊委托肖像。
- `public/art/yuesha-bust-v2.webp`：620×560，用作大厅和公寓的大尺寸月纱对话视觉。三张均为 AI 生成的有背景平面绘景，**不冒充透明分层动作精灵**。
- 窄屏（宽度 700px 及以下）使用约 25% 的图片水平焦点，让月纱在竖屏裁切下继续可见，普通大屏保持 full-cover。
- 新图的 WebP 容器魔数、VP8 帧尺寸与合理大小由 Vitest 验证；Playwright 验证浏览器实际解码的像素分辨率与手机裁切位置。
- `WorkshopClient` 继续使用独立 PixiJS 舞台和原存档，只把其 React UI 背景/委托肖像改成新图，并移除过渡状态导致的旧肖像闪现。
- 旧 `engine/art` 极小 AVIF 仅留给 Pixi 内部待迁移贴图，不会从仓库强行删除造成运行时丢资源。

## PixiJS 工坊场景性能与绘景（第十轮）

- 新版 `lobby-hero-v2.webp` 同步加入独立的 PixiJS sidecar 资源目录。工坊绘景优先解码正式 WebP，旧 AVIF 与 Canvas 程序图仅作为非致命回退；`data-backdrop-source` 可观察真实来源。
- 15 个地块的地面图、编号与交互边框独立放进持久的 `foundation` Container；生产结算/建造/派工只更新地块色调，并重建确实变化的设备和工匠视觉，而不再销毁重建全部基础地砖。`data-foundation-tiles` 保证总数稳定。
- Pixi 的粒子、物流光点、机器轻摆、工匠角色动画遵守操作系统 Reduced Motion 与游戏保存的动效开关。关闭动效时仅保留非装饰的生产反馈计时；后台标签页则暂停 WebGL ticker。切换可恢复，切页移除事件监听。
- 不改变地块的 Pixi 点击坐标、命中层、交易/生产引擎、世界存档或 HUD 标签。
- Playwright 新增减少动效、持久地砖、回大厅后再进工坊与存档持久的回归检查。

## 第十一轮：图像失真修复与月纱美术统一
- 大厅、公寓、月光街、角色页和工坊 React 背景切换为同一张 1587×991 WebP 原画；另有匹配的 500×500 专用头像与不同裁切比例的肖像，避免在 60px 头像、130px 对话和全屏背景之间拉伸同一张贴图。
- PixiJS 工坊的正式场景优先读取 `lobby-hero-v3.webp`，资源解码失败则回退 V2 WebP、旧 AVIF、程序地景；工坊角色月纱优先显示以圆形 Graphics mask 裁切的 `yuesha-avatar-v3.webp` 徽章，而非把有背景的平面肖像强行拼成行走人物。旧动画角色保留资源失败时的后备。
- 委托状态及选中回调、全部存档键、工坊生产规则和场景导航保持不变。测试覆盖浏览器原生图像分辨率、WebP 文件有效性、月纱访客徽章及路由往返。

## R12.74 · 目录所有权

根目录白名单 12 个，详见根 README；不再保留 AI Studio 临时方案、重复历史任务表、无运行入口 TSX 原型、旧 Gemini 配置与单独的 artwork 元数据目录。旧归档索引进入 docs/art-reviews，历史证据在固定 Git SHA。`engine` 是实际运行时及构建链；迁移保留原有相对目录、公开 URL 和存档键，候选须通过所有相关检查。

## R12.75 · 工坊文档与运行边界

旧 V2 路由说明和独立实验路线已退役（[固定快照](https://github.com/kunlong-luo/monster-apartment/tree/e4d74994de44989f3e16296caf9f85e118ab807c/v2/docs)）。当前 Next 七路由、Pixi IIFE、React 挂载/销毁、静态资源同源、现有端口和双存档键依本架构、实际代码与工作流；不恢复独立 HTML。工坊资产制作统一至 [设备规格](design/WORKSHOP-ASSET-SPEC.md)。`pnpm audit:engine-paths` 为后续迁移提供逐文件引用报告；R12.75 时位置仍为 `v2/`；R12.76 已通过四项候选检查并合并 f3a3b70，完整目录迁到 `engine/`，旧路径仅属于历史；主线 Quality、Pages、性能基准和 WebGL 生命周期已通过。

V3.109.0 已发布（80eb69a）：仓库需求/采购预览复用 engine 的 importPatronCore 与 forecastPatronCommission；公寓 HUD 共存仅显式审稿临时状态；工坊 Motion 粒子只读工作状态和预测产量，均不另建存档、经济或运行引擎。

## R12.89 · 现行大厅导航与 CSS 残留收敛

基线 `b70830c` 的 [Quality checks](https://github.com/kunlong-luo/monster-apartment/actions/runs/45554784920/job/139004104218) 实测扫描 333 文件、11 app 根、92 组件及样式模块，92 app 可达、0 辅助独占、0 不可达、0 未解析本地引用、0 未识别非字面导入/可能 glob；Vitest 64 文件/321 测试全通过。模块级可达不证明所有导出、props 或 CSS 选择器有效，不能因治理目标强删组件。

逐份检查 80 个 app/src/engine/src TSX、19 个 CSS、16 个相关导航/设计测试及审计脚本的旧 dock 类名与 GothicDock 调用：现行 GothicDock 只在大厅调用，使用 quick/map 系列类；退役的 `gothic-dock__link`、`__icon`、`__subtitle`、`__label` 无 TSX 输出或相关测试引用。清除 token CSS 的七个仅旧 link 规则及两处选择器列表的旧成员、red-gold 的一条旧 label 规则、公寓空 media 块；移除 GothicDock 未解构/无调用的 compact 可选参数。保留所有当前导航类、仍可能匹配当前 DOM 的通用 dock 规则、设计变量、焦点与 reduced-motion 有效规则、七路由、19 份 CSS、游戏存档及美术审批。历史“七份 CSS”和 compact 说明仅为当时快照，不是现行接口。此次未穷尽非 TSX 动态类生成或全部 CSS 覆盖；新 SHA 的 CI/视觉验收独立记录。

R12.95：历史 V2 月纱头像与胸像路径不再存在于工作树，原字节在 [固定历史提交](https://github.com/kunlong-luo/monster-apartment/tree/87a37023dcc5161696aab9fe006749f3a5a04bb4/public/art)；V3 与必要 Pixi V2 大厅回退仍保留。

## R12.104 · 现行职责与验收

现行组件审计证据与媒体路径见资源总目录；92 个组件/样式模块可达不代表每条 CSS 选择器有效，动态资源及样式细粒度核查仍待执行。

[美术资源总目录](ART-RESOURCE-CATALOG.md)：完整迁移经过、失败修复和审计证据统一保存在资源总目录；清理前各文档的完整版本见 [372f26f 固定快照](https://github.com/kunlong-luo/monster-apartment/tree/372f26f28933050840b6c6f8ff5f18ed99075e44)。不再逐轮复制报告。

## R12.105 · CSS 与动态资源专项核查

基于 PR #61 的 372f26f：逐份读取全部 19 CSS（Git tree 281603 B）。单一 :root 色板在 gothic-premium-tokens.css；扫描 :root 内 --craft-*、--moon-ui-*、--color-gothic-* 声明未发现重复，19 份 CSS 未发现字面 url(...)。文本计数 407 处 !important，其中 summon-screen.css 124、gothic-desktop-ui.css 118、gothic-red-gold.css 97，共 339（83.3%）。这些是级联风险热点，不等于无效选择器；最大文件 gothic-workshop.css 49760 B。先按实际七路由、PC/手机、交互状态及审稿状态建立覆盖证据，再逐组消除覆盖，禁止全局批删或为少量样式引入新依赖。保持唯一色板、当前布局和审批不变。

动态 URL：现有 siteAssetUrl、roomScenicArt、workshopAssetRoot 各自承担公开路径、私室分层、Pixi sidecar 目录职责。旧 site-asset-url 测试使用已退役的月纱样例但没有检查文件存在。本候选改用真实现行路径，增加 5 卡及 5 卡池头像、四房 8 个观景图的 WebP 文件头与 Pages 前缀/idempotence 测试，并覆盖末尾斜杠、协议相对和 data URL。未改运行逻辑；新测试尚未执行，需独立 Quality。

### R12.106 · 召唤移动断点覆盖收敛（候选）

检查 summon-screen.css 两个 max-width:600px 区块，后置 V3.58 紧凑 HUD 规则在同断点覆盖早期 header、首个子区、center、quote、title 及底部操作区属性。仅移除前置明确被后置同选择器（或更高优先级同目标声明）覆盖的 14 项声明；不改后置值、桌面断点、相邻有效规则、角色/卡池/稀有度及抽卡逻辑。该文件 !important 124→116；保留所有真实胜出的声明，不盲目取消强制覆盖。现有 320×700/390×844 浏览器 HUD 测试补充 header 高度 88px、padding 4px 8px、首子区 min-width 0、卡池 72px 计算样式检查，并接入 Desktop Visual Review 定向步骤。尚未执行候选浏览器，不能声称视觉完全一致。

R12.107：R12.106 的 14 项早期覆盖声明删除已通过原 d94bbdf 桌面和 Quality 检查；完整回归仅旧胸像 fixture 失败，已继承主线修复。合并候选继续独立验收。本轮不继续叠加全局 CSS 改动，避免扩大发布风险。

### R12.108 · 桌面覆盖收敛（候选）

逐份核查 gothic-desktop-ui.css 与 gothic-red-gold.css 中相同选择器/媒体条件的重复规则：前者 5 组，后者 0 组（不表示无跨文件覆盖）。仅删除前者 16 项被后置同目标声明完全覆盖的前置属性，包括派工网格、工人按钮、hover/focus/pressed、头像尺寸及市场图标 flex-basis/尺寸；保留后置有效值、过渡动画、不同高度断点和其他样式，不改游戏逻辑、资源或存档。!important 118→112，现有 Desktop Visual Review 覆盖 1440×900 工坊三工人一行、月光街门户、390×844 手机及七路由；本候选尚须独立 CI，未声称视觉一致。保留 gothic-red-gold.css，不凭文本统计删有效兼容规则。

R13.0-G：R12.108 原候选 65b7ace 的 Quality 45615216421、Desktop 45615216278、Gameplay 45615216586 均成功；现复用原验证分支并继承最新 R13 主线。CSS 使用原候选 Git blob，不覆盖任何新 G1/CG 工具或原画；合并候选须新 SHA 独立验证。


R14.1-U06 专项已验收（231f000）：大厅不再以未持久化 `newWorkshop()` 代替共享存档余额，而通过既有 `ensureWorkshopWorld` 锁定初始化；无有效快照时显示不可用，不展示虚假委托奖励。工坊 HUD 星币也只取有效共享快照。交易仍走原领域 reducer 与同一存档锁，恢复边界不变。现有浏览器 spec 的双端跨页交易、失败写入、余额不足、真实委托奖励及损坏档保护已随同 SHA 四项 CI 通过（301 Vitest、200 浏览器通过/3 条件跳过）；175 份运行源码及样式已完成已知标识专项扫描。并发与完整恢复仍分别由 U10/U12 验收；细项及证据见风险台账。

R14.1-U07 修复候选：现行经营日由 `WorkshopState.day` 唯一持有，手动轮班走 `runShift`，物理自动生产只执行机器节拍，明确开启自动履约后才通过 `advanceSafeAutoContractDay` 使用真实库存安全推进；同一事务锁与现行保存键保持。工坊 HUD 不再以准备模型 `newWorkshop()` 展示无效日期，无有效快照不渲染委托剩余日与轮班报告，月纱台词提示记录不可用。扩展原有双端 E2E：实际手动轮班跨七路由、真实自动履约缺货等待/购买/写入失败/重试成功/关闭及刷新，另补损坏记录日期不可用断言。测试中的加速仅设置自动履约时间戳，不直接修改结算结果。当前仅候选，尚待同 SHA CI 与完整审计；详见风险台账。

U07 补充修复：历史手动报告 `last` 没有记录日期，自动履约推进后仍保留原报告，不能使用 `world.day - 1` 伪造报告日期。生产日志改为稳定标记“手动轮班”，上一班诊断不再称作今天；不新增历史日期字段或改存档。补充实际引擎推进的 Vitest 回归，待同 SHA 运行。

U07 继续复验：eabc5ab 同 SHA 四项 CI 成功（302 Vitest、202 浏览器通过/3 跳过），但全仓日期专项发现 Pixi 及电影式场景均将自动履约日期增长误判为手动轮班，重播保留的 last 报告；电影式章节标题还可能显示准备模型日期。复用现有 stage-diff 表现模块的单日手动转移判定，两场景只在直接观察到关闭自动生产的真实单日手动转移时重播，不从自动履约、初始化或跨日跳变推断产出；未就绪章节日期显示不可用。新增既有 Vitest/E2E 中的手动后连续自动履约回归。无新保存字段或时间规则，最新修复候选须独立 CI。

U07 Lint 修复候选：电影式场景不在 effect 内同步更新轮班表现状态；改为共享快照输入身份变化时受条件保护的 React render-time state adjustment，保留 `isObservedManualShift`、首次加载/自动履约不重播及动画完成清理。仅表现状态，不写经营快照。前一 SHA Quality 因 react-hooks/set-state-in-effect 失败，新 SHA 需重新完整验收。

U07 专项验收通过：代码基线 [0d391d9](https://github.com/kunlong-luo/monster-apartment/commit/0d391d946e31e9b9594eca47340f2d57ee5d5486) 同 SHA 四项 CI 全绿（63 文件/303 Vitest，203 浏览器通过/3 个独立诊断跳过/0 flaky/0 failed）。唯一经营日期 `WorkshopState.day`，实际手动轮班和独立主动开启的安全自动履约推进；自动物理生产、缺货、保存失败和重复通知不伪造日期或结算。双端七路由/刷新、损坏档不可用、历史手动报告与自动履约表现隔离通过；真实调度时间戳加速而非直接修改结算。全仓运行源码样式字面专项 175 份，未穷尽动态拼接或人工阅图，U10/U12/U14/U15 独立门禁保留。详见风险台账。下一唯一任务 U08 共享库存（已有候选先验收，实际生产/采购/消耗跨页一致）。PR #65 保持 Draft，不合并不发布不重评；本次仅文档，新 SHA CI 独立核验。


R14.1-U08 修复候选：工坊晶核 HUD 与星币/日期一样只显示有效共享快照；无有效快照时不渲染库存/材料/生产控制台，保留既有绘景准备模型及损坏档保护。现行仓库晶核、设备水汽/孢子暂存、生产历史计数职责不变。现有双端浏览器测试补普通生产与材料守恒、损坏档库存不可用，以及真实居民、普通/高额及特别委托、采购、跨场景刷新断言。尚待同 SHA 四项 CI 和全仓审计，不视为专项通过。

U08 补充候选：电影式设备的暂存量、生产预测、工匠/供料动态只在真实工坊就绪时呈现；无效快照不启用设备操作。精密建造和情境面板不再将熔炉 stored 当成晶核库存，明确晶核直入仓库；水汽/孢子仍为设备暂存。只改表现与测试，保持原领域规则。新 SHA 独立验收。

U08 验收阻塞修复候选：df5a070 的 Quality/Pixel 成功，Desktop 与完整 Gameplay 因同一个 R10.6 人物回退测试失败（后者 1 flaky）；现有测试要求实际全身图 404、肖像来源切换且完成解码后再检查自然宽度，保留原档字节断言和全部门禁。此轮不改变人物美术、运行逻辑或经营规则；新 SHA 必须独立验收。

U08 全量字面专项：7376bde 的四项 CI 全绿，完整玩法 205 passed/3 skipped/0 failed/0 flaky，工坊桌面定向 34 passed。175 份 app/src/engine/src 运行源码样式逐份读取（0 读取失败），按 warehouse、stored、inventory、晶核/水汽/孢子、localStorage、produced、newWorkshop、SAVE_KEY 扫描，结合领域路径回读。发现未接入现行召唤界面的旧 CurrencyReplenishModal 仍宣称工坊晶核可免费兑换血晶；现行入口使用真实进度召唤券来源弹窗，不存在该兑换操作。删除旧弹窗及独占图标导入，保留召唤/装备独立存档和真实奖励，不添加资源兑换或兼容层。新候选 SHA 仍待四项 CI，非动态引用形式证明，未人工阅图，U08 暂不关闭。

U08 专项验收通过：代码基线 [241131b](https://github.com/kunlong-luo/monster-apartment/commit/241131bc6812270fd1d538110de8c3cce1c42c1f) 四项 CI 成功（63 文件/304 Vitest；205 浏览器通过/3 跳过/0 failed/0 flaky）。真实双端普通/高额/月纱结算、市集采购、居民消耗、设备材料与共享仓库守恒、刷新/失败写入/损坏档保护，详见风险台账。175 份运行源码样式字面专项及后续删除旧召唤补给无新增经营写入路径；唯一经营快照的仓库晶核、设备暂存与生产历史明确分离；独立人物域不虚构兑换。未本地执行或人工阅图，不作任意动态引用的形式证明，U10/U12/U14/U15 独立门禁保留。下一唯一任务 U09 共享委托（已有候选先验收），PR #65 保持 Draft、不合并、不发布、不重评。本次仅文档，新 SHA CI 另核。

U09 修复候选：以 f1219a9（U08 验收文档 SHA，四项 CI 均 success）为基线，回读现行 workshop-engine、workshop-production、workshop-model、委托所/工坊委托面板/仓库及现有双端交易与自动履约测试。手动/自动共用 settleWorkshopDay，正式订单优先，自动履约缺任一到期库存则不推进。发现已结算月纱卡仍用实时仓库库存表示已交付进度，且 validWorkshop 接受非正数正式订单期限/奖励；修正终态展示及损坏字段校验，不更改正常订单、奖励规则、保存键或事务。扩展既有 Vitest（同日高额优先、月纱失败、下一订单、不可重复领取）及双端既有真实交易 E2E（奖励、下一单、已交付状态、跨页和刷新）。新候选须独立核对四项 CI；本轮未执行本地浏览器、未穷尽运行源码/人物奖励关联审计，U09 仍候选，不进入 U10，不合并、不发布、不重评。

U09 补充修复候选：e73d925 四项同 SHA CI 成功（Quality 63 文件/306 Vitest；Gameplay full 205 passed/3 skipped，Desktop 工坊定向 34 passed、研究 8 passed；Pixel 成功）。现有角色支线 E2E 曾在浏览器外预结算首单，改成双端浏览器真实手动轮班：先确认剧情/召唤券锁定，注入一次经营写失败并验证原字节、剧情与票数不变，再真实成功交付，检查首单剧情收录及召唤券 4→5、重复刷新不加票。扩展双端既有高额/月纱接受操作失败保护后刷新重试；委托所展示真实累计逾期数。测试种子为真实引擎生成的结算前状态，不直接写入成功结果。新 SHA 尚须独立四项 CI，未本地执行/人工阅图；全仓动态及字面审计尚未完结。未修改经营结算规则、存档键、独立人物事务或依赖，U09 仍候选，不进入 U10、不合并、不发布、不重评。

U09 全量运行源码字面专项与补充候选：固定 b072bec 完整 Git 树 841 条、app/src/engine/src 175 份 TS/TSX/JS/CSS/JSON 分批逐份读取，0 读取失败；按 patron/completed/failed/acceptPremiumOrder/acceptPatronCommission/claimProgressTickets/runShift/settleWorkshopDay/SAVE_KEY/委托/交付/履约等明确标识扫描并回读命中，未发现第二套经营委托引擎。工坊手动/自动共用结算，正式累计完成数为人物剧情和召唤进度来源，居民交易与特别委托终态独立于正式计数，保留既有规则。发现手动报告 last 未被校验，损坏报告可能产生虚假交付/里程碑或渲染异常；复用 validWorkshop 校验报告结构、计数矛盾及里程碑，保留原本无报告旧档容忍，不新增字段或写入路径。扩展既有事务单测验证原字节保护，双端真实高额/月纱同日缺货、优先结算、终态、后续正式逾期及刷新断言。b072bec 查询时 Quality/Pixel 成功、Desktop/Gameplay 运行中；新 SHA 四项独立核验。非任意动态拼接形式证明，未本地运行或人工阅图；U09 仍修复候选，不启动 U10、不合并、不发布、不重评。

U09 专项验收通过：[50a0c4d](https://github.com/kunlong-luo/monster-apartment/commit/50a0c4d8f292c6b5eb3847315ba8ff626f2d4027) 四项同 SHA CI 成功（63 文件/307 Vitest；208 浏览器通过/3 条件跳过/0 failed/0 flaky；工坊定向34、重试场景8通过）。唯一 WorkshopState 与原事务/保存键不变；正式普通/高额优先于月纱，自动履约缺货等待，手动缺货按既有规则结算；月纱终态不再误用当前库存，正式累计完成/失败独立于月纱和居民交易，人物剧情/召唤券依真实正式进度及既有领取记录；损坏 last 与订单正值校验保护原字节。双端真实接受、成功/失败结算、后续订单、失败写入、人物剧情和召唤券去重、跨页刷新断言通过，详见风险台账。175 份运行源码样式字面专项完成，未本地执行或人工阅图，不作任意动态拼接形式证明；AVIF/hydration/DPR2 欠账及 U10/U12/U14/U15 独立门禁保留。下一唯一任务 U10 多标签事务，先验收已有候选，不重复开发。PR #65 保持 Draft，不合并、不发布、不重评；本次仅文档，新 SHA CI 独立核验。

U10 第一修复候选（2026-12-02）：e0a1091 前置四项 CI 均 success（63 文件/307 Vitest、208 完整玩法通过/3 跳过、Desktop 工坊34及场景8、Pixel 1）；沿用同一 WorkshopState、保存键、Web Locks、Zustand 订阅及 Dexie 恢复副本。发现旧备份队列仅每标签串行，且捕获排队时的快照；改为同一 IndexedDB object store 的读写事务，在首个请求完成、取得实际事务执行顺序后重新解析当前 localStorage 权威存档，只有有效值才能覆盖备份，不以日期判定同日新旧，不新增保存字段/锁/依赖。双端新增真实两个街区标签的 Web Locks 竞争，实际采购按钮同时排队，释放后只扣24、库存只增加一次、两个 HUD/完整主档/备份/关闭刷新一致的断言。测试尚未运行，不等于已通过或已穷尽过期备份竞态。人物剧情/收藏未加锁、召唤日志读取有写副作用及奖励并发风险仍待修复；全仓逐文件审计、自动生产/履约、轮班、居民/委托、异常及双端召唤真实并发回归尚未完成。U10 候选，不进入 U11；不合并、不发布、不重评。

U10 第二修复候选（2026-12-02）：在 a61f24f 的 Quality/Pixel success、Desktop/Gameplay 尚运行时继续同一任务；本候选包含前一修复，须独立四项 CI，前一未完成/取消不计通过。人物剧情仍保留原专项 key，但所有访问、首次对话、调查与章节收录复用现行 workshop Web Lock，在锁内重新读取有效剧情/经营存档；缺锁、读取失败或 writeRaw=false 均不报成功。useSyncExternalStore 读取失败与缺档明确区分，房间反馈等待真实写入结果。章节命令携带用户实际点击的章节号，排队的旧第一幕命令不可自动领取第二幕；纯领域测试验证即使第二幕已解锁也拒绝旧命令。双端新增真实月纱对话不同选择与两项调查争锁、写失败/原字节与跨页同步、关闭刷新断言；扩展既有真实首单后泉泡故事双标签同时收录一次，经营主档不受影响。未本地执行或声称实际测试通过。召唤跨键日志、收藏/装备、赠票、其余经营并发、全仓逐文件及异常审计仍待完成。无新 key/字段/依赖/目录，不改人物剧情规则、奖励或概率；PR 保持 Draft，U10 未关闭，不进入 U11、不合并、不发布、不重评。

U10 第三修复候选（2026-12-02）：召唤、进度与试玩奖励、主题选择、收藏打造/穿戴均复用现行 workshop Web Lock；在锁内恢复既有两键 journal、读取权威最新数据再计算/保存，snapshot 与 gachaSaveStatus 不再执行恢复写入；订阅/恢复事件在渲染外排队，pending journal 阻断读取半结算。奖励资格在锁内重新读取有效 WorkshopState 与角色访问记录，保留原奖励水位/一次性标记及概率；删除未见现行调用的收藏单独抽卡写入和 hook 免费补给入口，保留纯领域函数与既有存档键/格式。界面等待真实结果并防同页召唤重复提交。扩展既有 Vitest（真实域 reducer、模拟串行锁、一次赠票/抽卡/打造、pending 只读与缺锁保护）和双端两个实际召唤标签竞争最后一票、结算后竞争试玩首通、原记录与关闭刷新断言。未本地运行，非验收证据。前一 cc55860 的 Quality/Pixel success、Desktop/Gameplay 推送前查询仍运行；新候选继承全部修复并独立四项验收，未完成/取消不计通过。其余经营并发、自动生产/履约、全仓逐份审计与异常覆盖仍待完成。U10 未关闭，PR Draft，不进入 U11、不合并、不发布、不重评。

U10 验收阻塞修复候选（2026-12-02）：1d441dc 同 SHA Quality（63文件/309 Vitest，召唤18、故事5）、Desktop、Pixel success；Gameplay full 211 passed/3 skipped/3 flaky，门禁失败。三项 flaky 原始日志均为人物测试异步基线过早：演出测试在即时 warm pose 后、真实茶杯观察尚未保存时读取 lore；PC/手机首次选择并发测试在经营首次初始化前读得 null，后续正常 V2 初始化被误判为剧情修改经营。修复测试等待真实已持久化 visit/tea 与有效主档，再保持原字节不变断言；并加强旧首次对话测试以完整经营主档字节比较替代可能为 undefined 的星币基线。仅测试及现有文档，不修改产品规则、事务锁、运行逻辑、测试重试门禁，不跳过失败用例。新 SHA 仍须四项独立 CI、0 flaky。自动运行初步回读发现两个标签对同一旧开关状态同时发出 toggle 可能互相抵消，需后续显式目标状态及实际双标签回归；自动生产/履约、轮班、委托、居民、关闭恢复与全仓逐份审计仍未结束。未本地运行或人工阅图。U10 未通过，不进入 U11、不合并、不发布、不重评。

U10 自动事务修复候选（2026-12-02）：cbb2350 查询时 Quality/Pixel success、Desktop/Gameplay 尚运行，不计完整验收。现行 UI 原先把 toggle 命令排入锁内再反转最新状态，两个标签同样点击开启/暂停会相互抵消，且重复 start 可能重新派工。改为点击时携带明确 enabled 目标、锁内重读和幂等设置；已达目标视作成功但不写、不重置时钟、不重新派工。自动履约单独授权，生产暂停仍保留授权；若显式关闭履约命令排队到生产暂停之后，可清除旧授权，禁止暂停时新开启。定时器在锁内再次检查 hidden/disposed，仍以真实时间与同一经营主档为准。纯领域测试改为明确目标并扩展重复命令/暂停授权；双端新增真实双工坊标签争用现行 Web Lock 开启/暂停两种自动化、固定浏览器 Date 但运行真实计时器/结算、30 秒水汽与4分钟委托完整主档对照、关闭刷新及手动轮班；不写入伪造产出或日期，初始 day5/core2 为结算前种子。未本地运行，不写作通过。余下经营并发（轮班竞争、委托接受、居民、写失败、运行中关闭恢复）及全仓审计仍待核。新 SHA 四项 CI 且 0 flaky 才可验收；U10 未关闭，PR Draft，不进入 U11、不合并、不发布、不重评。

U10 自动接口迁移验收阻塞修复（2026-12-02）：8ab4239 Quality checks/static-export typecheck/build failure（TS2724：三份测试仍导入已删除的 toggleWorkshopAutoDelivery；另有 dock-clearance TS7006 连带推断错误），Gameplay 在测试模块加载时 SyntaxError 同名导出缺失，尚未执行完整回归；Pixel success，Desktop 推送前查询仍运行（scene-art-review success）。前一 cbb2350 Desktop/Gameplay 已取消，不能视为人物 flaky 已复验通过。迁移失败日志点名的 e2e/workshop-dock-clearance.spec.ts（两处开启场景）、tests/workshop-production-log.vitest.test.ts、tests/workshop-stage-diff.vitest.test.ts（各一处开启场景）至 setWorkshopAutoDelivery(world,now,true)，保留原场景/断言/门禁，无旧 toggle 兼容入口、无产品逻辑变更。对三份文件复核无旧符号；全仓逐文件审计尚未完成，不能宣称所有引用已独立核清。新 SHA 须独立 typecheck、Vitest、static export、完整浏览器与 Desktop/Pixel 门禁且 0 flaky。优先复验本次及前一候选累积测试，未本地运行。U10 仍阻塞修复候选，不进入 U11、不合并、不发布、不重评。余下跨日旧请求、运行中关闭恢复及完整审计暂缓至门禁稳定。

U10 手机双标签验收阻塞修复候选（2026-12-02）：1c18bff 同 SHA Quality 63/309、Pixel、Desktop success；Gameplay 完整 219 项，215 passed/3 skipped/1 failed/0 flaky，唯一失败为 390px 双工坊自动用例，首轮在开启后读取处、重试在关闭履约后锁 barrier 处耗尽 120s，总时限失败而非已观察到的经营断言不符；确切调度根因未证实。此前人物 flaky 本 SHA 已通过。既有两视口测试拆为两个独立场景：真实双工坊四种开关，在同一实际锁持有期间依次前台点击并确认 1/2 pending，释放后有界查询锁队列、完整主档与双 UI；真实工坊+月光街标签固定 Date 驱动30s/4min实际 runtime、完整主档及奖励比对，并增加运行中关闭 peer 后接力30s、暂停刷新及手动轮班。均保留每用例120s，不调全局重试/门禁、不注入结算、不修改产品代码，不声称超时根因已证实。待新 SHA 四项验收。同步前两轮 PR 审计：跨日轮班/采购/居民必须绑定发起日期，委托/采购绑定具体目标；Pixi storage event.newValue 历史载荷需改为当前主档重读及去重，恢复事件不一致；IDB 临时失败后的补偿不足，真实双恢复 modal、关闭持锁/等待锁与召唤 WAL 中断、全仓逐份审计仍待。U10 未关闭；不进入 U11、不合并、不发布、不重评。

U10 自动开关争锁第二次阻塞修复候选（2026-12-02）：37b8d10 同 SHA Quality（63/309）、Pixel、Desktop success；Gameplay 221 项/217 passed/3 skipped/1 failed/0 flaky，唯一 390px 双工坊开关测试仍失败，首次 120s 超时在 finally 的 page.bringToFront，retry 锁队列排空 15s 超时。拆分后的双端真实工坊+月光街时钟、关闭运行中 peer 接力测试均通过。根因仍未实证。将开关测试的人工锁持有、释放、查询、原档读取迁至独立轻量同源 HTML 页面（无游戏 runtime、不写经营结果），不再要求重型工坊标签切换前台才释放测试锁；开启和关闭各自独立用例，关闭场景以真实 domain 生成的有效已开启档为初始条件，真实 UI 按钮和两个请求同时 pending、释放后两个 UI 与完整档校验保留，固定 Date、不改变产品规则、120s每例、无放宽重试/门禁。旧 C1/C2 临时候选 eb009d4 已提交，仍隔离，不直接覆盖 PR；先复验本修复，再基于有效基线整合临时候选。未本地运行，不宣称新测试已通过。U10 未完成，不进入 U11、不合并 main、不发布、不重评。

U10 自动命令第三次验收阻塞修复候选（2026-12-02）：4e8b7e2 Quality/Pixel/Desktop success；Gameplay 223项，217 passed/2 failed/1 flaky/3 skipped。双端 disable 首轮及桌面重试在 reload 后错误期待 workshop-auto-contract-toggle aria-pressed=false；实际 workshop-controls.tsx 只在 world.auto.enabled 时渲染该按钮，关闭生产后应不存在。手机 enable 首轮120s超时、重试通过，手机 disable 重试120s超时，日志 finally holder.evaluate 出现 page/context closed，无法实证更早调度根因。修正测试为暂停后无履约按钮、shift enabled、完整档等于纯 reducer（包括 autoDeliver=false、nextContractAt=0），运行时仍验证按钮 pressed。每视口按 start、enable-delivery、disable-delivery、pause 各一独立真实双工坊测试，纯 reducer 生成有效前置存档，不注入结算；实际 UI click、同一 Web Lock 两个 pending/一个 held、初始主档不变；关闭独立同源持锁观察页，由浏览器释放锁而非后台事件，验证双 UI、锁队列清空、全主档、刷新。新增持锁页关闭真实验收，仍需实际关闭生产/等待标签与全仓审计。保留每例120s、全局零 flaky 门禁、真实物理时钟跨路由回归，不改产品、不增加依赖。新 SHA 待验，未本地运行。C1–C3 临时候选 42c445a 保留，需基于修复后的有效 SHA 整合并补真实设备测试，不绕过失败、不合并 main、不发布、不进入 U11。

U10-G2/自动命令回归阻塞修复（2026-12-02）：PR 51bedc0 同SHA Quality、Pixel、Desktop 重跑 success；Gameplay 227例，220 passed/4 failed/3 skipped/0 flaky，四个390px双工坊命令均失败。start 首轮 peer runtime-ready 30s超时、retry 首个实际按钮稳定等待15s；enable/disable 首轮和retry 首个按钮15s；pause 首轮120s reload超时、retry按钮稳定等待15s。无已记录经济不变量断言错误，准确根因未证实。实际 workshop-lab-stage 在 autoStart 默认启动及 reduced motion 时仍以前台默认帧率连续渲染；本候选 autoStart:false，首个构建完成的 render 启动 ticker，静态模式 maxFPS=15，正常装饰动画 maxFPS=0（不限），隐藏/cinematic 仍停止。真实短暂结算反馈及库存变化继续渲染，生产/履约时间和共享锁、资源、存档 schema 不变。新增现有 reduced-motion 测试帧率上限断言；双端争锁测试使用真实前台 visibilityState/readiness 与按钮 click、DOM ready导航/刷新后仍显式等待完整 runtime，保留原120s、30s、15s及零flaky门禁，未跳过或伪造交易。此为实质渲染负载修复候选，不宣称已证实超时根因或已通过新CI。暂保留临时分支 1914fd2（G2 已读37/156，修正大厅），父失败优先修复，待稳定后整合，不新增文件/依赖/分支、不进入U11、不合并main、不发布、不重评。

U10-G3 前置阻塞复验修复（2026-12-02）：正式 PR 0860431 同 SHA Quality、Pixel、Desktop success；Gameplay full 227 项，223 passed/3 skipped/1 flaky/0 failed，唯一 flaky 为 390px 双工坊 enable-delivery，首次在 visibilityState 可见性轮询 15s 超时、重试通过，failOnFlakyTests 使 CI 失败。[原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46857337954/job/143377208053)。将单次 bringToFront 后被动等待改为原 15s 有界轮询内每次实际请求标签激活并读取真实 document.visibilityState，增加首/次标签诊断名称；保持真实按钮 click、runtime-ready、静态帧率断言、两个 pending/一个 held、原字节及全档等值、关闭持锁页和刷新，未放宽用例总时限/重试/零 flaky 门禁、未模拟可见性或经营结算。仅测试调度修复候选，未证实 Chromium 调度根因、未本地执行或获得新 SHA CI。GitHub compare 确认临时候选 58e76db 与正式 0860431 共同祖先 37b8d10，临时领先12/落后3，29 份既有修改；其 G2 记录已完成 156+134=290 份字面扫描，正式候选尚未整合，不重复扫描。按父失败优先约束保留临时分支，待正式候选四项同 SHA 全绿再整合并独立验收；同形设备 ABA、手机通知恢复和物理进程中断未关闭。不进入 U11、不合并 main、不发布、不重评。

U10-C1 轮班与正常重置目标绑定候选（2026-12-02）：以 37b8d10 为父提交；本次查询 Quality、Pixel、Desktop success，Gameplay 尚运行。避免取消完整 CI，如未结束则先保存独立临时候选分支，未进入 PR #65 当前验收基线。React 手动轮班携带渲染时 expectedDay，原 Web Lock 下重读最新主档并先检查日期；旧日命令不执行 runShift、不写存档，明确提示重新操作。正常重置将 Zustand 当前展示的原始主档字符串在确认前捕获为 expectedRaw，原锁内与最新原始字符串比较，冲突拒绝重置并提示重新确认；保留既有损坏档恢复 CAS。未改 domain 产出、存档 schema、锁名或业务账本。新增1440/390双真实工坊用例，持原锁排队两次轮班、单次结算，再让确认重置排在另一标签轮班后、拒绝覆盖进度，随后新日期合法轮班、关闭/刷新完整主档一致。保持120s用例预算，无伪造结算/放宽门禁。尚未本地/CI验证本候选；月光街、委托、设备、通知和恢复等剩余项不宣称完成。先核清父 SHA Gameplay，若失败优先修复并重基/复验本候选；不合并、不发布、不进入 U11。

U10-C2 月光街及委托目标绑定候选（2026-12-02）：续临时 C1 分支 e333fc0，父验收 37b8d10 三项通过、Gameplay 查询仍运行，不推进 PR 当前 SHA。WorldCommand 明确绑定每日交易 expectedDay 或委托 due/cores/reward；使用原 transactWorkshopSave 锁内核查，过期拒写，领域不可用 blocked 与无 Web Locks unavailable 分开。工坊 React 委托按钮、Pixi 静态/动画人物点击与委托所/仓库共享 contractTarget/matchesContractTarget；不按 status 强制身份相等，现有 reducer 检查 offered/active、期限、资源，合法同目标连续付费采购保留。月光街移除按日重建 Action 的 key，使排队反馈不丢失。复用纯 reducer，不增账本/存档字段。更新既有测试：旧日排队购买必须 stale，重发成功；旧高额不能升级新订单；接受去重、合法重复采购与过期拒写、缺锁拒写。待双真实标签场景与同 SHA 四项 CI，未本地运行。完全相同目标重建 ABA 尚不能识别，不宣称解决；设备、通知、恢复仍待。U10 未验收，不合并发布或进入 U11。

U10-C2 双标签专项候选：在 eb009d4 临时分支现有 e2e/moonwork-routes.spec.ts 增加两视口共6例；同源轻量观察页持真实 Web Lock，严格检查待处理数与原主档，真实按钮排队后释放、等待队列排空，所有期望由原 domain reducer 推导。旧日轮班先于居民/市集采购，二者 stale、主档未额外变化；次日居民与采购竞争，居民水汽交付一次、另一采购不扣款；正常订单换期后旧高额拒绝、明确重发新高额与工坊同步；双委托所接受月纱一次、双仓库合法付费两次、关闭刷新全档守恒。只为场景初始化写有效前置存档，不注入交易结果。未本地运行或通过 CI；未覆盖工坊 Pixi 肖像跨入口的真实点击竞争、同目标重建 ABA、锁关闭异常。父 PR 4e8b7e2 Quality/Pixel success，Desktop/Gameplay 查询仍运行；暂保持 PR 验收 SHA，本提交仅临时候选，待前置通过再整合并完整复验。无新增文件、依赖或产品规则变更。U10 未关闭、不进入 U11、不合并、不发布、不重评。

U10-C3 设备目标保护临时候选：续 6156a62，PR 4e8b7e2 Quality/Pixel/Desktop success、Gameplay 查询仍运行。既有 runtime contract 增 transient PlotTarget（地块、设备 craft/level/worker/stored）；React 升级/拆除携带展示目标，锁内匹配后使用原 reducer。升级、移动与派工不因正常 stored 变化失效；拆除另校验 stored，防止丢弃新增物料；升级后同旧等级请求不重复购买下一等级；拆除成功才清理选区。移动发起绑定原设备，Pixi 点击锁前捕获地块和本地操作意图（工匠/建造/移动来源、工匠原位置），锁内校验目的地及来源，不按等待后的选区重新解释；React cinematic 仅选择明确地块。取消移动仍仅操作本地状态。一键派工和快捷布置保持已有幂等/前置约束。不新增持久化机器 ID，完全相同设备删除重建的 ABA 尚不可辨识；跨页通知历史载荷修复另列 U10-D。既有 Vitest 加目标匹配、真实纯 reducer 争用等级和拆除拒绝断言；真实双标签设备专项待补，尚未本地执行或 CI。无新增文件、依赖、账本或 schema。临时分支仍独立待整合，U10 未关闭，不进入 U11、不合并、不发布、不重评。

U10-C3 设备双标签专项测试候选（续 42c445a）：现有 e2e/moonwork-next-workshop.spec.ts 两视口各3例。真实 Pixi 画布按现有桌面/移动逻辑坐标点击，手机原生滚动定位，点击前 elementFromPoint 验证未遮挡；真实升级/拆除/移动/派工按钮，不注入 dispatcher 或经济结果。同源独立观察页持真实锁，逐笔确认 held=1/pending 1→2、初始全档不变，关闭持锁页触发浏览器释放，校验队列排空。旧等级重复升级或拆除不改已升级设备；重新选择新设备执行合法升级/拆除；移动后旧位置派工不得错派，重新选择实际新位置成功。比较真实 domain reducer 全档、双标签资源及关闭刷新持久化。未本地运行、无本候选 CI，不宣称通过；真实同形设备重建 ABA 仍未解决，U10-D/F 待办。PR 51bedc0 Quality success，其余查询仍运行；保持独立候选，前置稳定后整合并复验，避免覆盖新的自动争锁修复。无新增文件、依赖、存档字段或经营规则，不进入 U11、不合并、不发布、不重评。

U10-D 通知一致性候选（续 fec10d6）：复用 engine/src/workshop-save-transaction.ts 新增纯订阅桥 subscribeSaveNotifications，过滤键/clear、本地事件、pageshow/focus/可见 visibilitychange，统一清理监听；不增加状态管理或写入路径。Pixi 不再采用 StorageEvent.newValue，仅重读当前主档并以 observedRaw 去重，自己的写入先更新观察字节；重复/延迟事件不重绘、不清选择；真实外部改变维持既有清除暂态选择，读取失败/坏档保留原始字节并提示，异步挂载完成再重读。Zustand、人物剧情和召唤复用订阅桥，召唤恢复仍经原锁、同标签通知不递归恢复。现有 Vitest 增监听过滤/可见恢复/解绑测试；桌面真实月光街购买后工坊选择设备、注入过期通知（不注入经营结果）、校验选区/画面修订/主档及刷新。手机同类和实际后台休眠恢复待补；IDB 临时失败补偿另列 U10-F。PR 51bedc0 Quality/Pixel success、Desktop/Gameplay 查询仍执行；本次仍临时候选，无本地 Chromium 或新CI通过证据，待整合复验，不新增文件/依赖/schema，不进入 U11、不合并、不发布、不重评。

U10-E/F1 关闭等待标签及备份补偿候选（续 97fad7b）：Dexie 原镜像队列改为单一进行中任务与临时待镜像标记，主档有效变化触发、并发请求合并；失败保留标记，不自动循环重试，后续有效通知/恢复/重新订阅重试，即使主档 raw 未变。每次实际 IDB rw 事务取得顺序后读最新 localStorage，坏/缺主档绝不覆盖旧备份，相同有效 payload 不重复 put；不重放经营、不新增账本/schema、无额外定时器。新增双端各2个真实 E2E：仅注入 saves put QuotaExceededError，真实采购仍扣款一次，旧有效备份保留，恢复 put 后 focus 重试最新全档、刷新；真实两个街区购买排队（core 在前、fiber 在后），关闭等待 core 标签使 pending 2→1，关闭真实持锁页释放，仅存活 fiber 结算，主档/备份/刷新一致。仅故障注入及前置 seed，不伪造交易结果。未本地运行、未取得临时候选 CI；实际双恢复 modal 与召唤 journal 浏览器中断、完整源码审计仍待。PR 51bedc0 Quality/Pixel success、Desktop/Gameplay 查询仍运行；现有 Quality workflow 仅 main push / pull_request，临时 SHA API 确认无 workflow run，不改触发规则。保持候选独立，前置稳定后整合。无新增文件/依赖，不进入 U11、不合并、不发布、不重评。

U10-F2/F3 双标签恢复及召唤中断候选（续 8d8b33a）：替换原同页直接写回主档模拟修复用例为1440/390真实双工坊；先真实轮班及等待完整 IDB 备份，注入损坏主档，两个恢复 modal；peer 实际恢复、再轮班，原 modal 的 reset/restore 皆被既有锁内原字节校验拒绝，全档守恒并刷新。召唤两视口各 partial/committed 两例，通过真实 UI 召唤，故障仅注入 Storage 第二键写入+回滚 remove 或 journal cleanup，等待锁队列结束，读取真实 journal/支付/卡片，关闭故障页面、新开两标签经原恢复锁回滚或确认原 draw；partial 可重新明确抽一次、committed 不重抽，两者完整字节及刷新一致。不是强杀浏览器进程，故障注入后正常关闭页面，不宣称物理 crash 证据。未修改现有恢复 reducer、schema 或依赖；新增测试未本地/CI验证。PR 51bedc0 Quality/Pixel success，Desktop 原任务安装中文字体时取消、scene-art-review success，已请求重跑取消的 desktop-review job 143360824731；Gameplay 查询仍运行。C1–F 临时分支待整合，下一步完整门禁、全仓审计与实际验收，不进入 U11、不合并、不发布、不重评。

U10-G1 整合前差异与锁测试收敛（续 f1266d1）：GitHub compare 37b8d10...f1266d1 为8提交、27个既有修改文件；递归候选树不截断，已定位 engine/src、src 下运行源码范围，重点复核实际 main/runtime-contract/模型/领域交易、React 操作入口、通知、备份与测试选择器及初始值，未声称逐个文件全仓审计结束。临时候选此前仍携带旧 auto E2E，现从 PR 51bedc0 精确同步8个独立自动命令测试块，保留 C1/F2/C3 追加内容，不覆盖 PR。C1 轮班/重置复用 C3 同源独立持锁页关闭辅助；C2 交易每次竞争独立持锁页、读观察页不持锁，前台命令页查询队列和全档，严格 held/pending、真实按钮与完整结果不变；取消后台页面 release listener 依赖，未放宽超时/重试/门禁。未本地运行或获取临时CI，待同SHA编译及浏览器实证；PR 51bedc0 Quality/Pixel success、Desktop重跑/Gameplay查询仍运行，当前不推 PR，不创建新分支/PR，不合并/发布。已知同形设备 ABA、实际物理进程中断、手机延迟通知及全仓剩余调用点仍需记录或验收；U10未关闭、不进入U11、不重评。

U10-G2 写入入口审计第一批（续 ff723b1，2026-12-02）：固定候选树 app/src/engine/src 下 TS/TSX/JS/MJS 共156份、不截断；本轮批量读取37份（12个主写入/事务/存储模块、12个人物/大厅/召唤 UI 与入口、13个 app 路由及偏好/研究辅助），核查 localStorage/sessionStorage/IDB 写入及共享事务调用。主档写入仍由统一 Web Lock 下初始化、工坊动作/时钟、world-store 命令或明确恢复执行；人物剧情与召唤/收藏分别在同锁内，备份为原 IDB rw 镜像；欢迎与动效偏好为独立非经营键，退役住房为只读导出。发现大厅 gothic-lobby.tsx 接受月纱仍传旧字符串 'accept'，与 C2 WorldCommand 必填目标类型冲突；现用展示 worldCommand(world,'accept') 锁前绑定，guard 无有效 offered，区分 stale/blocked/missing/unavailable/error，捕获直接存储访问失败，不新增状态账本。改原 C2 双委托所测试为真实大厅与委托所竞争同一月纱目标，仍验证单次接受、合法两次仓库付费及全档刷新，两视口，不伪造结算。仅静态复核、尚无候选编译/E2E；其余119份运行源码及脚本/测试调用待继续核查，不宣称全仓完成。PR 51bedc0 Quality/Pixel/Desktop（重跑）success，Gameplay 查询仍运行，保持原验收 SHA；不新增文件/依赖/分支，不合并 main、不发布、不进入 U11、不重评。

U10-G2 第二批运行源码字面审计（2026-12-02，基于 1914fd2 固定树）：补齐剩余119份 app/src/engine/src 下 TS/TSX/JS/MJS 的逐文件读取与存储/事务符号扫描（首批37，合计156/156，树不截断）；覆盖全部引擎领域及绘制辅助、房间/人物/召唤展示、工坊与月光街/委托/仓库入口、核心模型与剩余 lib/types。检查 localStorage/sessionStorage/indexedDB/setItem/removeItem/writeRaw、共享锁/写快照/事务命令及 React onAction/Action 实际引用；未发现新增平行经营账本或首批大厅修复之外的旧 WorldCommand 入口。Pixi 动效偏好只读、房间本地预览/回放命中为注释，不参与经营；原有存档事务模块仍为权威写路径。另读取15份高相关 tests/e2e/scripts 检查 commitWorldAction、WorkshopAction、旧 toggle/剧情章节调用等；已读范围内未发现旧字符串事务调用，不能把134份测试/脚本全量扫描或编译验证标为完成。同步正式 PR 0860431 的实际 Pixi 3处渲染生命周期补丁与 E2E 4处测试补丁至临时候选，保留 C2 肖像目标和 C1/C3/F2 测试；精确上下文匹配，正常动画无上限、静态15 FPS、初始化停止 ticker、隐藏/电影式仍停止，真实按钮与原门禁保留。PR 0860431 Quality/Pixel success，Desktop/Gameplay 查询仍运行；本次不提前覆盖其 SHA，临时候选尚无独立 CI、未本地编译或 Chromium。静态扫描不是语义无缺陷证明；剩余脚本/测试调用、整合、实际运行、同形设备 ABA 与手机通知/物理中断风险继续记录。无新增文件/依赖/分支/schema，不合并main、不发布、不进入U11、不重评。

U10-G2 测试及脚本调用字面审计收口（2026-12-02，固定候选 21ad43f）：GitHub 递归树不截断，tests/e2e/scripts 下 TS/TSX/JS/MJS/CJS 共134份，按固定路径顺序分九批逐文件读取，134/134成功；首轮超出单次工具调用限制无有效结果，不计数，拆批后完整。扫描 commitWorldAction、WorkshopAction、mountWorkshopGame/Lab、patronTap、退役 toggleWorkshopAutoDelivery、recordWorkerStoryChapter、旧无参数 shift/reset/upgrade/salvage/toggle-move/select-plot/accept-patron/import-patron-core 及新 auto/锁/快照接口；未发现实际旧命令调用，但 tests/typescript-tailwind-migration.vitest.test.ts 仍有7条要求无目标旧命令的静态断言，必与当前候选源码冲突。本轮原地更新7条，明确校验 expectedRaw、expectedDay、PlotTarget、ContractTarget；额外校验 cinematic选择、大厅和通用Action的目标构造、runtime统一锁 dispatcher，不删除既有 React 单入口约束或削弱测试。结合此前156份运行源码静态扫描，字面审计覆盖290份，非语义完备证明，仍需真实编译/单测/双端浏览器。正式PR 0860431 Quality/Pixel/Desktop success，Gameplay查询仍运行；本次只更新既有临时分支，前置回归通过后整合，若失败先修复。无新增文件/依赖/schema/分支，未本地执行或获临时CI，设备同形ABA、手机通知及物理中断剩余风险未关闭。不进入U11、不合并main、不发布、不重评。

U10-G3.1 临时候选整合准备与手机通知专项（2026-12-02，续58e76db）：正式 PR 161e5b0 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717797)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717789) success，[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717785)、[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717796) 查询仍运行；前一0860431完整玩法223 passed/1 flaky/3 skipped，零flaky门禁失败。精确同步161e5b0双工坊实际前台激活轮询及标签诊断到临时分支，保留15s/120s、实际点击/锁及全档断言。新增390px真实工坊+月光街专项：仅在隐藏页捕获并阻止该主档真实storage事件，确认至少一次漏收、后台旧HUD与已提交真实采购不同；实际切回前台（不伪造visibility/focus）读取最新主档，验证库存地块增量、HUD、真实Pixi选区；再注入延迟旧通知/重复通知，验证不回滚、不清选区、不重绘、全档和刷新字节一致。交易预期来自buyTownSupply纯reducer，100→88；不是已通过测试或真实OS休眠/强杀证据。桌面原专项保留，不修改生产代码、存档结构、经济、依赖或CI门禁；新增测试尚未编译/Chromium执行。G2 290份字面审计不重复；正式候选仍在独立验收，未整合入PR，不新建分支、不进入U11、不合并main、不发布、不重评。剩余同形ABA、物理进程中断、全部新增用例编译及双端实证仍为门槛。

U10-G3.2 双候选 Git 整合（2026-12-02）：共同祖先 37b8d10，正式父 161e5b0（独有4提交/4文件），临时父 73f714b（独有13提交/29文件）。对正式候选相对共同祖先的两份代码文件逐个核对 unified diff 的完整 postimage（workshop-lab-stage.ts 3块、moonwork-next-workshop.spec.ts 3块），6/6 已逐字包含于临时文件，保留临时分支全部代码与测试 blob；两份既有文档保留双方全部历史新增段落，只收敛唯一 U10 状态行。构建双父 Git merge commit 于既有临时分支，不改 main/PR HEAD，不覆盖或丢弃任何一侧提交。整合时正式父同 SHA 状态：Gameplay Browser Review: in_progress；Desktop Visual Review: in_progress；Quality: success；R12 Art Pixel Evidence: success。本整合提交非正式 PR 验收基线，未本地编译、未运行 Chromium；不能以父提交 CI 代替整合 SHA 验收。待正式父四项全绿，确认 PR HEAD 仍为父/祖先，非强制快进至整合候选，独立执行 G4–G6；如父失败，先修复、重新核对并收敛差异，不绕过门禁。G2 290份字面扫描不重复；手机通知专项仍待实际验收，同形设备 ABA 与物理进程中断风险未关闭。无新增文件/依赖/分支，不进入 U11、不合并 main、不发布、不重评。

U10-G3.3 正式候选第二次回归阻塞修复（2026-12-02）：161e5b0 同 SHA Quality（63文件/309 Vitest）、Pixel、Desktop success；[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717796/job/143409945404) 227项/222 passed/2 flaky/3 skipped/0 failed，零flaky门禁失败。390px start 首次在 close holder 后、确认队列排空前的5s HUD断言超时（false），pause 首次在第二标签 locator.click 的 visible/enabled/stable 等待15s超时，重试均通过；未证明具体 Chromium 调度根因或经济不变量失败。正式 E2E 先关闭真实持锁页，再在原15s期限交替实际前台激活并确认锁队列完全排空、核对完整主档，再逐个激活校验双端HUD/全档；按钮保留真实物理输入，使用两次稳定、可见、启用、无遮挡的 DOM 原生命中及坐标检查，再用 Playwright mouse.click，避免仅依赖跨标签 RAF stability 等待。保留原15s/120s及重试门禁、两个 pending/一个 held、初始与最终全档、刷新断言，无 force、无 DOM click、无伪结算、无生产代码变更。新修复未本地运行，须同 SHA 四项复验；已整合的临时 b2d992f 保留并需同步本修复后再安全快进，不提前推进 PR 到累积候选。G2 不重复；同形ABA、手机漏通知实证、物理进程中断仍待验。U10不关闭、不进入U11、不合并main、不发布、不重评。

U10-G3.3 临时整合候选同步（2026-12-02）：将正式 cbe87cb 的完整双工坊自动命令测试块逐字同步到 b2d992f，核验旧块与正式父161e5b0完全一致；保留所有累积事务实现、手机漏收通知专项及既有测试。双父提交（临时 b2d992f、正式 cbe87cb）保留双方历史；本临时 SHA 不推进 PR，正式父新CI须独立全绿再非强制快进。未本地执行编译或Chromium，G4–G7 仍未完成；同形ABA、物理进程中断及手机实证仍待。不进入U11、不合并main、不发布、不重评。

U10-G4 整合编译阻塞修复（2026-12-03）：正式父 cbe87cb 四项 CI success，Gameplay 227项/224 passed/3 skipped/0 flaky/0 failed、63文件/309 Vitest；PR #65 已非强制快进至 dcb9bd9，main 9e683cf 不变。整合 SHA dcb9bd9 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46991174336) checks success（Next typecheck、Lint、63文件/315 Vitest），static-export success，pixi-v2-scaffold 在严格 engine typecheck 失败，[原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46991174336/job/143858263538) TS2322 main.ts:155/352，string|null 不能赋给 string；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46991174466) success，Desktop/Gameplay 查询仍运行。根因：初始化有效存档分支将 raw 缩窄为 string，observedRaw 无显式注解导致推断 string，但后续锁内读取、通知桥需要记录真实可空原始字节。显式声明 observedRaw:string|null，保留 null 表示缺失，原校验、失败关闭、事务锁、通知去重、存档字节、测试和 strict/noEmit 不变，不使用断言或强转隐藏缺失。仅一处生产类型声明及两份现有文档更新；需新 SHA 四项独立验收，不复用旧 CI；当前无本地编译证据。临时 dcb9bd9 保留为整合检查点，正式 PR 独立推进修复，不再创建平行候选。同形 ABA、手机漏通知实证、真实物理进程中断仍待，不进入 U11、不合并 main、不发布、不重评。

U10-G5.2 浏览器专项阻塞修复（2026-12-03）：正式2c928b5 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46992418885) success（63文件/315 Vitest、Next/Pixi严格编译与构建），Pixel success，Desktop重跑仅取消的scene-art-review [job](https://github.com/kunlong-luo/monster-apartment/actions/runs/46992419013/job/143870948255) 8 passed后整体success；[Gameplay原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46992418888/job/143862869154) 252项/247 passed/2 failed/3 skipped/0 flaky。1440px搬动派工两次120s超时，retry明确在1135点击 console-tab-roster（gothic-workshop.css 桌面display:none），未完成事务竞争，改为实际激活、精确grid、仅手机可见栏目按需切换，桌面明确栏目隐藏并等待真实工匠；复用已验证双工坊原生命中两次稳定坐标+真实mouse.click，禁止force/DOM click。390px漏通知两次在采购前等待hidden失败（实际visible），不证明产品同步失败。改为明确故障注入：捕获真实主档storage通知及附带生命周期唤醒，验证真实采购、漏收计数、旧HUD与新全档并存；真实前台激活后显式解除故障并注入pageshow，验证真实HUD/Pixi库存、旧通知不回滚、选区和重绘计数、刷新全档字节不变。不伪造visibility、不改结果、不增加120s/15s限额；该用例是受控生命周期恢复而非真实OS后台/BFCache/物理进程中断证据，实际手机休眠恢复仍待外部实证。仅现有E2E及两份文档；无生产代码、经济、schema、依赖、CI门禁变化。G4已在旧SHA通过，新SHA需全量独立复验；G5/G6未关闭，同形ABA及物理中断仍待。不进入U11、不合并main、不发布、不重评。

U10-G5.4 同形设备身份保护候选（2026-12-03）：880903e Quality/Pixel success、Desktop scene-art-review success、完整Gameplay 252项仍在运行；当前为明确源码缺陷修复而推进正式分支，旧在途CI可能按并发策略取消，不能计为通过。唯一 V2 主档新增可选 deviceSerial 高水位及 Machine.instanceId（非经济数值、无第二账本）；旧 V2 原始字节读取不迁移，首次建造从1分配、后续建造严格递增，拆除不回收、移动/派工/升级/库存/生产沿用原字段。锁内 matchesPlotTarget 同时比较实例，旧无ID设备在同形重建后也拒绝；有效存档的确认重置按旧高水位分配两台新设备ID，安全整数耗尽拒写。验证器拒绝重复/非正整数/越过高水位/无高水位的ID；自动布局签名仅对有ID设备附加身份以防同形换机继承周期，旧布局签名不变；Pixi差分重建实例变化。新增4项Vitest（真实事务reducer连续两次同形重建与旧/新报价、身份传递、时钟/视觉差分、旧字节/非法ID/正常重置/上限），未执行本地测试，须最新SHA四项CI及双视口真实ABA E2E。设计取舍：可选单调序号兼容旧存档，但备份回滚、损坏/缺失主档重置可能丢失高水位，不能证明跨恢复世代ABA防护；同形空地、完全相同快照回滚也不在本修复闭环内。G5.5须审计恢复世代、跨标签实证及兼容，真实OS休眠/物理中断仍待验。禁止回滚旧体系、无新增文件/依赖/分支，不进入U11、不合并main、不发布、不重评。

U10-G5.5 恢复世代及双端同形设备保护候选（2026-12-03）：9db68f3 Quality/Pixel/Desktop success，63文件319 Vitest通过，Gameplay查询仍运行。单调实例序号之外，在唯一V2主档加入可选deviceEpoch UUID v4；现有有效存档直接读取不迁移。新建/缺失主档恢复、显式有效备份恢复、损坏确认重置、有效存档确认重置均在原Web Lock及既有CAS条件内生成新世代；UUID生成或校验失败关闭写入，无时间戳/不安全降级。设备目标（含空地）比较世代+实例+既有字段；生产/采购/移动/升级保持世代，正常纯reset保留旧世代直到实际持锁替换，旧存档与经济、备份内容、自动计时不变，恢复只增加/替换身份元数据。新增1项Vitest（回滚同序号/同空地、旧报价拒绝、新报价合法、非法世代拒绝、实际UUID），既有双端恢复E2E完整经济快照比较改为只允许新世代差异；新增两视口真实拆除/重建/旧按钮拒绝/重新选择合法拆除/关闭刷新专项，故障注入仅延迟真实通知和唤醒，不伪造存档或交易。共用既有通知故障辅助。另核实gothic-workshop.css桌面scene布局隐藏全部console-panel，修正此前PC派工测试未展开控制台的缺陷；真实布局按钮展开，手机用真实栏目。未本地执行、新SHA须独立完整CI；旧在途CI可能取消。跨世代保护限于设备目标，不能宣称跨恢复的全部契约/日历意图、同世代空地重复占用清空、真实OS休眠及物理进程中断均已验收。无新增文件/依赖/分支/账本，不进入U11、不合并main、不发布、不重评。

U10-G5.5 追加回归证据及画布入口收敛：9db68f3 [Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46998096869/job/143883065181) 最终252项/247 passed/1 failed/1 flaky/3 skipped（零flaky门禁失败）。1440px搬动派工首次未找到v2-move（选区未建立），重试派工工匠不可见；前述9e78523已补齐桌面真实控制台展开，未证明选区首次缺失根因。1440px旧升级首次选择后v2-salvage hidden（重试通过）。共用真实精确网格激活辅助：实际前台可见、仅非当前grid点击切换，验证React data-view和Pixi presentation/ticker运行，再两次相同的原生命中坐标/画布尺寸，真实鼠标仅点击一次；原生移动/建设/派工锁及经济断言不变、不强制点击、不重发交易，保持15s局部及120s总限。新候选需全部CI与新增双端ABA验证；未本地运行，不宣称根因已闭环。

U10-G5.6 回归阻塞修复及渲染进程崩溃专项候选（2026-12-03）：b930b63 Quality/Pixel/Desktop success，63文件/320 Vitest；[Gameplay原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47000999054/job/143893449765) 254项/245 passed/5 failed/1 flaky/3 skipped。新增双端同形换机与受控通知恢复未列失败/跳过。确定性4失败（character-life首次选择、工坊陈旧轮班重置各2视口）只因新主档deviceEpoch实际UUID与旧无世代newWorkshop模板全等比较冲突；修复为校验严格UUID、其余完整经济快照全等、基线真实世代参与后续reducer/字节守恒，不去掉字段或降低断言。390px搬动派工首次新派工未写入、retry移动按钮未激活；旧升级首次locator.click等待稳定15s超时、retry通过。统一设备按钮真实前台激活+可见/启用+两次稳定原生命中，队列排空轮询逐次激活实际标签；明确移动/派工意图与两端运行时#summary已消费搬动快照后才发新派工，保持单次点击、真实锁、全档及刷新；未证明手机具体根因，需复验。既有召唤WAL四个正常close用例全部保留并扩展四个renderer-crash（partial/committed ×1440/390），受控写入故障和journal原始字节/队列排空验证后，经真实Chromium CDP Page.crash并必须观察page crash事件，再打开两个新标签验证回滚/精确提交、票券/图鉴/日志、再次合法召唤与刷新。此为故障后真实renderer crash恢复专项，不是交易写入瞬间物理强杀、整个浏览器进程/OS中断或真实手机后台休眠证明。仅3份既有E2E与2份文档；不改生产代码/存档/经济/依赖/门禁，不新增文件/分支。新SHA须独立同SHA四项CI；预计258浏览器、320 Vitest，未本地执行，G5.6/G6/G7仍待；跨世代非设备意图及同世代空地ABA仍有边界。不进入U11、不合并main、不发布、不重评。

U10-G5.8 跨恢复世代经营命令候选（2026-12-03）：0e4069b Quality/Pixel/Desktop success，63文件/320 Vitest；[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47020727366/job/143961447598) 258项/254 passed/0 failed/1 flaky/3 skipped；四项renderer crash均未列失败/flaky/跳过，前五项确定性失败消除。仅1440同形换机fresh确认的salvage hidden，retry通过；保留陈旧网格请求与全档断言，fresh步骤桌面改为真实全景站点按钮且校验plot/aria，手机保留网格，未证明Pixi漏选根因。复用唯一V2的deviceEpoch：WorldCommand七种交易/委托绑定显示世代并在锁内先校验；React runtime dispatch 显式传入显示世代，Pixi plot及带原报价的patronTap也绑定，锁内拒绝旧世代包括shift、reset、快捷布置、派工；恢复世代变更清除暂态选择并完整重绘，不伪造手动生产动画。自动生产/自动履约四个显式目标状态锁内世代校验，stale专门提示；后台tick仍只消费锁内当前快照，无旧意图。新增2项单测（7种旧world命令、4种旧auto目标与新合法命令）及双端真实确认重置→旧shift/采购队列拒绝→重新采购完整存档；预计322 Vitest/260浏览器，未本地运行，新SHA独立四项CI。旧档undefined与undefined兼容，不增schema/账本/依赖/文件/分支；同世代空地ABA仍待G5.9，真OS后台及整浏览器强杀仍无证据。不进入U11、不合并main、不发布、不重评。

U10-G5.9 同世代地块占用ABA保护候选（2026-12-03）：c629482 Quality/Pixel/Desktop success，63文件/322 Vitest，Gameplay实际开始260项仍运行，无终态证据；为修复已知业务缺陷推进新SHA，旧CI可能按并发策略取消。唯一V2主档增加可选15位plotOccupancy非负安全整数数组（独立于Pixi视觉重绘计数、非经济账本），旧档缺失视为0且读取不写迁移。建造/拆除只递增目标地块，搬动同时递增起点终点，正常纯reset全部递增并继续原设备序号策略，实际恢复另有deviceEpoch；失败/溢出原状态不写、校验拒绝非法长度/类型/负数/非安全整数。PlotTarget锁内比较世代、占用版本、设备实例及原字段；空→建→拆→空、设备搬走又搬回均拒旧报价，不影响无关地块、派工/升级/日历/生产/采购的占用版本。新增2项真实事务reducer单测（旧建造/搬动、返回原位、无关地块、兼容/重置/溢出）和双视口真实UI建拆后旧空地建造拒绝→重新确认合法建造→关闭刷新；仅通知故障注入，完整经济快照断言。预计324 Vitest/262浏览器；未本地执行，不宣称通过。旧版本应用并发写入不认识新元数据、真实OS休眠/整浏览器强杀及同世代非占用属性ABA未获完整证据；不新增文件、依赖、分支或独立账本，不进入U11、不合并main、不发布、不重评。

U10-G6 最终专项验收通过（2026-12-03）：正式代码基线 [6c2182a](https://github.com/kunlong-luo/monster-apartment/commit/6c2182a1fe134c43ee6d33d6e0b3b2317a4ea48f) 同 SHA 四项 CI 全部 success。[Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271351/job/143979838171) 63/63 文件、324/324 Vitest（存档事务17、工坊27、自动履约14），checks/static-export/pixi-v2-scaffold 成功；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271320) 工坊定向35 passed、研究场景8 passed、实际自动生产1 passed，其他双端定向成功；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271265/job/143979837062) 1 passed；[Gameplay full 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271273/job/143979982222) 262项/259 passed/3 skipped/0 failed/0 flaky（19.7m，CI failOnFlakyTests 启用）。回读同 SHA 授权4K、R09性能、WebGL 三个条件跳过源码，以及 G5.8/G5.9 双端无 skip 专项；未重新逐份扫描全部34份 spec，完整 dot reporter 不逐项打印名称/交易值。G5.8 真实确认重置先行，旧轮班/市集采购拒绝，重新购买合法、三页全档与关闭刷新一致；G5.9 真实建造→拆除→空地的旧建设拒绝、重新确认建造合法、占用版本2→3、两页全档和刷新一致。17项事务单测包含空地建拆ABA、搬回原位、无关地块、旧档兼容、非法占用版本、重置及安全整数耗尽拒写；恢复世代/设备实例/地块占用版本共同绑定锁内目标，保留唯一经营快照与原保存键。G1–G4 既有整合及290份字面审计不重复，非任意动态语义证明；G5.4–G5.6 设备身份、恢复世代及受控故障后真实 Chromium renderer crash 亦纳入本次完整回归。截图归档：[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271320/artifacts/15681464908)、[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271320/artifacts/15682215677)、[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271265/artifacts/15681876034)、[玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271273/artifacts/15682566849)。未本地执行、未人工阅图；真实 OS 休眠、整个浏览器进程中断/写入瞬间物理强杀、旧版本客户端并发写入及同世代非占用属性 ABA 仍是边界，不宣称解决。既有视觉/发布欠账和 U12/U14/U15 门禁保留。G7 仅更新现有架构与台账，新文档 SHA 独立核验；临时分支 `r14-u10-c1-staging`（dcb9bd9）已由 compare 确认是正式候选祖先（正式领先8、临时领先0），未被任何开放 PR 引用，可删除；当前接口无删除分支操作，尚未实际删除，G7 清理未关闭。PR #65 保持 Draft，main 9e683cf 不变；不进入 U11、不合并、不发布、不重评。

2026-12-03 · U11 旧记录保护专项候选：整合前置 [167bb7d](https://github.com/kunlong-luo/monster-apartment/commit/167bb7db03e292dd94defdd3d8e6165097930d3a) 同 SHA 四项 CI success：[Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036331067/job/144013340755) 63文件/324 Vitest；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036330971)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036330952)、[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036331099/job/144013341188) 262项/259 passed/3 skipped/0 failed/0 flaky（20.4m），[截图](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036331099/artifacts/15686888958) 已归档，未人工阅图。现有路径审计577份文本、旧引擎/路径0违规、CSS0引用；旧键唯一生产字面入口为公寓只读导出，3份测试引用，19份历史文档。回读实际公寓、欢迎页、存储及工坊入口；不恢复旧引擎或旧账本。现有损坏旧档测试只检查文件名及本地值，无法证明下载字节；扩展为1440/390 × 正常/损坏4项真实下载，单次种子避免刷新重置掩盖写入；包含CRLF、中文、emoji及空白，读取实际下载文件与原字符串UTF-8字节比较，导出前后完整现行主档与旧档一致，真实市集采购200→176及回公寓/刷新后核对全档、旧档不变；无旧档时真实导出提示及刷新仍不创建旧键，欢迎页双端新玩家进入后亦断言缺失。未改生产逻辑/保存键/经济/依赖/门禁；预计265浏览器（原单例替换为4例），324 Vitest。尚未本地执行或取得新SHA CI；文字扫描非任意动态语义证明，Blob对原始JS字符串的UTF-8编码（不声称任意非Unicode二进制存档）。U11候选待验；U12/U14–U16仍保留，main不变、不发布、不新增分支、不重评。

U11 验收阻塞修复候选（2026-12-03）：aa19089 同 SHA Quality/Pixel/Desktop success；[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47066532079/job/144114840780) 265项/260 passed/2 flaky/3 skipped/0 failed（22.5m），CI failOnFlakyTests 门禁失败。两项均为既有 U10 设备专项：390px old salvage 首次在旧报价拒绝后的fresh拆除全档轮询5s超时（260星币/Lv2仍在，预期273/空地）；1440px same-shape replacement 首次在真实拆除后fresh建造全档轮询5s超时（104星币/空地/serial1/占用3，预期82/新设备/serial2/占用4），retry均通过；U11四个实际下载及新玩家用例未列失败/flaky/跳过。未证明丢点击、Pixi/React调度或事务拒绝的确切根因，不将本轮解释为已证实经济破坏。保留真实旧报价拒绝、全档等值、单次点击、锁/刷新及零flaky门禁；现有原生命中辅助在两次稳定几何采样之间先真实移动鼠标以捕获hover/画布滚动后的实际命中，不重试经济点击；fresh拆除/升级前等待陈旧选择消失、重新选中06号地块及Lv2→3真实报价，fresh建造前等空地实际运行时summary、余额及旧按钮消失、真实建造选择提示，两处均增加明确运行时成功反馈断言后保持完整主档比较。仅既有E2E及两份文档，不改变生产、存档、经济、测试总时限/重试/门禁或依赖；仍须新SHA独立四项CI，未本地运行/人工阅图，不声称已修复根因。U11待复验，不提前进入U12、不合并main、不发布、不新建分支、不重评。

U11 最终通过并进入 U12 现行恢复候选（2026-12-03）：[93c2166](https://github.com/kunlong-luo/monster-apartment/commit/93c2166157d1c775e12af57c0b64138c5bb36656) 同 SHA [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168574/job/144179159177) 63/63 文件、324/324 Vitest、577份退役审计0违规、静态导出/Pixi构建成功；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168548)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168619) success；[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168543/job/144179158522) 265项/262 passed/3 skipped/0 failed/0 flaky（17.2m），[截图](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168543/artifacts/15709157126) 已归档，未人工阅图。U11正常/损坏旧档双端真实下载、全档守恒及新玩家缺键测试均纳入完整回归；两个旧设备flaky未再出现。新U12源码缺陷：readWorkshopBackup将IDB不存在/非法记录/读失败全部折成null，主档缺失时可能按新玩家初始化并将有效但暂不可读的备份覆盖。改为valid/missing/invalid/unavailable判别结果；仅成功读取确认为missing才初始化，valid才恢复，invalid/unavailable拒写，原Web Lock内仍重读主档并优先保留其他标签新写；有效主档不依赖IDB。现有损坏档弹窗区分备份不存在/损坏/暂不可读，缺档且不能安全初始化时工坊停止加载而非虚假余额；显式重置仍保留原CAS/确认入口。权衡：IDB不可用且主档缺失的新玩家也会被阻止，避免将未知历史当空白，恢复权限后刷新；非新保存键或第二账本。既有双端双标签恢复/陈旧重置拒绝保留；扩展损坏原档真实下载UTF8比较、双端明确重置全档与UUID/刷新；缺失主档恢复扩展双端×正常/注入原生IDB读取失败4例，真实备份及完整恢复仅允许新世代差异、恢复后主档/备份/跨页刷新一致，故障期间不创建新主档。预计269浏览器、324 Vitest，未本地执行，新SHA四项CI待验。非法备份分支与显式恢复/重置的权限/锁/写入故障仍需专项覆盖核对；不宣称已穷尽故障或跨浏览器实证。仅现有3份运行模块、1份测试、2份文档，不新增文件、依赖、分支或门禁。U12待验，U14–U16仍保留，main不变、不发布、不重评。

U12 第二次验收修复候选（2026-12-03）：abbc967 同 SHA Quality/Pixel/Desktop success；[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47088962472/job/144192541899) 269项/264 passed/2 flaky/3 skipped/0 failed（26.1m），零flaky门禁失败。两项均为1440px旧升级/拆除事务专项的fresh操作：升级首次状态仍为设备选择说明、未观察到已改造；拆除首次未观察到重新选中06号地块；重试均通过，U12新增六个恢复用例未列失败/flaky/跳过。保留双方初次真实Pixi选区、原始命令争锁、旧报价拒绝、全档守恒及关闭刷新；桌面fresh确认改为既有真实生产全景站点（plot5、Lv2、aria-pressed、实际情境面板），单次真实按钮click完成新报价；手机保持原网格，新增断言保留。此为独立真实入口专项，不是修复或证明任意桌面Pixi重复点击，具体根因仍未实证。另补1440/390非法备份真实原生IDB专项：实际轮班及完整镜像后离开工坊，注入version999恢复副本并移除主档；两次进入公寓皆不可用、无伪造余额、主档不创建、非法备份完整保留；仅移除测试故障（恢复先前真实备份），正常初始化须新UUID且其余完整快照一致，镜像一致。保留正常/读失败的既有专项。预计271浏览器/324 Vitest，新SHA待独立四项CI。未改生产逻辑、测试时限/重试/门禁、依赖/保存键/分支；未本地运行或人工阅图。显式恢复/重置锁与存储写入失败仍待专项，U12未关闭、不进入U14、不合并main、不发布、不重评。

U12 显式恢复异常候选（2026-12-04）：前置 985f3eb Quality/Pixel/Desktop success，Gameplay run 47121754757 首次仅 Set up job、日志404且无artifact，第二次仍 in_progress，尚不能断言测试或底层失败原因。保留该候选原分支指针与CI；本轮准备其直接子提交，待前置验收核实后再快进。运行端仅区分恢复/重置的缺锁、事务失败与原档比较冲突提示，保留原Web Lock、原始字节比较、写入及新deviceEpoch逻辑，不更改经济或恢复授权。新增1440/390×缺锁/主键QuotaExceededError四项用例，每项均实际轮班及真实IDB完整镜像，损坏主档后加载真实恢复界面，注入单文档原生能力故障，分别点击恢复和重置，核对准确提示、原始字符串、完整有效备份及弹窗仍在（quota额外断言两次真实写入抛错）；刷新仅解除注入故障，缺锁组真实恢复、quota组真实重置，核对全档、新UUID、备份镜像与刷新一致。故障解除后的成功路径分组覆盖，不声称每种故障与每种成功动作的笛卡尔积；不模拟真实磁盘耗尽或OS权限系统。预计275浏览器、324 Vitest，未本地执行，新SHA无CI，不宣称通过；无新增文件/依赖/分支/门禁变化。仍须确认985f3eb完整回归结果及新候选独立四项CI；U12待验，不进入U14，不合并main、不发布、不重评。

U12 前置完整回归通过与最终候选证据更新（2026-12-04）：[985f3eb](https://github.com/kunlong-luo/monster-apartment/commit/985f3eb429216da0ca5322c601bd49e951cf1eed) Quality、Desktop、Pixel 均成功；Gameplay run 47121754757 第2次实际执行 [job 144718409435](https://github.com/kunlong-luo/monster-apartment/actions/runs/47121754757/job/144718409435)，271项/268 passed/3 skipped/0 failed/0 flaky（16.0m），[截图](https://github.com/kunlong-luo/monster-apartment/actions/runs/47121754757/artifacts/15791260054) 已归档，未人工阅图；前置非法备份及设备fresh入口纳入成功回归。第1次setup异常无日志不算产品测试失败或已证实基础设施原因。前置四项CI通过，不继承给新SHA。[c26ef8c](https://github.com/kunlong-luo/monster-apartment/commit/c26ef8c18d1783fbe3be25f3455d2901d92a23de) 已非强制快进既有候选分支并实际PR回读确认，显式恢复异常四项用例与提示分类已接入，但按head及PR测试合并SHA查询无工作流、head check-runs为0，未取得该提交运行证据。此次仅补已发生的验收证据与风险状态，不修改生产代码、测试、门禁、依赖、分支或保存键；新提交仍需四项独立CI，预计275浏览器/324 Vitest。U12待最终验收，不提前U14、合并main、发布或重评。若新SHA仍无检查，需查GitHub Actions实际触发/权限；不得重跑旧SHA冒充新候选或重复空提交。

U12 最终专项通过（2026-12-04）：[c26ef8c](https://github.com/kunlong-luo/monster-apartment/commit/c26ef8c18d1783fbe3be25f3455d2901d92a23de) 四项同SHA CI全部 success。[Quality checks](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347690/job/144726519519) 63文件/324 Vitest 全通过，577份退役住房文本、0旧执行路径、0退役住房执行/路径违规（runtime 1/tests 3/tooling 0/docs 19/internal 0/css 0）；Pixi编译及静态导出成功。[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347742/job/144726518993) 原始日志275项、272 passed、3 skipped、0 failed、0 flaky（17.5m）；四项新增双端显式恢复/重置缺锁及主键写失败用例纳入成功全量回归。[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347661/job/144736108588) 工坊35 passed、真实自动生产1 passed及其余定向通过，[研究场景](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347661/job/144736111903) 8 passed；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347676) success。桌面首次取消后同SHA重跑成功，取消原因未实证。截图归档：[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347742/artifacts/15790698428)、[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347661/artifacts/15793035212)、[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347661/artifacts/15789991998)，未人工阅图。关闭U12专项；受控注入非真实OS/磁盘耗尽验证，不声称所有环境完全无风险。U14下一项：以1440×900、390×844真实截图逐页验收大厅/公寓/工坊/街区/仓库/委托/图鉴/召唤/欢迎及四间人物房间，核对溢出、遮挡、tooltip、导航、研究入口隔离；须实际阅图，不以CI或归档替代。此次将此前准备文档bfc7842的前置证据及最新终态合并至c26ef8c的直接文档子提交（仅两份既有文档）；不修改运行代码、测试、工作流、依赖或分支。新文档SHA仍须独立检查，不挪用c26ef8c的CI作为新SHA通过；U15/U16仍待办，main不变，不合并不发布不重评。

U14 首轮真实阅图及首批修复准备（2026-12-04）：实际下载 c26ef8c [Gameplay ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347742/artifacts/15790698428)，逐张查看26张PNG（12桌面/14手机）；欢迎、大厅、公寓、工坊、召唤多处中文空白/方框，三个工匠手机房间出现半透明入场画面与图鉴重叠，手机召唤主立绘尚未出现，部分Next开发徽标入镜；Gameplay仅fc-match sans-serif，而Desktop工作流安装fonts-noto-cjk，源码证实房间测试在toBeVisible后即截取、召唤手机仅等待核心按钮。截图证据不等同正式部署缺陷。手机公寓打开菜单截图中第四入口被剧情面板覆盖，源码 GothicRoomDoors 与后置 ga-lower 均z=3，header z=5；仅打开手机菜单时提升至z=4，桌面和关闭状态保留原层级，既有测试新增四个实际elementFromPoint命中断言与共享日期就绪检查。完整Gameplay补与Desktop一致的CJK系统字体安装及Sans/Serif中文字体匹配门禁（无运行时CDN或新应用依赖）；既有手机房间截图用reducedMotion/实际图片解码及opacity确认，召唤手机等待真实立绘解码，截取时仅隐藏Next开发portal；不删除业务UI、不改变测试重试或通过门槛。四间房在Gameplay桌面归档为1280×720（另有Desktop工作流1440×900截图待实际读取）；月光街/仓库/委托/图鉴缺该ZIP的双端证据，需从Desktop归档补验。概念房间仍为concept，不能宣称独立HD场景完成。此为首批修复候选，未本地执行、未取得新SHA CI及修复后截图，不关闭U14。保留2122161在途CI；准备提交待接入，main不变、不合并、不发布、不重评、不新增分支/文件。

U14 第二轮实际阅图（2026-12-04）：下载2122161 [Desktop ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47244893962/artifacts/15794161869)（约145.7MB），实际核对21张截图：街区/委托/仓库/图鉴各1440×900、390×844；四个桌面房间1440×900、四个手机观赏房间390×844；公寓菜单3张；大厅tooltip双端2张。安装CJK的Desktop截图中文可读，说明首轮缺字与采集环境有关，不证明玩家所有设备字体正常。街区市场及仓库截图来自滚动位置，委托/仓库/街区长面板仍需验证首屏标题、滚动可达；图鉴横向卡片为有意滚动，不能凭部分卡片出框判横向页面溢出。手机公寓第四门确实被剧情面板覆盖，首批z层修复仍待复验。桌面三工匠剧情房间为concept绘景；名为desktop-room-yuesha-v369的原图实际仍在公寓读取记录，证据不合格，新增真实立绘解码、剧情轨及按钮trial命中、所有祖先opacity稳定后截图。手机四间R12-60截图为观赏模式，不是剧情交互证据；其独立高清立绘与背景可见但存在Next 1 Issue标记。Desktop [日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47244893962/job/144745537773) 证实CharacterGalleryPetals SSR ambient/client reduced属性及transform不一致；本轮以useSyncExternalStore服务端false快照/客户端真实matchMedia及change订阅修复图鉴首次水合，新增初始reduce与两次媒体切换、console/pageerror水合断言，保留原动画及浏览器设置，不使用suppressHydrationWarning。观赏截图增加真实toggle命中及截图时开发portal隔离；不以隐藏徽标代替修复，其他水合警告仍须审计。大厅tooltip两尺寸示例可读；不代表全部tooltip通过。以上是第二轮候选，不是已验证修复，未执行新SHA CI，U14继续；不改经营/依赖/门禁，不新增文件、分支，不合并main、不发布。

U14 第三轮验收及测试修复准备（2026-12-04）：两批已正式快进至 [cb7eb4c](https://github.com/kunlong-luo/monster-apartment/commit/cb7eb4c2672cff268484ae2cf9caad609f7c75ca)，同SHA [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390572/job/144757433850) 63/63、324/324 Vitest、设计/类型/Lint/Pixi/静态导出成功、退役执行路径违规0；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504) 失败，研究 job [8 passed](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504/job/144757432996)，普通 job [原始失败日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504/job/144757433381) 指向 cinematic-summon.spec.ts:279，320/390 HUD测试在390找不到 dedicated-heroine img。真实组件 SummonHeroineSpotlight 默认月纱用 yuesha-bust-v3.webp 且无该属性，属性仅用于三工匠；此为已证实选择器不匹配，不能据此断言生产图片加载故障或已正常绘制。修复测试保留默认月纱身份、唯一img、真实src、可见/入视口及解码断言，现有工匠断言与布局/经济断言不变；Desktop归档增加既有summon-mobile.png，不改运行组件/依赖/门禁/重试。实际下载[普通13张](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504/artifacts/15797275077)和[研究14张](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504/artifacts/15792634507) PNG，逐项查看缩略预览，累计74张（含不同模式及重复构图，不是74个独立缺陷）。手机第四房门已显示于剧情卡之上；普通欢迎、大厅、公寓双端可见，部分Next徽标仍入镜；六门研究图四视口仍是未批准素材，不能当正式公寓。未取得本轮召唤成功截图、房间及图鉴完整修复后证据；其余首屏/滚动/tooltip/水合与DPR2欠账仍待验。Pixel与Gameplay最后查询仍运行，旧候选CI不继承给本修复。此次准备提交为cb7eb4c直接子提交，未本地执行，U14不关闭，不进入U15/U16、不合并main、不发布、不重评、不新增分支或文件。

U14 第四批水合修复候选（2026-12-04）：cb7eb4c [Gameplay full原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390484/job/144757586772) 276项/272 passed/1 failed/3 skipped（20.3m），重试仍失败，唯一失败是与Desktop相同的默认月纱召唤选择器。CJK安装及Noto Sans/Serif CJK SC实际匹配成功，未阅本次[玩法截图](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390484/artifacts/15802665461)与[Pixel归档](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390486/artifacts/15796950443)。日志另有3次React hydration mismatch（02:07:04、02:12:17、02:12:28 UTC），均在ApartmentPage月纱直链：GothicModal section opacity/transform及RoomSceneBackdrop still类/属性在SSR与客户端reduced设置不一致。复用第三批a3780b8的召唤选择器及截图归档修复，在现有gothic-motion.ts集中原图鉴已采用的useSyncExternalStore系统媒体订阅，统一SSR false快照、客户端真实matchMedia及change，图鉴、GothicModal、RoomSceneBackdrop复用；原游戏内设置/页面可见性/弹窗焦点、退出及故事逻辑保留，不使用suppressHydrationWarning，不隐藏错误。新增1440/390两条月纱直链初始reduce、切换no-preference/reduce、真实房间光效still/playing、可见/焦点/关闭、hydration日志检查。预计278 browser/324 Vitest，未本地运行，不声称新候选通过；不穷尽其他Motion调用或全部水合问题。累计阅图仍74张；下一步独立四项CI及实际双端截图复验。仅既有文件，无新增依赖/目录/分支，不改变经济/存档/路由/原画状态。U14未关闭，U15/U16待办，main不变、不发布、不重评。

U14 第五批编译阻塞修复（2026-12-04）：[69e69fb](https://github.com/kunlong-luo/monster-apartment/commit/69e69fb07b30b8077c8f7895c7508fbc55117b6c) [Quality checks](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254160450/job/144777111269) 与 [static-export](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254160450/job/144777111646) 均因 e2e/gothic-apartment.spec.ts:414 TS1127 非法字符失败；[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254160560/job/144777111514) 与 [Desktop普通job](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254160472/job/144777111572) 同一处 Invalid regular expression flag，未完成测试收集或后续专项，不得计为278项已执行、也不能判断第四批水合修复成败。Pixi独立job通过，设计/资源/路径审计成功，Lint/Vitest/静态导出后续被跳过；Desktop此前导航3、欢迎8及大厅/公寓各1项定向通过，研究/Pixel仍在途（查询时）。原因是上一轮新增URL断言重复转义；本次从同文件既有正确URL断言逐字复用，保留关闭后回公寓根路径且无visit参数的要求，不删断言、不改时限/重试/门禁。用JS RegExp实际验证5组URL（本地有/无斜线、Pages子路径、拒绝visit参数及错误路由）均符合预期；非本地TypeScript/Playwright全量执行。仅1测试行+既有2份文档修订，运行代码不变，无新增文件/依赖/分支；新SHA须独立CI，预计278 browser/324 Vitest。旧SHA已明确阻塞，选择接入最小修复而不等无关在途检查，旧run若取消不算通过；累计人工阅图仍74张，无新增。U14未关闭，继续核查实际召唤、月纱双端水合/图鉴、四房及剩余首屏/滚动/tooltip/研究隔离，不合并main、不发布、不重评。

U14 第六轮复验与截图归档修复准备（2026-12-04）：正式候选 [b788ce8](https://github.com/kunlong-luo/monster-apartment/commit/b788ce814238570fdfffdd24d09b516d62a32a6c) [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552161/job/144778430213) 63/63、324/324 Vitest，TypeScript/Lint/设计/静态导出/Pixi通过、退役执行路径违规0、review-unreachable 0；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552168/job/144778429924) 1 passed；[Desktop普通](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/job/144778547869) success，15组定向通过（3+8+1+1+1+1+1+1+30+4+4+6+4+35+1），月纱直链、手机四门、召唤HUD、观赏、A05专项均成功；原日志检索hydration-mismatch/hydrated but some attributes/Hydration failed等0匹配，AVIF image not supported仍693条，不等同693个独立缺陷；[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/job/144778548281) 8 passed。完整Gameplay仍in_progress，新增双端月纱初始及动态水合测试须待全量结果，不宣称全仓水合已消除。实际下载并逐项阅图：cb7eb4c [玩法25张](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390484/artifacts/15802665461)，CJK可读、第四门层级改善、三个手机工匠房间不再叠入图鉴，桌面青枝缺立绘、mobile-390-hud仍读档、月纱手机人物位置较低，不能用旧截图证明新候选；b788ce8 [Desktop ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/artifacts/15802879800) 共116张PNG，实际阅其中18张（图鉴3、四门1、委托仓库4、桌面剧情房间4、街区2、手机观赏4），四桌面房间均有正确人物、月纱实际剧情、手机四门完整、四观赏图可见；仓库/桌面街区部分截图仍滚动位置，图鉴操作密度、其余tooltip和首屏/滚动须复验；部分Next徽标仍入镜。累计实际查看缩略预览117张（含重复构图和研究模式）；新ZIP没有summon-mobile.png，源码证明后续Playwright运行清空test-results，旧upload路径不足以保留；准备在召唤专项成功后立即test -s并cp至既有visual-evidence/general，删除失效的test-results归档路径，保持原测试和CI门禁，不绕过错误。另实际下载最新[Pixel ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552168/artifacts/15803611888)并解析report.json：4配置×7路由=28样本，20张PNG尚未逐张阅图；1648 DPR2大厅背景1.97×、公寓/仓库/委托2.08×、工坊过渡图1.92×、街区/图鉴1.72×，390 DPR2公寓1.70×；倍率是像素风险而非必然视觉模糊或批准原画。保留AVIF、DPR2和原画欠账。仅既有1工作流与2文档修改，无运行代码/依赖/分支变化；准备直接子提交，不快进以保留当前full回归；未本地运行或新SHA CI。U14未关闭，不进入U15/U16、不合并main、不发布、不重评。

U14 第七轮视觉证据与AVIF定向复验准备（2026-12-04）：b788ce8 Quality/Desktop/Pixel success，Gameplay run 47254552137 仍在途；不取消完整回归。Desktop [原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/job/144778547869) 693条AVIF警告实际仅3源，各231次：engine/art/{garden,kiln,well}-art-review.avif，经workshop-controls.tsx静态导入；Turbopack明示不支持优化/编码但原样输出，静态导出亦有3警告，[静态导出](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552161/job/144778429888) 15个SSR图片URL/七路由有效。路径存在不等于浏览器解码成功；现有研究WebP测试有512×512解码，普通设备缩略图只有legacy属性断言，因此本轮扩展既有双端workshop shift测试，在原实际轮班/布局断言后打开真实设备栏目，检查三个普通legacy缩略图可见、滚动到位、实际img.decode及非零原生尺寸，留真实双端截图；不假设AVIF已损坏、不转换/复制资源、不过早更换引用。另日志仍有Next fill parent position static警告（街区背景、月纱/明信片等），尚未证实具体影响，不以隐藏开发徽标消除错误。扩展既有街区双端行动可达检查与移动图像解码，增加手机市场滚动后截图；委托/仓库双端在原操作滚动之前增加首屏截图及面板初始scrollTop断言，原44px行动及溢出检查不变。仅截图style隐藏开发portal，不改变运行UI；不增加独立测试文件/测试数量、重试或门禁。基于2743662直接子提交（含手机召唤归档提前复制），仅2现有E2E与2现有文档，未本地执行或新SHA CI，待原full终态再接入。累计阅图仍117张，本轮只读日志和源码，未新增阅图。U14仍未通过，保留DPR2/原画/AVIF/fill/tooltip及其余视觉验收，不合并main、不发布、不重评、不新增分支。

U14 第八轮补充视觉人审（2026-12-04）：正式候选仍b788ce8，Quality/Desktop/Pixel success，完整Gameplay [run 47254552137](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552137) 查询仍in_progress、无artifact；保留原run，不重复启动或取消。实际打开同SHA [Pixel ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552168/artifacts/15803611888) 中20张PNG（1440×900 DPR1、1648×928 DPR2、390×844 DPR2、390×550 DPR2各五场景：首页、公寓、委托、仓库、工坊），并补查 [Desktop ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/artifacts/15802879800) 此前未阅15张（general四尺寸大厅tooltip、四张召唤/单抽/十连、欢迎双端、桌面工坊展开/场景/实时三张、手机自动履约/减动两张），累计人工查看152张（含跨SHA重复构图，缩略预览，非152个独立场景；默认召唤另以1440×900原图复查不重复计数）。PC仓库/委托首屏标题和主要事实可见，手机内部滚动必要；390×550工坊中央网格被剧情/派工/操作区显著压缩，短屏大厅首层卡片密集、公寓剧情遮挡人物展示面积，保留交互不盲删，列入短屏空间优化欠账。四尺寸大厅同一“查看本日委托”tooltip可见且无明显裁切，不代表所有提示/输入方式通过。欢迎双端按钮可见；PC工坊展开/实时截图设备卡实际可见，尚非原生解码或手机设备栏目证明。召唤默认月纱1440原图可见双人物重影（背景另一个白发角色透过前景月纱）；源码 gothic-summon-screen.tsx 使用带人物的 lobby-hero-v3/v2 全屏背景，SummonHeroineSpotlight 独立人物，summon-screen.css 前景容器opacity .83、默认img opacity-95，构图叠加是明确需修复的视觉风险，不等同资源请求失败。保留现有美术身份和构图规则，优先核查无人物背景与资源审批，避免直接替换未审图或误宣称CG完成；后续需PC/手机默认与切池实际截图。当前仅记录证据，不扩展生产修改，既有d0e958d两批测试/工作流修复仍待正式接入，已回读world-ui.tsx确认.mw-main--red-gold为真实滚动容器，workshop-controls.tsx设备栏目与legacy标识存在，未实际执行新增测试。两份现有文档补充本轮，待原full终态后统一快进，不新增文件/依赖/分支；U14未关闭，AVIF实际解码、召唤归档/重影、短屏、fill定位警告及剩余门禁保留，不合并main、不发布、不重评。

U14 第九轮召唤重影修复准备（2026-12-04）：b788ce8 [Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552137) 查询仍in_progress，保留在途。核对PRODUCT/DESIGN、现有美术目录及source-manifest：workshop-gothic-hall.webp 1920×1080、world-scene-transitional、作者页面许可自述及原SHA保留，已用于Pixi及图鉴。实际回看同SHA A05 1440截图，露出的背景为建筑环境；连接器不能解码独立WebP字节，未完整裸图人审，不将过渡图宣称正式召唤原画。召唤将旧带人物lobby-hero-v3/v2全屏层换为现有同风格hall静态导入，不再以另一人物原画回退（底色仍在）；前景主容器opacity统一1，删除默认img opacity-95、手机及worker额外opacity，保留独立人物、worker边缘mask、原HUD/卡池及动画、概率/扣费/存档。扩展既有PC/手机召唤测试验证1920×1080实际背景解码、单一独立角色img及opacity，PC与390切换三工匠真实截图和原概率检查，Desktop在专项后立即保存四张手机图，Gameplay归档summon-*.png。source-manifest与美术目录同步实际过渡用途，不改变roomArtApproval/原始哈希/媒体文件/原画等级。未本地执行或新SHA CI，真实新构图尚须阅图，若hall复用不能满足场景身份则R14.6制作独立原画；不因本次修复宣称正式CG或DPR2达标。累计人工查看152张（重复检查旧A05不计）；仍保留短屏工坊、普通设备AVIF、fill定位、其余首屏/tooltip等风险。基于12b06f9准备直接子提交，待原full终态再非强制接入；U14未关闭，不合并main、不发布、不重评、不新增分支/依赖/资源。

U14 第十轮完整回归终态与真实点击稳定性修复（2026-12-04）：b788ce8 [Gameplay原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552137/job/144778429646) 278项/271 passed/4 flaky/3 skipped（34.4m），无最终failed但failOnFlakyTests使整体failure。Quality/Desktop/Pixel success。全量日志检索hydration-mismatch/hydrated but some attributes/Hydration failed等0匹配，新增月纱双端及图鉴水合专项不在失败/跳过列表；不宣称所有浏览器永无水合问题。四flaky均为390px moonwork-next-workshop.spec.ts：start、enable-delivery、pause三项首次在u10NativeButton 15s稳定命中predicate前失败，same-day shift/reset首次locator.click等待v2-shift超时；重试通过。实际下载[Gameplay ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552137/artifacts/15804578678)，读取4份error-context.md（无test-failed.png；enable-delivery快照控件存在，不能从快照证明实际遮挡对象）；未新增图片人审，累计152。没有证据说明重复结算/存档不等式，亦未确认失败唯一根因，不能直接归因于CI负载。最小候选修复：复用既有u10NativeButton处理same-day/后续真实轮班，native helper每次检测前台、必要时恢复前台/实际滚动，保留连续两次真实中心命中、enabled/visibility/viewport/inert，允许最多0.25 CSS px几何抖动；失败输出实际hit目标/可见性/尺寸/位置，不强制点击、不合成事件、不增加15s阈值/重试、不删完整save/真实锁排队/唯一结算/确认重置断言。此为诊断与同步修复候选，非已确认根因或通过。基于2d9988c的连续准备链；原full已结束，可核对expected_sha非强制统一接入，独立四项CI，确保零flaky/failed并复验召唤/AVIF/双端视觉。未本地执行，不新增依赖/分支/文件，不合并main、不发布、不重评，U14未关闭。









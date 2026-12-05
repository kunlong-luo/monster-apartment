# 2026-11-22 缺口与风险台账（R12 / 迭代治理）

> 取证时点：`main` = [`770ed3c25cb3`](https://github.com/kunlong-luo/monster-apartment/commit/770ed3c25cb3a32f60273f458aa3a0ee27418f9f)。本表根据仓库文件、`branches/main` 和所列 Issue 的当时状态整理；**不把历史报告或自动测试写成今天已完成的人工验收**。每轮修复后应重核并更新，不要仅因完成文档治理就勾选产品任务。

## R14 · 原子任务执行队列（现行唯一优先级）

状态：待办 / 候选（已提交但未验）/ 通过（有同 SHA 证据）/ 阻塞。一个任务或一个不可分割的缺陷簇完成后更新此表；先验收前置再继续，未通过不扩展。无需另建任务文档；涉及后续产品设计的具体数值在实施前验证，不提前伪造。

**2026-12-05 当前权威状态（覆盖下方历史候选记录）：** U01–U16 原定范围通过。PR #65 按固定正式候选 `5146909bc1eebcb4c3b3ba7db5ddb30412d40527` 解除 Draft，以 merge commit 合并为 [6369958](https://github.com/kunlong-luo/monster-apartment/commit/6369958f9b5f17315520a1a80773f81f73cc7a80)（2026-12-05 04:09:25 UTC）。合并 SHA 主线 Quality/Pages 成功，线上七路由可访问且有真实页面内容；实际分支已仅剩 main，下一唯一任务 **I01 人物身份/角色卡/工匠/私室映射清点**，运行源码清点已完成，专项候选待验。不再重开 U14/U15、不扩范围、不重评商业发行。U16 文档收口 SHA 的 Quality/Pages 已成功；I01 当前候选另核。

**U16 发布证据：** 固定正式候选 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47474338154)、[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47474338158)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47474338162)、[Gameplay full 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47474338180/job/145530107795) 均成功，278项/275 passed/3 skipped/0 failed/0 flaky，27.1m。主线 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47477115531)、[Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/47477192274)（build 与 deploy 两 job success）、[工坊性能](https://github.com/kunlong-luo/monster-apartment/actions/runs/47477115553)、[WebGL](https://github.com/kunlong-luo/monster-apartment/actions/runs/47477115535) 均 success；额外 [Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47477115542) 已 success；[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47477115580) I01 核查时仍 in_progress，不冒称通过。对 [正式线上](https://kunlong-luo.github.io/monster-apartment/) 及 apartment/workshop/town/orders/characters/warehouse 六条子路由实时 HTTP 请求均 200，读取到欢迎页 V3.109.0、新版公寓引导、工坊设备、统一交易/委托/仓库账簿及五张图鉴卡内容；不是人工逐项交互试玩、截图人审或逐资源解码，也不以版本号证明唯一 SHA，发布 SHA 由 Pages 工作流绑定。合并后逐一比较 11 个非 main 分支，均 ahead_by=0；现已分页复核仅 main（用户自行删除），详见 [PR 最终记录](https://github.com/kunlong-luo/monster-apartment/pull/65#issuecomment-7431639473)。

**I01 清点进度（2026-12-05，基线 [e5c1f2b](https://github.com/kunlong-luo/monster-apartment/commit/e5c1f2b858f036779e67d68fdc3dcffc8e1e384a)）：** 上轮定向核对四人物/五卡/三工匠/四私室正确，月纱两卡同一 yuesha，召唤/收藏权重合计100；本轮完整树13批实际读取175/175运行 TS/TSX/JSON/CSS（app11/src134/engine30，0读取失败），回读实际映射与相关资源/构建审计、角色SOP，未发现核心身份冲突。详见[现行架构 I01](../CURRENT_ARCHITECTURE.md)。[Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47478346545/job/145543050180) 63文件/324项全部通过，其中8份身份相关测试54项；Quality三个job及 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/47478428045) success。保留风险：① 多处人物/工匠/欢迎/大厅/召唤/肖像定义及历史 Moonveil 标识（I02；禁止误删现行资源）；② SummonRecord.characterId 与 ownedIds 实存卡ID，历史校验粒度和多份数据兼容（I05–I06）；③ 剧情访问与卡牌拥有（I03）；④ 月纱双卡共用人、五卡 portrait 非正式CG、三工匠全身画稿 pending。仅增两项既有测试中的跨目录身份一致性与双月纱实际召唤结算断言，预计326项，未本地运行或取得新SHA CI；字面审计不证明任意动态引用/所有历史文档。U16 Gameplay 最后查仍运行，无已知阻塞失败。此次仅两份现有测试与两份文档，不修改生产代码、不增文件/目录/依赖/分支，不重评。**I01 清点完成、专项候选待验，不关闭、不启动 I02。** 下一步只回读新SHA Quality/Pages、两项新增测试及 U16 Gameplay 终态；通过即关闭，唯一下一任务 I02。

以下 U14/U15 代码基线证据保留原时点；非阻塞风险仍有效。

证据：[Quality 63文件/324 Vitest](https://github.com/kunlong-luo/monster-apartment/actions/runs/47463036203/job/145492950890)；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47463036138) 双作业成功；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47463036201)；[Gameplay full 275 passed/3 skipped/0 failed/0 flaky，23.4m](https://github.com/kunlong-luo/monster-apartment/actions/runs/47463036181/job/145492950969)。本轮真实下载 [Pixel ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47463036201/artifacts/15907677883) 和 [Gameplay ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47463036181/artifacts/15909596031)，人工查看20张四视口五场景、8张双端召唤与8张双端房间缩览，共36张（累计222张含重复构图）；1440/1648大厅居中保持、390×844/550面部可见，召唤无此前明显双人物重影；仓库/委托主内容可见。研究隔离、真实热区操作和共享经营由同 SHA CI 证据支撑；未逐像素检查全部归档、未本地运行、未正式线上试玩。短屏工坊场景空间不足、房间过渡示意图、召唤肖像矩形边缘/亮色地面、DPR2/原画、AVIF构建警告和独立预览为既有非本轮扩展项，保留风险，不代表正式原画批准。当时只关闭 U14/U15 原定范围；U16 已按上述证据完成，仍不宣称整款游戏可商发。旧17轮细节仍可在[冻结前历史](https://github.com/kunlong-luo/monster-apartment/blob/33287e6f055aec3475bdd18f7515f6a358a20d4b/docs/engineering/GAP-REGISTER-2026-11-22.md)追溯。

### U · 单一经营架构（P0，已收口）

| ID | 最小任务 | 前置 | 可检查的完成条件 | 状态 |
| --- | --- | --- | --- | --- |
| U01 | 欢迎页旧存档引用 | — | 删除已退役导入，只有旧住房记录不算现行进度，字节不变；现行收藏/剧情/抽卡继续可识别 | 通过（dbf7d52 前序回归；c318085 Quality） |
| U02 | 公寓未用导入 | — | TypeScript 不再报 TS6133 | 通过（c318085 Quality） |
| U03 | 公寓用途文案 | U01 | 导航不再提示安排住房经营 | 通过（c318085 源码/Quality） |
| U04 | 残留引用 | U01–03 | TS/静态导出、组件和字面路径审计通过；历史文档/只读原始键允许 | 通过（bf806e0 同 SHA 四项 CI、577 文本专项） |
| U05 | 旧住房样式 | U04 | 核查 ga-room-drawer、ga-warning 等实际引用后删死规则；保留活跃绘景/研究样式 | 通过（e088d41 同 SHA 四项 CI、577 文本/0 CSS 违规、双端专项） |
| U06 | 共享星币 | U04 | 大厅/公寓/工坊/街区/仓库真实交易前后一致 | 通过（231f000 同 SHA 四项 CI、双端真实交易与损坏档专项） |
| U07 | 共享日期 | U04 | 无 V1 独立时钟；手动和自动履约真实推进 | 专项通过（0d391d9 同 SHA 四项 CI、双端日期回归及运行源码专项） |
| U08 | 共享库存 | U04 | 晶核生产、采购、消耗跨页一致 | 专项通过（241131b 同 SHA 四项 CI、双端库存守恒及 175 份运行源码字面专项） |
| U09 | 共享委托 | U06–08 | 实际交付后各页进度一致 | 专项通过（50a0c4d 同 SHA 四项 CI；双端真实结算、剧情/召唤奖励去重、损坏档保护） |
| U10 | 多标签事务 | U06–09 | 并发不丢更新、不重复结算 | 专项通过（6c2182a、a65765f、167bb7d各四项CI；324 Vitest、259 browser passed/3 skipped/0 flaky/0 failed）；全部历史分支祖先已收敛，U16 后实际仅 main |
| U11 | 旧记录保护 | U04 | 正常/损坏原始字节不改、可下载、新玩家不创建旧键 | 专项通过（93c2166 四项CI，324 Vitest、265 browser/262 passed/3 skipped/0 flaky/0 failed） |
| U12 | 现行恢复 | U04 | 损坏工坊不自动覆盖、备份恢复与锁仍有效 | 专项通过（c26ef8c 同SHA四项CI，324 Vitest、275 browser/272 passed/3 skipped/0 flaky/0 failed；双端显式恢复/重置缺锁与写失败专项） |
| U13 | 四间人物房间 | U04 | 四人真实入口、剧情、历史返回及直链有效 | 通过（dbf7d52 专项复验、bf806e0 回归及 U04 前置） |
| U14 | 桌面与手机 | U05–13 | 1440×900、390×844 实际截图、无溢出/遮挡、研究工具隔离 | 通过（33287e6 四项 CI + 最新36张缩览实机复验；既有非阻塞欠账保留） |
| U15 | 完整回归 | U14 | 同 SHA Quality、Desktop、Pixel、Gameplay full 全通过，0 flaky | 通过（33287e6 同 SHA 四项 CI，324/324 Vitest；275/278 browser，3 skipped、0 failed、0 flaky） |
| U16 | 合并发布 | U15 | PR 合并，main 同 SHA Quality/Pages 与线上核验 | 通过（5146909 四项 CI；6369958 合并/Quality/Pages、线上七路由 HTTP 200 + 内容核验；仅 main） |

### I · 人物与成长统一（当前下一阶段；仅 I01 可启动）

| ID | 任务 | 前置 | 验收 |
| --- | --- | --- | --- |
| I01 | 清点人物身份和角色卡、工匠、私室映射（当前唯一任务，运行源码清点完成；专项候选待验） | U16 | 四人唯一 ID、卡牌变体与人物身份分离 |
| I02 | 收敛重复角色定义 | I01 | 公寓/大厅/图鉴/派工同源名称、身份与肖像 |
| I03 | 明确剧情访问与契约拥有规则 | I02 | 不混淆故事人物与随机获得的卡片 |
| I04 | 明确星币、晶核、召唤券、碎片来源及用途 | I03 | 每种资源唯一权威账本、无无主币 |
| I05 | 设计共同事务与旧专项存档迁移 | I04 | 并发、失败回滚、重试、幂等、原档保留方案 |
| I06 | 实现迁移验证与事务边界 | I05 | 旧档、损坏、重复执行、跨标签测试通过 |
| I07 | 连接真实经营奖励与人物成长 | I06 | 一次合法交付触发一次真实奖励 |
| I08 | 连接召唤结算与收藏 | I06 | 保留概率、保底、十连、扣费和重复卡奖励 |
| I09 | 连接装备打造与人物属性 | I07–08 | 真实材料扣除、装备归属和属性计算 |
| I10 | 验证属性与生产或剧情的明确收益 | I09 | 显示值与实际效果一致、没有虚假属性 |
| I11 | 合并人物/经济切片回归 | I10 | 同 SHA 回归、旧档及发布通过 |

### C · 首局完整体验（I11 后）

| ID | 任务 | 前置 | 验收 |
| --- | --- | --- | --- |
| C01 | 定义首局唯一目标 | I11 | 大厅清晰引导且不堆重复按钮 |
| C02 | 新手自动产线 | C01 | 新玩家能安全开启生产 |
| C03 | 自动履约引导 | C02 | 独立选择、不悄悄扣费 |
| C04 | 第一单真实交付与反馈 | C03 | 收益真实且刷新不重复 |
| C05 | 月纱特别委托 | C04 | 按真实期限、库存和结算反馈 |
| C06 | 返回人物房间互动 | C04 | 奖励和人物反应有关联 |
| C07 | 第一次收藏或装备成长 | C06 | 存档持久、下一目标明确 |
| C08 | 首局从空档及旧档完整验证 | C01–07 | 路径可达、能继续玩、无软锁 |

### A · 精品美术与 UI（C08 后）

| ID | 任务 | 前置 | 验收 |
| --- | --- | --- | --- |
| A01 | 月纱身份基准 | C08 | 人工确认脸型、发型与角色设定 |
| A02 | 月纱全身 CG | A01 | 原生尺寸、身份与比例人工签审 |
| A03 | 月纱表情与站姿 | A01 | 独立动作、身份连续 |
| A04 | 月纱房间独立绘景 | A01 | 独立 PC/移动原画和合法热点 |
| A05 | 资源接入与像素验证 | A02–04 | 源图、授权、哈希、实际解码与截图 |
| A06 | 大厅布局复原 | A05 | 对照认可设计，PC 画面、留白和点击 |
| A07 | 私人房间交互与动画 | A05 | 剧情与观景不互相破坏 |
| A08 | 召唤仪式与结果卡 | A05 | 单/十连完整展示、回看与减少动效 |
| A09 | 其余人物逐位身份/CG/动作/房间 | A01–08 | 一人验收后再扩展 |
| A10 | 其他场景逐页原画与 UI 验收 | A06–09 | 每页独立截图、交互真实可达 |

### V · 玩家与发行（A10 后）

| ID | 任务 | 前置 | 验收 |
| --- | --- | --- | --- |
| V01 | 首局观察协议执行 | A10 | 十名独立玩家实际观察 |
| V02 | 按反馈优先修复阻塞 | V01 | 复测证据与未解决项 |
| V03 | 产品六维评分 | V02 | 有实际证据的维度评分；未评不计总分 |
| V04 | 发布门槛与回退核验 | V03 | CI、存档、分支保护、原画审批 |
| V05 | 正式发行决策 | V04 | 85/100 只是拟议内部目标，不替代真实验收 |

### 本轮 U01–03 取证

候选 `826dd0f` 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931032664) 失败；[checks 日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931032664/job/140283445970) 明确 TS6133（公寓未用 Link）及 TS2305（欢迎页仍导入已删除 cozyStorage）。Pixi 作业成功，静态导出因同一缺失导出失败；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931032781)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931032667)、[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931032641) 因 WebServer 无法编译而超时，未真正验收玩法/视觉。修复旧导入、未用导入及导航文案，不恢复旧引擎。新增欢迎页旧档保护及剧情继续的 E2E。新提交待 CI，暂不判通过；下一唯一项 U04：核对新 SHA 的 Quality 和残余引用，不绕过测试。历史73分不变，新产品未评，正式发行暂缓。

## R14.1-U · 单一经营体系切换（候选，最高优先）
















U14 第十七轮完整回归终态与执行隔离（2026-12-05）：正式3e954bb Quality/Pixel success，Desktop手机热区失败，完整 [Gameplay原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47295830278/job/144915048880) 278项/268 passed/3 failed/4 flaky/3 skipped（37.2m），hydration相关词0匹配；原1440 moved machine assignment不在失败/跳过清单。3最终失败为手机人物热区（已有1bce0d3修复）、390旧日期/采购跨重置（首次v2-reset locator.click已实际click后等待scheduled navigation 15s，重试等待visible/enabled/stable超时）、R09帧采样（两次60s内0，需32）；4 flaky为390 disable-delivery/pause/same-day shift、1440旧salvage与upgrade，均首次native按钮稳定命中等待失败后重试通过。无证据证明事务不变量失败或唯一CI根因；此前toMatchObject只显示stable差异，trace仅生成但未上传。候选：复用u10NativeButton并显式等待真实confirm/accept处理两处跨标签重置，仍真实单击、原锁队列/完整存档断言；native按钮/地块失败附最后实际hit JSON并console输出；R09明确正常动效、前台恢复及记录实际visibility/ticker/mode/cap/samples，保留32样本、60s、有限数值和停止后冻结断言。完整Gameplay里程碑从2 worker调整为1（跨独立测试隔离资源/前台；每个测试内真实多个页面、锁持有与排队/并发未变），不改变其他工作流、重试、failOnFlakyTests、测试数、跳过条件；这是隔离实验并非已证实根因，不保证耗时缩短。既有Playwright失败截图开启、Gameplay补归档retry trace/JSON与手机保护图，便于复盘。基于1bce0d3连续提交，原full均已终态后可非强制接入；未本地执行或新SHA CI。累计阅图186不变；保留手机热区/完整回归、短屏、AVIF、DPR2/正式原画与独立预览，U14未关闭，不合并main、不发布、不重评、不增分支/依赖。

U14 第十六轮手机布局实机与人物热区定位冲突（2026-12-04）：正式3e954bb [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47295830336) success，checks原始日志63/63、324/324 Vitest、review-unreachable 0，静态导出/Pixi成功；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47295830099) success。实际下载[Pixel ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47295830099/artifacts/15822009952) 20张PNG并打开4张大厅缩览（1440×900、1648×928、390×844、390×550；后两者DPR2）：桌面居中保持，正常与短屏手机任务/人物交互下置、面部可见，短屏底部卡仍盖腿部、资源胶囊距脸较近，保留高清/构图欠账；截图含Next开发徽标，不是正式生产图。累计CI阅图186张（含重复构图；本归档另16未阅）。[Desktop普通日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47295830201/job/144915049609) 失败于r12-lobby-mobile-art-clearance:65 center faceHit=false，此前该次几何/解码/七地地图断言已执行，后续四入口trial/短屏循环及召唤、四场景、A05等未完成，研究job通过。实际下载[Desktop失败归档](https://github.com/kunlong-luo/monster-apartment/actions/runs/47295830201/artifacts/15820434899) 11PNG+1 error-context，读取失败上下文（没有失败PNG），未重复阅图。源码查得gothic-lobby.tsx人物热区absolute工具类同时有data-tooltip；app/globals.css非layer [data-tooltip]{position:relative}在CSS cascade优先于Tailwind utilities，gothic-polish.css已提供独立hover/focus交谈提示，因此去除热区冗余data-tooltip（保留aria-label/onClick、原百分比inset、专用提示），不改全局tooltip、不增加覆盖层，不放宽布局断言。扩展原专项先验position:absolute，保留中心真实elementFromPoint、诊断实际hit/rect/position，再按原坐标一次鼠标点击并断言打开真实月纱对话和关闭后恢复，保留四入口trial及七地点/召唤/PC断言。失败快照本身未含计算样式，源码cascade冲突是明确修复依据，最终命中仍须新CI验证。完整Gameplay [47295830278](https://github.com/kunlong-luo/monster-apartment/actions/runs/47295830278) 查询仍in_progress，保留原run，不取消；此准备提交未执行本地或独立CI，待原full终态再接入。U14未关闭，保留多标签地块复验、短屏、AVIF构建警告、原画及独立预览欠账，不合并main、不发布、不重评、不增分支。

U14 第十五轮完整回归终态及地块真实命中同步（2026-12-04）：d066f79 Quality/Pixel/Desktop success；[Gameplay原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119848/job/144823730007) 278项/274 passed/1 flaky/3 skipped/0最终failed（23.0m），failOnFlakyTests使failure；hydration相关关键词0匹配。上轮390采购36px与设备隐藏按钮两项确定性失败已消失，唯一flaky仍为1440 queued assignment cannot silently target a moved machine，但首次失败位置变为u10DevicePlot index6 15s native稳定命中等待，重试通过。实际下载[Gameplay ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119848/artifacts/15810423326)，读取1份error-context（无失败PNG）：移动模式已激活、操作提示目标07号地块、初始摘要6:水汽泵/8:孢子温室，不能确定失败是亚像素抖动、可见性还是遮挡，未见事务断言失败；不归因CI负载。核对engine/src/workshop-lab-stage.ts实际W/H、CELL/GAP与resize：桌面fit、手机native pan。u10DevicePlot对齐已用的按钮命中合同：前台必要恢复、连续真实canvas中心命中、grid/ticker/viewport检查，最多0.25 CSS px几何抖动；仅手机按实际可滚范围设置位置、避免重复微滚；失败输出真实hit、geometry、visibility、mode/ticker与scroll。原15s阈值、真实Pixi鼠标单击、lock持有/排队、移动/派工全档案断言和重试门禁均不变，不force、不合成、不重复交易；未证实唯一根因，须新SHA独立复验。另实际阅同归档青枝/炽角/泉泡三张PC切池图（累计182张，含重复构图）：角色与卡池正确、未见明显双人物重影，原画矩形边界、明亮黄橙地面仍有视觉割裂，保留R14.6原画任务，不宣称正式CG。此前18cad45手机大厅下置方案及两文档准备提交仍需新浏览器截图。原full已终态，基于18cad45准备直接子提交，核对expected_sha后可统一非强制快进4提交，独立CI；未本地执行，不新增分支/依赖/运行域逻辑。U14未关闭，保留移动遮挡复验、短屏、DPR2、AVIF构建警告及独立预览欠账，不合并main、不发布、不重评。

U14 第十四轮移动大厅人物保护修复准备（2026-12-04）：d066f79 Quality/Pixel/Desktop三项success，完整Gameplay [47268119848](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119848) 查询仍in_progress；保留原在途任务。依据第十二轮实际390×844活动卡遮脸、390×550上部密集，核对gothic-lobby.css 151px/短屏111px旧top及旧main-quest bottom:77px相对定位，旧E2E要求活动卡底≤328导致固定上置。只在既有≤600px最终样式块使用共享--mobile-lobby-bottom max(28px,env safe-area+12px)，原任务/召唤左下、人物交谈/房间右下、取消旧相对bottom，任务栏可用高度42dvh减安全底边；不新增组件/入口/依赖/素材，不改PC居中、真实概率/经济/存档或导航。扩展既有r12-lobby-mobile-art-clearance测试：390×844/550真实竖幅v4图片解码、HUD起点≥58%、底边≥24、底部对齐、两卡完整/无溢出、中心42%命中实际人物热区、四入口trial及原七地图/召唤导航/PC卡高；替换旧固定328px断言而非删除画面保护，截图保留既有路径及短屏新增归档。保护带是现行原画人工构图规则，不是自动识别人脸；极短屏内部滚动与长文本仍须实际复验。DESIGN与架构/风险文档同步，基于862b954连续准备提交，未本地执行、未取得新SHA CI/实机图，不宣称遮脸修复已通过。累计阅图179不变；原full终态后统一非强制接入准备链，保留1440选工匠flaky、短屏工坊、AVIF构建警告、DPR2/原画与独立预览欠账。U14未关闭，不合并main、不发布、不重评、不新增分支。

U14 第十三轮桌面完整视觉复验（2026-12-04）：正式d066f79 [Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119853) 双job success，[普通日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119853/job/144823730078) 15组定向共101 passed（3+8+6×1+30+4+4+6+4+35+1），四场景30/30、工坊35/35、A05与截图留存通过，普通设备双端真实legacy三图decode/非零尺寸检查通过；日志hydration相关关键词0匹配、AVIF静态导入警告693条仍在（此前三源），不能用浏览器解码通过宣称构建警告已消除。研究job success，不晋级原画。实际下载同SHA [Desktop ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119853/artifacts/15809219474) 130张PNG；打开23张缩略预览（4手机召唤默认/三工匠、3桌面居中、4双端委托/仓库首屏、2街区市场滚动、2普通工坊设备、8桌面召唤/揭晓/单十连/候选卡等），累计CI人审179张（含重复构图；本归档另107未阅）。三桌面居中真实图与几何/九入口trial通过；双端仓库委托首屏正确，手机市场滚动图可见交易按钮（同测试验证三按钮44px/可达），设备图双端三缩略图可见；四位手机召唤已真实保存且各自身份正确，默认PC与泉泡切池缩览不见此前明显双人物重影，现有建筑背景有较亮黄橙地面、人物肖像仍有矩形边界和原画风格割裂，需后续独立召唤原画/构图，不把过渡图当正式CG；桌面另外两工匠切池专门截图仍待Gameplay归档，部分图仍Next开发徽标。手机大厅遮脸、短屏空间、DPR2原画、AVIF构建警告保留；同SHA Quality/Pixel/Desktop success、[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119848) 查询仍in_progress无artifact，1440选工匠及零flaky/failed待终态。基于6c030dc只更新两份现有文档，暂不快进避免取消完整回归，PR同步现行结果；本轮无运行代码/测试改动、无本地执行、未部署独立预览，不合并main、不发布、不重评、不新增分支。U14未关闭。

U14 第十二轮大厅居中实机复验（2026-12-04）：正式候选d066f79 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119846) 全部success，checks原日志63/63文件、324/324 Vitest、review-unreachable 0；静态导出/Pixi通过；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119854) success。实际下载同SHA [Pixel ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119854/artifacts/15809739709) 20张PNG及report.json，实际打开其中四张大厅图（1440×900 DPR1原图、1648×928 DPR2缩览、390×844 DPR2缩览、390×550 DPR2缩览），累计CI阅图156张（含重复构图，非独立场景数）；其余16未阅。本轮桌面1440、1648真实画面左住客+主线、右活动+入口明显围绕视口中线，横向外边距均衡，品牌/资源/地图仍在顶部，中央人物保留；1440图可见左组约y249–640、右组239–668（人工读图估算，非DOM精确测量），中心约444.5/453.5对450；对应截图仍有Next开发徽标，不作正式生产图。390×844活动卡遮住部分月纱面部，390×550短屏脸部可见但活动卡遮身体、上部控件密集；旧r12-lobby-mobile-art-clearance只保护卡高/固定底边<=328与命中，未明确脸部保护区，记录独立移动端构图欠账，后续以真实独立竖幅原画与面部区域验收，不盲删主线/召唤功能。Desktop [run](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119853) 前置手机召唤、四场景desktop smoke（含三桌面居中、采购44px）、场景研究job均已success；Desktop整体及Gameplay [run](https://github.com/kunlong-luo/monster-apartment/actions/runs/47268119848) 仍in_progress，工坊普通AVIF和1440选工匠flaky终态待核实。此轮不改运行代码/测试，不中断长回归；仅两既有文档准备提交及PR现行证据同步，待原CI终态统一接入。独立试玩仍未部署，不能把旧Pages当候选。U14未关闭，不合并main、不发布、不重评、不新增分支。

U14 第十一轮用户反馈与确定性失败修复（2026-12-04）：用户上传线上大厅截图，指出左右功能集中顶部、下部留白不均；其页面为既有Pages，不是候选c970ab5。实际源码gothic-reference-layout.css --reference-top clamp(160px,18vh,186px)、--reference-event-top clamp(124px,14.1vh,148px)和旧R13.1-H E2E右栏bottom<80%将上置布局固化。按用户要求在现有桌面断点用共享组高预算计算左右各完整主体组围绕视口中线定位，保持等外边距、原卡高、中央月纱、顶栏品牌/资源/地图、手机模式，矮桌面紧凑变量收敛；不重复新增CSS入口。替换过时80%约束为中心偏差、边距、资料不遮挡、底部安全、全部9真实入口trial命中及三尺寸截图，原卡高/tooltip/溢出不降级。c970ab5 Quality/Pixel成功，Desktop [144795542717](https://github.com/kunlong-luo/monster-apartment/actions/runs/47259612883/job/144795542717) 普通四场景29 passed/1 failed（390采购36px<44px），前置手机召唤专项成功（未阅新归档）；研究job成功。Gameplay [144795542690](https://github.com/kunlong-luo/monster-apartment/actions/runs/47259613002/job/144795542690) 278项/272 passed/2 failed/1 flaky/3 skipped、23.4m：采购同36px确定性失败；新增390设备测试误点手机隐藏桌面布局按钮、90s超时；1440 queued assignment moved machine首次worker aria-pressed false、retry成功，根因待核实，不删断言。修复真实采购按钮min-height:44px于既有gothic-world.css；设备测试按viewport选择可见的真实console-tab-equipment或PC布局切换，原解码及操作不变。不将失败归因于环境、不放宽零flaky门禁；剩余1440选工匠不稳定待诊断，未本地执行。用户验收入口不足另记迭代手册：先同SHA自动化与独立预览可行性审查，隔离存档/权限，不自动发布未通过候选、不虚构网址；当前可看线上旧版/CI截图，不能当最新候选试玩。累计阅图152（用户截图独立反馈不计CI数量）；新增改动须同SHA独立CI及实际居中截图，U14未关闭，不合并main、不发布、不重评。

U14 第十轮完整回归终态与真实点击稳定性修复（2026-12-04）：b788ce8 [Gameplay原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552137/job/144778429646) 278项/271 passed/4 flaky/3 skipped（34.4m），无最终failed但failOnFlakyTests使整体failure。Quality/Desktop/Pixel success。全量日志检索hydration-mismatch/hydrated but some attributes/Hydration failed等0匹配，新增月纱双端及图鉴水合专项不在失败/跳过列表；不宣称所有浏览器永无水合问题。四flaky均为390px moonwork-next-workshop.spec.ts：start、enable-delivery、pause三项首次在u10NativeButton 15s稳定命中predicate前失败，same-day shift/reset首次locator.click等待v2-shift超时；重试通过。实际下载[Gameplay ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552137/artifacts/15804578678)，读取4份error-context.md（无test-failed.png；enable-delivery快照控件存在，不能从快照证明实际遮挡对象）；未新增图片人审，累计152。没有证据说明重复结算/存档不等式，亦未确认失败唯一根因，不能直接归因于CI负载。最小候选修复：复用既有u10NativeButton处理same-day/后续真实轮班，native helper每次检测前台、必要时恢复前台/实际滚动，保留连续两次真实中心命中、enabled/visibility/viewport/inert，允许最多0.25 CSS px几何抖动；失败输出实际hit目标/可见性/尺寸/位置，不强制点击、不合成事件、不增加15s阈值/重试、不删完整save/真实锁排队/唯一结算/确认重置断言。此为诊断与同步修复候选，非已确认根因或通过。基于2d9988c的连续准备链；原full已结束，可核对expected_sha非强制统一接入，独立四项CI，确保零flaky/failed并复验召唤/AVIF/双端视觉。未本地执行，不新增依赖/分支/文件，不合并main、不发布、不重评，U14未关闭。

U14 第九轮召唤重影修复准备（2026-12-04）：b788ce8 [Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552137) 查询仍in_progress，保留在途。核对PRODUCT/DESIGN、现有美术目录及source-manifest：workshop-gothic-hall.webp 1920×1080、world-scene-transitional、作者页面许可自述及原SHA保留，已用于Pixi及图鉴。实际回看同SHA A05 1440截图，露出的背景为建筑环境；连接器不能解码独立WebP字节，未完整裸图人审，不将过渡图宣称正式召唤原画。召唤将旧带人物lobby-hero-v3/v2全屏层换为现有同风格hall静态导入，不再以另一人物原画回退（底色仍在）；前景主容器opacity统一1，删除默认img opacity-95、手机及worker额外opacity，保留独立人物、worker边缘mask、原HUD/卡池及动画、概率/扣费/存档。扩展既有PC/手机召唤测试验证1920×1080实际背景解码、单一独立角色img及opacity，PC与390切换三工匠真实截图和原概率检查，Desktop在专项后立即保存四张手机图，Gameplay归档summon-*.png。source-manifest与美术目录同步实际过渡用途，不改变roomArtApproval/原始哈希/媒体文件/原画等级。未本地执行或新SHA CI，真实新构图尚须阅图，若hall复用不能满足场景身份则R14.6制作独立原画；不因本次修复宣称正式CG或DPR2达标。累计人工查看152张（重复检查旧A05不计）；仍保留短屏工坊、普通设备AVIF、fill定位、其余首屏/tooltip等风险。基于12b06f9准备直接子提交，待原full终态再非强制接入；U14未关闭，不合并main、不发布、不重评、不新增分支/依赖/资源。

U14 第八轮补充视觉人审（2026-12-04）：正式候选仍b788ce8，Quality/Desktop/Pixel success，完整Gameplay [run 47254552137](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552137) 查询仍in_progress、无artifact；保留原run，不重复启动或取消。实际打开同SHA [Pixel ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552168/artifacts/15803611888) 中20张PNG（1440×900 DPR1、1648×928 DPR2、390×844 DPR2、390×550 DPR2各五场景：首页、公寓、委托、仓库、工坊），并补查 [Desktop ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/artifacts/15802879800) 此前未阅15张（general四尺寸大厅tooltip、四张召唤/单抽/十连、欢迎双端、桌面工坊展开/场景/实时三张、手机自动履约/减动两张），累计人工查看152张（含跨SHA重复构图，缩略预览，非152个独立场景；默认召唤另以1440×900原图复查不重复计数）。PC仓库/委托首屏标题和主要事实可见，手机内部滚动必要；390×550工坊中央网格被剧情/派工/操作区显著压缩，短屏大厅首层卡片密集、公寓剧情遮挡人物展示面积，保留交互不盲删，列入短屏空间优化欠账。四尺寸大厅同一“查看本日委托”tooltip可见且无明显裁切，不代表所有提示/输入方式通过。欢迎双端按钮可见；PC工坊展开/实时截图设备卡实际可见，尚非原生解码或手机设备栏目证明。召唤默认月纱1440原图可见双人物重影（背景另一个白发角色透过前景月纱）；源码 gothic-summon-screen.tsx 使用带人物的 lobby-hero-v3/v2 全屏背景，SummonHeroineSpotlight 独立人物，summon-screen.css 前景容器opacity .83、默认img opacity-95，构图叠加是明确需修复的视觉风险，不等同资源请求失败。保留现有美术身份和构图规则，优先核查无人物背景与资源审批，避免直接替换未审图或误宣称CG完成；后续需PC/手机默认与切池实际截图。当前仅记录证据，不扩展生产修改，既有d0e958d两批测试/工作流修复仍待正式接入，已回读world-ui.tsx确认.mw-main--red-gold为真实滚动容器，workshop-controls.tsx设备栏目与legacy标识存在，未实际执行新增测试。两份现有文档补充本轮，待原full终态后统一快进，不新增文件/依赖/分支；U14未关闭，AVIF实际解码、召唤归档/重影、短屏、fill定位警告及剩余门禁保留，不合并main、不发布、不重评。

U14 第七轮视觉证据与AVIF定向复验准备（2026-12-04）：b788ce8 Quality/Desktop/Pixel success，Gameplay run 47254552137 仍在途；不取消完整回归。Desktop [原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/job/144778547869) 693条AVIF警告实际仅3源，各231次：engine/art/{garden,kiln,well}-art-review.avif，经workshop-controls.tsx静态导入；Turbopack明示不支持优化/编码但原样输出，静态导出亦有3警告，[静态导出](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552161/job/144778429888) 15个SSR图片URL/七路由有效。路径存在不等于浏览器解码成功；现有研究WebP测试有512×512解码，普通设备缩略图只有legacy属性断言，因此本轮扩展既有双端workshop shift测试，在原实际轮班/布局断言后打开真实设备栏目，检查三个普通legacy缩略图可见、滚动到位、实际img.decode及非零原生尺寸，留真实双端截图；不假设AVIF已损坏、不转换/复制资源、不过早更换引用。另日志仍有Next fill parent position static警告（街区背景、月纱/明信片等），尚未证实具体影响，不以隐藏开发徽标消除错误。扩展既有街区双端行动可达检查与移动图像解码，增加手机市场滚动后截图；委托/仓库双端在原操作滚动之前增加首屏截图及面板初始scrollTop断言，原44px行动及溢出检查不变。仅截图style隐藏开发portal，不改变运行UI；不增加独立测试文件/测试数量、重试或门禁。基于2743662直接子提交（含手机召唤归档提前复制），仅2现有E2E与2现有文档，未本地执行或新SHA CI，待原full终态再接入。累计阅图仍117张，本轮只读日志和源码，未新增阅图。U14仍未通过，保留DPR2/原画/AVIF/fill/tooltip及其余视觉验收，不合并main、不发布、不重评、不新增分支。

U14 第六轮复验与截图归档修复准备（2026-12-04）：正式候选 [b788ce8](https://github.com/kunlong-luo/monster-apartment/commit/b788ce814238570fdfffdd24d09b516d62a32a6c) [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552161/job/144778430213) 63/63、324/324 Vitest，TypeScript/Lint/设计/静态导出/Pixi通过、退役执行路径违规0、review-unreachable 0；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552168/job/144778429924) 1 passed；[Desktop普通](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/job/144778547869) success，15组定向通过（3+8+1+1+1+1+1+1+30+4+4+6+4+35+1），月纱直链、手机四门、召唤HUD、观赏、A05专项均成功；原日志检索hydration-mismatch/hydrated but some attributes/Hydration failed等0匹配，AVIF image not supported仍693条，不等同693个独立缺陷；[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/job/144778548281) 8 passed。完整Gameplay仍in_progress，新增双端月纱初始及动态水合测试须待全量结果，不宣称全仓水合已消除。实际下载并逐项阅图：cb7eb4c [玩法25张](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390484/artifacts/15802665461)，CJK可读、第四门层级改善、三个手机工匠房间不再叠入图鉴，桌面青枝缺立绘、mobile-390-hud仍读档、月纱手机人物位置较低，不能用旧截图证明新候选；b788ce8 [Desktop ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552142/artifacts/15802879800) 共116张PNG，实际阅其中18张（图鉴3、四门1、委托仓库4、桌面剧情房间4、街区2、手机观赏4），四桌面房间均有正确人物、月纱实际剧情、手机四门完整、四观赏图可见；仓库/桌面街区部分截图仍滚动位置，图鉴操作密度、其余tooltip和首屏/滚动须复验；部分Next徽标仍入镜。累计实际查看缩略预览117张（含重复构图和研究模式）；新ZIP没有summon-mobile.png，源码证明后续Playwright运行清空test-results，旧upload路径不足以保留；准备在召唤专项成功后立即test -s并cp至既有visual-evidence/general，删除失效的test-results归档路径，保持原测试和CI门禁，不绕过错误。另实际下载最新[Pixel ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254552168/artifacts/15803611888)并解析report.json：4配置×7路由=28样本，20张PNG尚未逐张阅图；1648 DPR2大厅背景1.97×、公寓/仓库/委托2.08×、工坊过渡图1.92×、街区/图鉴1.72×，390 DPR2公寓1.70×；倍率是像素风险而非必然视觉模糊或批准原画。保留AVIF、DPR2和原画欠账。仅既有1工作流与2文档修改，无运行代码/依赖/分支变化；准备直接子提交，不快进以保留当前full回归；未本地运行或新SHA CI。U14未关闭，不进入U15/U16、不合并main、不发布、不重评。

U14 第五批编译阻塞修复（2026-12-04）：[69e69fb](https://github.com/kunlong-luo/monster-apartment/commit/69e69fb07b30b8077c8f7895c7508fbc55117b6c) [Quality checks](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254160450/job/144777111269) 与 [static-export](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254160450/job/144777111646) 均因 e2e/gothic-apartment.spec.ts:414 TS1127 非法字符失败；[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254160560/job/144777111514) 与 [Desktop普通job](https://github.com/kunlong-luo/monster-apartment/actions/runs/47254160472/job/144777111572) 同一处 Invalid regular expression flag，未完成测试收集或后续专项，不得计为278项已执行、也不能判断第四批水合修复成败。Pixi独立job通过，设计/资源/路径审计成功，Lint/Vitest/静态导出后续被跳过；Desktop此前导航3、欢迎8及大厅/公寓各1项定向通过，研究/Pixel仍在途（查询时）。原因是上一轮新增URL断言重复转义；本次从同文件既有正确URL断言逐字复用，保留关闭后回公寓根路径且无visit参数的要求，不删断言、不改时限/重试/门禁。用JS RegExp实际验证5组URL（本地有/无斜线、Pages子路径、拒绝visit参数及错误路由）均符合预期；非本地TypeScript/Playwright全量执行。仅1测试行+既有2份文档修订，运行代码不变，无新增文件/依赖/分支；新SHA须独立CI，预计278 browser/324 Vitest。旧SHA已明确阻塞，选择接入最小修复而不等无关在途检查，旧run若取消不算通过；累计人工阅图仍74张，无新增。U14未关闭，继续核查实际召唤、月纱双端水合/图鉴、四房及剩余首屏/滚动/tooltip/研究隔离，不合并main、不发布、不重评。

U14 第四批水合修复候选（2026-12-04）：cb7eb4c [Gameplay full原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390484/job/144757586772) 276项/272 passed/1 failed/3 skipped（20.3m），重试仍失败，唯一失败是与Desktop相同的默认月纱召唤选择器。CJK安装及Noto Sans/Serif CJK SC实际匹配成功，未阅本次[玩法截图](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390484/artifacts/15802665461)与[Pixel归档](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390486/artifacts/15796950443)。日志另有3次React hydration mismatch（02:07:04、02:12:17、02:12:28 UTC），均在ApartmentPage月纱直链：GothicModal section opacity/transform及RoomSceneBackdrop still类/属性在SSR与客户端reduced设置不一致。复用第三批a3780b8的召唤选择器及截图归档修复，在现有gothic-motion.ts集中原图鉴已采用的useSyncExternalStore系统媒体订阅，统一SSR false快照、客户端真实matchMedia及change，图鉴、GothicModal、RoomSceneBackdrop复用；原游戏内设置/页面可见性/弹窗焦点、退出及故事逻辑保留，不使用suppressHydrationWarning，不隐藏错误。新增1440/390两条月纱直链初始reduce、切换no-preference/reduce、真实房间光效still/playing、可见/焦点/关闭、hydration日志检查。预计278 browser/324 Vitest，未本地运行，不声称新候选通过；不穷尽其他Motion调用或全部水合问题。累计阅图仍74张；下一步独立四项CI及实际双端截图复验。仅既有文件，无新增依赖/目录/分支，不改变经济/存档/路由/原画状态。U14未关闭，U15/U16待办，main不变、不发布、不重评。

U14 第三轮验收及测试修复准备（2026-12-04）：两批已正式快进至 [cb7eb4c](https://github.com/kunlong-luo/monster-apartment/commit/cb7eb4c2672cff268484ae2cf9caad609f7c75ca)，同SHA [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390572/job/144757433850) 63/63、324/324 Vitest、设计/类型/Lint/Pixi/静态导出成功、退役执行路径违规0；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504) 失败，研究 job [8 passed](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504/job/144757432996)，普通 job [原始失败日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504/job/144757433381) 指向 cinematic-summon.spec.ts:279，320/390 HUD测试在390找不到 dedicated-heroine img。真实组件 SummonHeroineSpotlight 默认月纱用 yuesha-bust-v3.webp 且无该属性，属性仅用于三工匠；此为已证实选择器不匹配，不能据此断言生产图片加载故障或已正常绘制。修复测试保留默认月纱身份、唯一img、真实src、可见/入视口及解码断言，现有工匠断言与布局/经济断言不变；Desktop归档增加既有summon-mobile.png，不改运行组件/依赖/门禁/重试。实际下载[普通13张](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504/artifacts/15797275077)和[研究14张](https://github.com/kunlong-luo/monster-apartment/actions/runs/47248390504/artifacts/15792634507) PNG，逐项查看缩略预览，累计74张（含不同模式及重复构图，不是74个独立缺陷）。手机第四房门已显示于剧情卡之上；普通欢迎、大厅、公寓双端可见，部分Next徽标仍入镜；六门研究图四视口仍是未批准素材，不能当正式公寓。未取得本轮召唤成功截图、房间及图鉴完整修复后证据；其余首屏/滚动/tooltip/水合与DPR2欠账仍待验。Pixel与Gameplay最后查询仍运行，旧候选CI不继承给本修复。此次准备提交为cb7eb4c直接子提交，未本地执行，U14不关闭，不进入U15/U16、不合并main、不发布、不重评、不新增分支或文件。

U14 第二轮实际阅图（2026-12-04）：下载2122161 [Desktop ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47244893962/artifacts/15794161869)（约145.7MB），实际核对21张截图：街区/委托/仓库/图鉴各1440×900、390×844；四个桌面房间1440×900、四个手机观赏房间390×844；公寓菜单3张；大厅tooltip双端2张。安装CJK的Desktop截图中文可读，说明首轮缺字与采集环境有关，不证明玩家所有设备字体正常。街区市场及仓库截图来自滚动位置，委托/仓库/街区长面板仍需验证首屏标题、滚动可达；图鉴横向卡片为有意滚动，不能凭部分卡片出框判横向页面溢出。手机公寓第四门确实被剧情面板覆盖，首批z层修复仍待复验。桌面三工匠剧情房间为concept绘景；名为desktop-room-yuesha-v369的原图实际仍在公寓读取记录，证据不合格，新增真实立绘解码、剧情轨及按钮trial命中、所有祖先opacity稳定后截图。手机四间R12-60截图为观赏模式，不是剧情交互证据；其独立高清立绘与背景可见但存在Next 1 Issue标记。Desktop [日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47244893962/job/144745537773) 证实CharacterGalleryPetals SSR ambient/client reduced属性及transform不一致；本轮以useSyncExternalStore服务端false快照/客户端真实matchMedia及change订阅修复图鉴首次水合，新增初始reduce与两次媒体切换、console/pageerror水合断言，保留原动画及浏览器设置，不使用suppressHydrationWarning。观赏截图增加真实toggle命中及截图时开发portal隔离；不以隐藏徽标代替修复，其他水合警告仍须审计。大厅tooltip两尺寸示例可读；不代表全部tooltip通过。以上是第二轮候选，不是已验证修复，未执行新SHA CI，U14继续；不改经营/依赖/门禁，不新增文件、分支，不合并main、不发布。

U14 首轮真实阅图及首批修复准备（2026-12-04）：实际下载 c26ef8c [Gameplay ZIP](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347742/artifacts/15790698428)，逐张查看26张PNG（12桌面/14手机）；欢迎、大厅、公寓、工坊、召唤多处中文空白/方框，三个工匠手机房间出现半透明入场画面与图鉴重叠，手机召唤主立绘尚未出现，部分Next开发徽标入镜；Gameplay仅fc-match sans-serif，而Desktop工作流安装fonts-noto-cjk，源码证实房间测试在toBeVisible后即截取、召唤手机仅等待核心按钮。截图证据不等同正式部署缺陷。手机公寓打开菜单截图中第四入口被剧情面板覆盖，源码 GothicRoomDoors 与后置 ga-lower 均z=3，header z=5；仅打开手机菜单时提升至z=4，桌面和关闭状态保留原层级，既有测试新增四个实际elementFromPoint命中断言与共享日期就绪检查。完整Gameplay补与Desktop一致的CJK系统字体安装及Sans/Serif中文字体匹配门禁（无运行时CDN或新应用依赖）；既有手机房间截图用reducedMotion/实际图片解码及opacity确认，召唤手机等待真实立绘解码，截取时仅隐藏Next开发portal；不删除业务UI、不改变测试重试或通过门槛。四间房在Gameplay桌面归档为1280×720（另有Desktop工作流1440×900截图待实际读取）；月光街/仓库/委托/图鉴缺该ZIP的双端证据，需从Desktop归档补验。概念房间仍为concept，不能宣称独立HD场景完成。此为首批修复候选，未本地执行、未取得新SHA CI及修复后截图，不关闭U14。保留2122161在途CI；准备提交待接入，main不变、不合并、不发布、不重评、不新增分支/文件。

U12 最终专项通过（2026-12-04）：[c26ef8c](https://github.com/kunlong-luo/monster-apartment/commit/c26ef8c18d1783fbe3be25f3455d2901d92a23de) 四项同SHA CI全部 success。[Quality checks](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347690/job/144726519519) 63文件/324 Vitest 全通过，577份退役住房文本、0旧执行路径、0退役住房执行/路径违规（runtime 1/tests 3/tooling 0/docs 19/internal 0/css 0）；Pixi编译及静态导出成功。[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347742/job/144726518993) 原始日志275项、272 passed、3 skipped、0 failed、0 flaky（17.5m）；四项新增双端显式恢复/重置缺锁及主键写失败用例纳入成功全量回归。[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347661/job/144736108588) 工坊35 passed、真实自动生产1 passed及其余定向通过，[研究场景](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347661/job/144736111903) 8 passed；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347676) success。桌面首次取消后同SHA重跑成功，取消原因未实证。截图归档：[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347742/artifacts/15790698428)、[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347661/artifacts/15793035212)、[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/47239347661/artifacts/15789991998)，未人工阅图。关闭U12专项；受控注入非真实OS/磁盘耗尽验证，不声称所有环境完全无风险。U14下一项：以1440×900、390×844真实截图逐页验收大厅/公寓/工坊/街区/仓库/委托/图鉴/召唤/欢迎及四间人物房间，核对溢出、遮挡、tooltip、导航、研究入口隔离；须实际阅图，不以CI或归档替代。此次将此前准备文档bfc7842的前置证据及最新终态合并至c26ef8c的直接文档子提交（仅两份既有文档）；不修改运行代码、测试、工作流、依赖或分支。新文档SHA仍须独立检查，不挪用c26ef8c的CI作为新SHA通过；U15/U16仍待办，main不变，不合并不发布不重评。

U12 前置完整回归通过与最终候选证据更新（2026-12-04）：[985f3eb](https://github.com/kunlong-luo/monster-apartment/commit/985f3eb429216da0ca5322c601bd49e951cf1eed) Quality、Desktop、Pixel 均成功；Gameplay run 47121754757 第2次实际执行 [job 144718409435](https://github.com/kunlong-luo/monster-apartment/actions/runs/47121754757/job/144718409435)，271项/268 passed/3 skipped/0 failed/0 flaky（16.0m），[截图](https://github.com/kunlong-luo/monster-apartment/actions/runs/47121754757/artifacts/15791260054) 已归档，未人工阅图；前置非法备份及设备fresh入口纳入成功回归。第1次setup异常无日志不算产品测试失败或已证实基础设施原因。前置四项CI通过，不继承给新SHA。[c26ef8c](https://github.com/kunlong-luo/monster-apartment/commit/c26ef8c18d1783fbe3be25f3455d2901d92a23de) 已非强制快进既有候选分支并实际PR回读确认，显式恢复异常四项用例与提示分类已接入，但按head及PR测试合并SHA查询无工作流、head check-runs为0，未取得该提交运行证据。此次仅补已发生的验收证据与风险状态，不修改生产代码、测试、门禁、依赖、分支或保存键；新提交仍需四项独立CI，预计275浏览器/324 Vitest。U12待最终验收，不提前U14、合并main、发布或重评。若新SHA仍无检查，需查GitHub Actions实际触发/权限；不得重跑旧SHA冒充新候选或重复空提交。

U12 显式恢复异常候选（2026-12-04）：前置 985f3eb Quality/Pixel/Desktop success，Gameplay run 47121754757 首次仅 Set up job、日志404且无artifact，第二次仍 in_progress，尚不能断言测试或底层失败原因。保留该候选原分支指针与CI；本轮准备其直接子提交，待前置验收核实后再快进。运行端仅区分恢复/重置的缺锁、事务失败与原档比较冲突提示，保留原Web Lock、原始字节比较、写入及新deviceEpoch逻辑，不更改经济或恢复授权。新增1440/390×缺锁/主键QuotaExceededError四项用例，每项均实际轮班及真实IDB完整镜像，损坏主档后加载真实恢复界面，注入单文档原生能力故障，分别点击恢复和重置，核对准确提示、原始字符串、完整有效备份及弹窗仍在（quota额外断言两次真实写入抛错）；刷新仅解除注入故障，缺锁组真实恢复、quota组真实重置，核对全档、新UUID、备份镜像与刷新一致。故障解除后的成功路径分组覆盖，不声称每种故障与每种成功动作的笛卡尔积；不模拟真实磁盘耗尽或OS权限系统。预计275浏览器、324 Vitest，未本地执行，新SHA无CI，不宣称通过；无新增文件/依赖/分支/门禁变化。仍须确认985f3eb完整回归结果及新候选独立四项CI；U12待验，不进入U14，不合并main、不发布、不重评。

U12 第二次验收修复候选（2026-12-03）：abbc967 同 SHA Quality/Pixel/Desktop success；[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47088962472/job/144192541899) 269项/264 passed/2 flaky/3 skipped/0 failed（26.1m），零flaky门禁失败。两项均为1440px旧升级/拆除事务专项的fresh操作：升级首次状态仍为设备选择说明、未观察到已改造；拆除首次未观察到重新选中06号地块；重试均通过，U12新增六个恢复用例未列失败/flaky/跳过。保留双方初次真实Pixi选区、原始命令争锁、旧报价拒绝、全档守恒及关闭刷新；桌面fresh确认改为既有真实生产全景站点（plot5、Lv2、aria-pressed、实际情境面板），单次真实按钮click完成新报价；手机保持原网格，新增断言保留。此为独立真实入口专项，不是修复或证明任意桌面Pixi重复点击，具体根因仍未实证。另补1440/390非法备份真实原生IDB专项：实际轮班及完整镜像后离开工坊，注入version999恢复副本并移除主档；两次进入公寓皆不可用、无伪造余额、主档不创建、非法备份完整保留；仅移除测试故障（恢复先前真实备份），正常初始化须新UUID且其余完整快照一致，镜像一致。保留正常/读失败的既有专项。预计271浏览器/324 Vitest，新SHA待独立四项CI。未改生产逻辑、测试时限/重试/门禁、依赖/保存键/分支；未本地运行或人工阅图。显式恢复/重置锁与存储写入失败仍待专项，U12未关闭、不进入U14、不合并main、不发布、不重评。

U11 最终通过并进入 U12 现行恢复候选（2026-12-03）：[93c2166](https://github.com/kunlong-luo/monster-apartment/commit/93c2166157d1c775e12af57c0b64138c5bb36656) 同 SHA [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168574/job/144179159177) 63/63 文件、324/324 Vitest、577份退役审计0违规、静态导出/Pixi构建成功；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168548)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168619) success；[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168543/job/144179158522) 265项/262 passed/3 skipped/0 failed/0 flaky（17.2m），[截图](https://github.com/kunlong-luo/monster-apartment/actions/runs/47085168543/artifacts/15709157126) 已归档，未人工阅图。U11正常/损坏旧档双端真实下载、全档守恒及新玩家缺键测试均纳入完整回归；两个旧设备flaky未再出现。新U12源码缺陷：readWorkshopBackup将IDB不存在/非法记录/读失败全部折成null，主档缺失时可能按新玩家初始化并将有效但暂不可读的备份覆盖。改为valid/missing/invalid/unavailable判别结果；仅成功读取确认为missing才初始化，valid才恢复，invalid/unavailable拒写，原Web Lock内仍重读主档并优先保留其他标签新写；有效主档不依赖IDB。现有损坏档弹窗区分备份不存在/损坏/暂不可读，缺档且不能安全初始化时工坊停止加载而非虚假余额；显式重置仍保留原CAS/确认入口。权衡：IDB不可用且主档缺失的新玩家也会被阻止，避免将未知历史当空白，恢复权限后刷新；非新保存键或第二账本。既有双端双标签恢复/陈旧重置拒绝保留；扩展损坏原档真实下载UTF8比较、双端明确重置全档与UUID/刷新；缺失主档恢复扩展双端×正常/注入原生IDB读取失败4例，真实备份及完整恢复仅允许新世代差异、恢复后主档/备份/跨页刷新一致，故障期间不创建新主档。预计269浏览器、324 Vitest，未本地执行，新SHA四项CI待验。非法备份分支与显式恢复/重置的权限/锁/写入故障仍需专项覆盖核对；不宣称已穷尽故障或跨浏览器实证。仅现有3份运行模块、1份测试、2份文档，不新增文件、依赖、分支或门禁。U12待验，U14–U16仍保留，main不变、不发布、不重评。

U11 验收阻塞修复候选（2026-12-03）：aa19089 同 SHA Quality/Pixel/Desktop success；[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47066532079/job/144114840780) 265项/260 passed/2 flaky/3 skipped/0 failed（22.5m），CI failOnFlakyTests 门禁失败。两项均为既有 U10 设备专项：390px old salvage 首次在旧报价拒绝后的fresh拆除全档轮询5s超时（260星币/Lv2仍在，预期273/空地）；1440px same-shape replacement 首次在真实拆除后fresh建造全档轮询5s超时（104星币/空地/serial1/占用3，预期82/新设备/serial2/占用4），retry均通过；U11四个实际下载及新玩家用例未列失败/flaky/跳过。未证明丢点击、Pixi/React调度或事务拒绝的确切根因，不将本轮解释为已证实经济破坏。保留真实旧报价拒绝、全档等值、单次点击、锁/刷新及零flaky门禁；现有原生命中辅助在两次稳定几何采样之间先真实移动鼠标以捕获hover/画布滚动后的实际命中，不重试经济点击；fresh拆除/升级前等待陈旧选择消失、重新选中06号地块及Lv2→3真实报价，fresh建造前等空地实际运行时summary、余额及旧按钮消失、真实建造选择提示，两处均增加明确运行时成功反馈断言后保持完整主档比较。仅既有E2E及两份文档，不改变生产、存档、经济、测试总时限/重试/门禁或依赖；仍须新SHA独立四项CI，未本地运行/人工阅图，不声称已修复根因。U11待复验，不提前进入U12、不合并main、不发布、不新建分支、不重评。

2026-12-03 · U11 旧记录保护专项候选：整合前置 [167bb7d](https://github.com/kunlong-luo/monster-apartment/commit/167bb7db03e292dd94defdd3d8e6165097930d3a) 同 SHA 四项 CI success：[Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036331067/job/144013340755) 63文件/324 Vitest；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036330971)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036330952)、[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036331099/job/144013341188) 262项/259 passed/3 skipped/0 failed/0 flaky（20.4m），[截图](https://github.com/kunlong-luo/monster-apartment/actions/runs/47036331099/artifacts/15686888958) 已归档，未人工阅图。现有路径审计577份文本、旧引擎/路径0违规、CSS0引用；旧键唯一生产字面入口为公寓只读导出，3份测试引用，19份历史文档。回读实际公寓、欢迎页、存储及工坊入口；不恢复旧引擎或旧账本。现有损坏旧档测试只检查文件名及本地值，无法证明下载字节；扩展为1440/390 × 正常/损坏4项真实下载，单次种子避免刷新重置掩盖写入；包含CRLF、中文、emoji及空白，读取实际下载文件与原字符串UTF-8字节比较，导出前后完整现行主档与旧档一致，真实市集采购200→176及回公寓/刷新后核对全档、旧档不变；无旧档时真实导出提示及刷新仍不创建旧键，欢迎页双端新玩家进入后亦断言缺失。未改生产逻辑/保存键/经济/依赖/门禁；预计265浏览器（原单例替换为4例），324 Vitest。尚未本地执行或取得新SHA CI；文字扫描非任意动态语义证明，Blob对原始JS字符串的UTF-8编码（不声称任意非Unicode二进制存档）。U11候选待验；U12/U14–U16仍保留，main不变、不发布、不新增分支、不重评。

2026-12-03 · 单一 main 收敛候选（用户要求全部分支整合后仅保留 main）：U10 最终代码 [6c2182a](https://github.com/kunlong-luo/monster-apartment/commit/6c2182a1fe134c43ee6d33d6e0b3b2317a4ea48f) 与文档 [a65765f](https://github.com/kunlong-luo/monster-apartment/commit/a65765f33b7723ba816cbba420450aec8c4966a6) 同 SHA 分别四项 CI success；最终 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47030381658/job/143993486612) 63文件/324 Vitest、[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47030381623)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47030381587)、[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/47030381572/job/143993486494) 262项/259 passed/3 skipped/0 failed/0 flaky。此前完整验收以固定 SHA 保留。本次在既有 PR #65 候选上归并历史分支祖先而非旧树覆盖：

- #53（3949e28）与已合并80eb69a的完整 tree SHA 完全相同，3949e28 父提交含 #54（60097de）及 #58（a00658f），因此恢复三分支祖先可追溯性，不重复应用已合并源码。
- #60（eaf8504）已 squash 合并至 f3a3b70，比较130个历史改动路径，127个 blob 一致，余三处为合并基线额外的文档链接检查、长期策划导航更新、手册治理规则，保留现行 engine/ 与最新门禁。
- #51（d65a04f）错误边界内部记录错误及根布局无回调已存在；旧 Cozy 损坏处理已被现行共享事务及只读旧档保护取代，不恢复旧引擎。#59（4911d7e）历史治理33个变更路径与当前树核查：退役目录/文档保持删除，原归档索引由现行 art-reviews 目录承接，文档链接、目录、媒体与引擎路径门禁及单一索引保留；不恢复重复库存JSON、旧脚本或独立一次性工作流。上述历史分支原始提交进入整合祖先，不宣称逐字采用所有历史文档内容。
- #64（6b23d81）旧住房抽屉与对应建造按钮、动画、E2E 已由 U04/U05 退役，仅移植现行桌面故事面板20px内边距、12px间距、16px正文至现行CSS；既有双端HUD测试补真实链接可达及尺寸，不增加路由/功能/经济规则。新 SHA 须独立四项CI，未本地执行/人工阅图；不能用旧 #64 CI 代替。
- 不创建新分支；仅完成既有候选的祖先收敛及有效差异，保留当前 main 9e683cf、PR #65 Draft。U11旧记录、U12恢复、U14双端人工核查、U15及U16发布门槛仍保留；main 更新会自动触发 Pages，不能未验先合并。待整合SHA及既定门槛齐备后再统一主线。临时分支由用户删除，删除前须核验新祖先、开放PR及分支未移动；不假定已删除。真实OS休眠、整浏览器进程中断、旧客户端并发及非占用ABA边界仍登记，不重评产品。

U10-G6 最终专项验收通过（2026-12-03）：正式代码基线 [6c2182a](https://github.com/kunlong-luo/monster-apartment/commit/6c2182a1fe134c43ee6d33d6e0b3b2317a4ea48f) 同 SHA 四项 CI 全部 success。[Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271351/job/143979838171) 63/63 文件、324/324 Vitest（存档事务17、工坊27、自动履约14），checks/static-export/pixi-v2-scaffold 成功；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271320) 工坊定向35 passed、研究场景8 passed、实际自动生产1 passed，其他双端定向成功；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271265/job/143979837062) 1 passed；[Gameplay full 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271273/job/143979982222) 262项/259 passed/3 skipped/0 failed/0 flaky（19.7m，CI failOnFlakyTests 启用）。回读同 SHA 授权4K、R09性能、WebGL 三个条件跳过源码，以及 G5.8/G5.9 双端无 skip 专项；未重新逐份扫描全部34份 spec，完整 dot reporter 不逐项打印名称/交易值。G5.8 真实确认重置先行，旧轮班/市集采购拒绝，重新购买合法、三页全档与关闭刷新一致；G5.9 真实建造→拆除→空地的旧建设拒绝、重新确认建造合法、占用版本2→3、两页全档和刷新一致。17项事务单测包含空地建拆ABA、搬回原位、无关地块、旧档兼容、非法占用版本、重置及安全整数耗尽拒写；恢复世代/设备实例/地块占用版本共同绑定锁内目标，保留唯一经营快照与原保存键。G1–G4 既有整合及290份字面审计不重复，非任意动态语义证明；G5.4–G5.6 设备身份、恢复世代及受控故障后真实 Chromium renderer crash 亦纳入本次完整回归。截图归档：[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271320/artifacts/15681464908)、[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271320/artifacts/15682215677)、[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271265/artifacts/15681876034)、[玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/47026271273/artifacts/15682566849)。未本地执行、未人工阅图；真实 OS 休眠、整个浏览器进程中断/写入瞬间物理强杀、旧版本客户端并发写入及同世代非占用属性 ABA 仍是边界，不宣称解决。既有视觉/发布欠账和 U12/U14/U15 门禁保留。G7 仅更新现有架构与台账，新文档 SHA 独立核验；临时分支 `r14-u10-c1-staging`（dcb9bd9）已由 compare 确认是正式候选祖先（正式领先8、临时领先0），未被任何开放 PR 引用，可删除；当前接口无删除分支操作，尚未实际删除，G7 清理未关闭。PR #65 保持 Draft，main 9e683cf 不变；不进入 U11、不合并、不发布、不重评。

U10-G5.9 同世代地块占用ABA保护候选（2026-12-03）：c629482 Quality/Pixel/Desktop success，63文件/322 Vitest，Gameplay实际开始260项仍运行，无终态证据；为修复已知业务缺陷推进新SHA，旧CI可能按并发策略取消。唯一V2主档增加可选15位plotOccupancy非负安全整数数组（独立于Pixi视觉重绘计数、非经济账本），旧档缺失视为0且读取不写迁移。建造/拆除只递增目标地块，搬动同时递增起点终点，正常纯reset全部递增并继续原设备序号策略，实际恢复另有deviceEpoch；失败/溢出原状态不写、校验拒绝非法长度/类型/负数/非安全整数。PlotTarget锁内比较世代、占用版本、设备实例及原字段；空→建→拆→空、设备搬走又搬回均拒旧报价，不影响无关地块、派工/升级/日历/生产/采购的占用版本。新增2项真实事务reducer单测（旧建造/搬动、返回原位、无关地块、兼容/重置/溢出）和双视口真实UI建拆后旧空地建造拒绝→重新确认合法建造→关闭刷新；仅通知故障注入，完整经济快照断言。预计324 Vitest/262浏览器；未本地执行，不宣称通过。旧版本应用并发写入不认识新元数据、真实OS休眠/整浏览器强杀及同世代非占用属性ABA未获完整证据；不新增文件、依赖、分支或独立账本，不进入U11、不合并main、不发布、不重评。

U10-G5.8 跨恢复世代经营命令候选（2026-12-03）：0e4069b Quality/Pixel/Desktop success，63文件/320 Vitest；[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/47020727366/job/143961447598) 258项/254 passed/0 failed/1 flaky/3 skipped；四项renderer crash均未列失败/flaky/跳过，前五项确定性失败消除。仅1440同形换机fresh确认的salvage hidden，retry通过；保留陈旧网格请求与全档断言，fresh步骤桌面改为真实全景站点按钮且校验plot/aria，手机保留网格，未证明Pixi漏选根因。复用唯一V2的deviceEpoch：WorldCommand七种交易/委托绑定显示世代并在锁内先校验；React runtime dispatch 显式传入显示世代，Pixi plot及带原报价的patronTap也绑定，锁内拒绝旧世代包括shift、reset、快捷布置、派工；恢复世代变更清除暂态选择并完整重绘，不伪造手动生产动画。自动生产/自动履约四个显式目标状态锁内世代校验，stale专门提示；后台tick仍只消费锁内当前快照，无旧意图。新增2项单测（7种旧world命令、4种旧auto目标与新合法命令）及双端真实确认重置→旧shift/采购队列拒绝→重新采购完整存档；预计322 Vitest/260浏览器，未本地运行，新SHA独立四项CI。旧档undefined与undefined兼容，不增schema/账本/依赖/文件/分支；同世代空地ABA仍待G5.9，真OS后台及整浏览器强杀仍无证据。不进入U11、不合并main、不发布、不重评。

U10-G5.6 回归阻塞修复及渲染进程崩溃专项候选（2026-12-03）：b930b63 Quality/Pixel/Desktop success，63文件/320 Vitest；[Gameplay原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/47000999054/job/143893449765) 254项/245 passed/5 failed/1 flaky/3 skipped。新增双端同形换机与受控通知恢复未列失败/跳过。确定性4失败（character-life首次选择、工坊陈旧轮班重置各2视口）只因新主档deviceEpoch实际UUID与旧无世代newWorkshop模板全等比较冲突；修复为校验严格UUID、其余完整经济快照全等、基线真实世代参与后续reducer/字节守恒，不去掉字段或降低断言。390px搬动派工首次新派工未写入、retry移动按钮未激活；旧升级首次locator.click等待稳定15s超时、retry通过。统一设备按钮真实前台激活+可见/启用+两次稳定原生命中，队列排空轮询逐次激活实际标签；明确移动/派工意图与两端运行时#summary已消费搬动快照后才发新派工，保持单次点击、真实锁、全档及刷新；未证明手机具体根因，需复验。既有召唤WAL四个正常close用例全部保留并扩展四个renderer-crash（partial/committed ×1440/390），受控写入故障和journal原始字节/队列排空验证后，经真实Chromium CDP Page.crash并必须观察page crash事件，再打开两个新标签验证回滚/精确提交、票券/图鉴/日志、再次合法召唤与刷新。此为故障后真实renderer crash恢复专项，不是交易写入瞬间物理强杀、整个浏览器进程/OS中断或真实手机后台休眠证明。仅3份既有E2E与2份文档；不改生产代码/存档/经济/依赖/门禁，不新增文件/分支。新SHA须独立同SHA四项CI；预计258浏览器、320 Vitest，未本地执行，G5.6/G6/G7仍待；跨世代非设备意图及同世代空地ABA仍有边界。不进入U11、不合并main、不发布、不重评。

U10-G5.5 追加回归证据及画布入口收敛：9db68f3 [Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46998096869/job/143883065181) 最终252项/247 passed/1 failed/1 flaky/3 skipped（零flaky门禁失败）。1440px搬动派工首次未找到v2-move（选区未建立），重试派工工匠不可见；前述9e78523已补齐桌面真实控制台展开，未证明选区首次缺失根因。1440px旧升级首次选择后v2-salvage hidden（重试通过）。共用真实精确网格激活辅助：实际前台可见、仅非当前grid点击切换，验证React data-view和Pixi presentation/ticker运行，再两次相同的原生命中坐标/画布尺寸，真实鼠标仅点击一次；原生移动/建设/派工锁及经济断言不变、不强制点击、不重发交易，保持15s局部及120s总限。新候选需全部CI与新增双端ABA验证；未本地运行，不宣称根因已闭环。

U10-G5.5 恢复世代及双端同形设备保护候选（2026-12-03）：9db68f3 Quality/Pixel/Desktop success，63文件319 Vitest通过，Gameplay查询仍运行。单调实例序号之外，在唯一V2主档加入可选deviceEpoch UUID v4；现有有效存档直接读取不迁移。新建/缺失主档恢复、显式有效备份恢复、损坏确认重置、有效存档确认重置均在原Web Lock及既有CAS条件内生成新世代；UUID生成或校验失败关闭写入，无时间戳/不安全降级。设备目标（含空地）比较世代+实例+既有字段；生产/采购/移动/升级保持世代，正常纯reset保留旧世代直到实际持锁替换，旧存档与经济、备份内容、自动计时不变，恢复只增加/替换身份元数据。新增1项Vitest（回滚同序号/同空地、旧报价拒绝、新报价合法、非法世代拒绝、实际UUID），既有双端恢复E2E完整经济快照比较改为只允许新世代差异；新增两视口真实拆除/重建/旧按钮拒绝/重新选择合法拆除/关闭刷新专项，故障注入仅延迟真实通知和唤醒，不伪造存档或交易。共用既有通知故障辅助。另核实gothic-workshop.css桌面scene布局隐藏全部console-panel，修正此前PC派工测试未展开控制台的缺陷；真实布局按钮展开，手机用真实栏目。未本地执行、新SHA须独立完整CI；旧在途CI可能取消。跨世代保护限于设备目标，不能宣称跨恢复的全部契约/日历意图、同世代空地重复占用清空、真实OS休眠及物理进程中断均已验收。无新增文件/依赖/分支/账本，不进入U11、不合并main、不发布、不重评。

U10-G5.4 同形设备身份保护候选（2026-12-03）：880903e Quality/Pixel success、Desktop scene-art-review success、完整Gameplay 252项仍在运行；当前为明确源码缺陷修复而推进正式分支，旧在途CI可能按并发策略取消，不能计为通过。唯一 V2 主档新增可选 deviceSerial 高水位及 Machine.instanceId（非经济数值、无第二账本）；旧 V2 原始字节读取不迁移，首次建造从1分配、后续建造严格递增，拆除不回收、移动/派工/升级/库存/生产沿用原字段。锁内 matchesPlotTarget 同时比较实例，旧无ID设备在同形重建后也拒绝；有效存档的确认重置按旧高水位分配两台新设备ID，安全整数耗尽拒写。验证器拒绝重复/非正整数/越过高水位/无高水位的ID；自动布局签名仅对有ID设备附加身份以防同形换机继承周期，旧布局签名不变；Pixi差分重建实例变化。新增4项Vitest（真实事务reducer连续两次同形重建与旧/新报价、身份传递、时钟/视觉差分、旧字节/非法ID/正常重置/上限），未执行本地测试，须最新SHA四项CI及双视口真实ABA E2E。设计取舍：可选单调序号兼容旧存档，但备份回滚、损坏/缺失主档重置可能丢失高水位，不能证明跨恢复世代ABA防护；同形空地、完全相同快照回滚也不在本修复闭环内。G5.5须审计恢复世代、跨标签实证及兼容，真实OS休眠/物理中断仍待验。禁止回滚旧体系、无新增文件/依赖/分支，不进入U11、不合并main、不发布、不重评。

U10-G5.2 浏览器专项阻塞修复（2026-12-03）：正式2c928b5 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46992418885) success（63文件/315 Vitest、Next/Pixi严格编译与构建），Pixel success，Desktop重跑仅取消的scene-art-review [job](https://github.com/kunlong-luo/monster-apartment/actions/runs/46992419013/job/143870948255) 8 passed后整体success；[Gameplay原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46992418888/job/143862869154) 252项/247 passed/2 failed/3 skipped/0 flaky。1440px搬动派工两次120s超时，retry明确在1135点击 console-tab-roster（gothic-workshop.css 桌面display:none），未完成事务竞争，改为实际激活、精确grid、仅手机可见栏目按需切换，桌面明确栏目隐藏并等待真实工匠；复用已验证双工坊原生命中两次稳定坐标+真实mouse.click，禁止force/DOM click。390px漏通知两次在采购前等待hidden失败（实际visible），不证明产品同步失败。改为明确故障注入：捕获真实主档storage通知及附带生命周期唤醒，验证真实采购、漏收计数、旧HUD与新全档并存；真实前台激活后显式解除故障并注入pageshow，验证真实HUD/Pixi库存、旧通知不回滚、选区和重绘计数、刷新全档字节不变。不伪造visibility、不改结果、不增加120s/15s限额；该用例是受控生命周期恢复而非真实OS后台/BFCache/物理进程中断证据，实际手机休眠恢复仍待外部实证。仅现有E2E及两份文档；无生产代码、经济、schema、依赖、CI门禁变化。G4已在旧SHA通过，新SHA需全量独立复验；G5/G6未关闭，同形ABA及物理中断仍待。不进入U11、不合并main、不发布、不重评。

U10-G4 整合编译阻塞修复（2026-12-03）：正式父 cbe87cb 四项 CI success，Gameplay 227项/224 passed/3 skipped/0 flaky/0 failed、63文件/309 Vitest；PR #65 已非强制快进至 dcb9bd9，main 9e683cf 不变。整合 SHA dcb9bd9 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46991174336) checks success（Next typecheck、Lint、63文件/315 Vitest），static-export success，pixi-v2-scaffold 在严格 engine typecheck 失败，[原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46991174336/job/143858263538) TS2322 main.ts:155/352，string|null 不能赋给 string；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46991174466) success，Desktop/Gameplay 查询仍运行。根因：初始化有效存档分支将 raw 缩窄为 string，observedRaw 无显式注解导致推断 string，但后续锁内读取、通知桥需要记录真实可空原始字节。显式声明 observedRaw:string|null，保留 null 表示缺失，原校验、失败关闭、事务锁、通知去重、存档字节、测试和 strict/noEmit 不变，不使用断言或强转隐藏缺失。仅一处生产类型声明及两份现有文档更新；需新 SHA 四项独立验收，不复用旧 CI；当前无本地编译证据。临时 dcb9bd9 保留为整合检查点，正式 PR 独立推进修复，不再创建平行候选。同形 ABA、手机漏通知实证、真实物理进程中断仍待，不进入 U11、不合并 main、不发布、不重评。

U10-G3.3 临时整合候选同步（2026-12-02）：将正式 cbe87cb 的完整双工坊自动命令测试块逐字同步到 b2d992f，核验旧块与正式父161e5b0完全一致；保留所有累积事务实现、手机漏收通知专项及既有测试。双父提交（临时 b2d992f、正式 cbe87cb）保留双方历史；本临时 SHA 不推进 PR，正式父新CI须独立全绿再非强制快进。未本地执行编译或Chromium，G4–G7 仍未完成；同形ABA、物理进程中断及手机实证仍待。不进入U11、不合并main、不发布、不重评。

U10-G3.3 正式候选第二次回归阻塞修复（2026-12-02）：161e5b0 同 SHA Quality（63文件/309 Vitest）、Pixel、Desktop success；[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717796/job/143409945404) 227项/222 passed/2 flaky/3 skipped/0 failed，零flaky门禁失败。390px start 首次在 close holder 后、确认队列排空前的5s HUD断言超时（false），pause 首次在第二标签 locator.click 的 visible/enabled/stable 等待15s超时，重试均通过；未证明具体 Chromium 调度根因或经济不变量失败。正式 E2E 先关闭真实持锁页，再在原15s期限交替实际前台激活并确认锁队列完全排空、核对完整主档，再逐个激活校验双端HUD/全档；按钮保留真实物理输入，使用两次稳定、可见、启用、无遮挡的 DOM 原生命中及坐标检查，再用 Playwright mouse.click，避免仅依赖跨标签 RAF stability 等待。保留原15s/120s及重试门禁、两个 pending/一个 held、初始与最终全档、刷新断言，无 force、无 DOM click、无伪结算、无生产代码变更。新修复未本地运行，须同 SHA 四项复验；已整合的临时 b2d992f 保留并需同步本修复后再安全快进，不提前推进 PR 到累积候选。G2 不重复；同形ABA、手机漏通知实证、物理进程中断仍待验。U10不关闭、不进入U11、不合并main、不发布、不重评。

U10-G3.2 双候选 Git 整合（2026-12-02）：共同祖先 37b8d10，正式父 161e5b0（独有4提交/4文件），临时父 73f714b（独有13提交/29文件）。对正式候选相对共同祖先的两份代码文件逐个核对 unified diff 的完整 postimage（workshop-lab-stage.ts 3块、moonwork-next-workshop.spec.ts 3块），6/6 已逐字包含于临时文件，保留临时分支全部代码与测试 blob；两份既有文档保留双方全部历史新增段落，只收敛唯一 U10 状态行。构建双父 Git merge commit 于既有临时分支，不改 main/PR HEAD，不覆盖或丢弃任何一侧提交。整合时正式父同 SHA 状态：Gameplay Browser Review: in_progress；Desktop Visual Review: in_progress；Quality: success；R12 Art Pixel Evidence: success。本整合提交非正式 PR 验收基线，未本地编译、未运行 Chromium；不能以父提交 CI 代替整合 SHA 验收。待正式父四项全绿，确认 PR HEAD 仍为父/祖先，非强制快进至整合候选，独立执行 G4–G6；如父失败，先修复、重新核对并收敛差异，不绕过门禁。G2 290份字面扫描不重复；手机通知专项仍待实际验收，同形设备 ABA 与物理进程中断风险未关闭。无新增文件/依赖/分支，不进入 U11、不合并 main、不发布、不重评。

U10-G3 前置阻塞复验修复（2026-12-02）：正式 PR 0860431 同 SHA Quality、Pixel、Desktop success；Gameplay full 227 项，223 passed/3 skipped/1 flaky/0 failed，唯一 flaky 为 390px 双工坊 enable-delivery，首次在 visibilityState 可见性轮询 15s 超时、重试通过，failOnFlakyTests 使 CI 失败。[原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46857337954/job/143377208053)。将单次 bringToFront 后被动等待改为原 15s 有界轮询内每次实际请求标签激活并读取真实 document.visibilityState，增加首/次标签诊断名称；保持真实按钮 click、runtime-ready、静态帧率断言、两个 pending/一个 held、原字节及全档等值、关闭持锁页和刷新，未放宽用例总时限/重试/零 flaky 门禁、未模拟可见性或经营结算。仅测试调度修复候选，未证实 Chromium 调度根因、未本地执行或获得新 SHA CI。GitHub compare 确认临时候选 58e76db 与正式 0860431 共同祖先 37b8d10，临时领先12/落后3，29 份既有修改；其 G2 记录已完成 156+134=290 份字面扫描，正式候选尚未整合，不重复扫描。按父失败优先约束保留临时分支，待正式候选四项同 SHA 全绿再整合并独立验收；同形设备 ABA、手机通知恢复和物理进程中断未关闭。不进入 U11、不合并 main、不发布、不重评。

U10-G2/自动命令回归阻塞修复（2026-12-02）：PR 51bedc0 同SHA Quality、Pixel、Desktop 重跑 success；Gameplay 227例，220 passed/4 failed/3 skipped/0 flaky，四个390px双工坊命令均失败。start 首轮 peer runtime-ready 30s超时、retry 首个实际按钮稳定等待15s；enable/disable 首轮和retry 首个按钮15s；pause 首轮120s reload超时、retry按钮稳定等待15s。无已记录经济不变量断言错误，准确根因未证实。实际 workshop-lab-stage 在 autoStart 默认启动及 reduced motion 时仍以前台默认帧率连续渲染；本候选 autoStart:false，首个构建完成的 render 启动 ticker，静态模式 maxFPS=15，正常装饰动画 maxFPS=0（不限），隐藏/cinematic 仍停止。真实短暂结算反馈及库存变化继续渲染，生产/履约时间和共享锁、资源、存档 schema 不变。新增现有 reduced-motion 测试帧率上限断言；双端争锁测试使用真实前台 visibilityState/readiness 与按钮 click、DOM ready导航/刷新后仍显式等待完整 runtime，保留原120s、30s、15s及零flaky门禁，未跳过或伪造交易。此为实质渲染负载修复候选，不宣称已证实超时根因或已通过新CI。暂保留临时分支 1914fd2（G2 已读37/156，修正大厅），父失败优先修复，待稳定后整合，不新增文件/依赖/分支、不进入U11、不合并main、不发布、不重评。 [原始失败日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46852582579/job/143360824886)。

U10 自动命令第三次验收阻塞修复候选（2026-12-02）：4e8b7e2 Quality/Pixel/Desktop success；Gameplay 223项，217 passed/2 failed/1 flaky/3 skipped。双端 disable 首轮及桌面重试在 reload 后错误期待 workshop-auto-contract-toggle aria-pressed=false；实际 workshop-controls.tsx 只在 world.auto.enabled 时渲染该按钮，关闭生产后应不存在。手机 enable 首轮120s超时、重试通过，手机 disable 重试120s超时，日志 finally holder.evaluate 出现 page/context closed，无法实证更早调度根因。修正测试为暂停后无履约按钮、shift enabled、完整档等于纯 reducer（包括 autoDeliver=false、nextContractAt=0），运行时仍验证按钮 pressed。每视口按 start、enable-delivery、disable-delivery、pause 各一独立真实双工坊测试，纯 reducer 生成有效前置存档，不注入结算；实际 UI click、同一 Web Lock 两个 pending/一个 held、初始主档不变；关闭独立同源持锁观察页，由浏览器释放锁而非后台事件，验证双 UI、锁队列清空、全主档、刷新。新增持锁页关闭真实验收，仍需实际关闭生产/等待标签与全仓审计。保留每例120s、全局零 flaky 门禁、真实物理时钟跨路由回归，不改产品、不增加依赖。新 SHA 待验，未本地运行。C1–C3 临时候选 42c445a 保留，需基于修复后的有效 SHA 整合并补真实设备测试，不绕过失败、不合并 main、不发布、不进入 U11。 [Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46848937754/job/143348304253)，[C1–C3 临时候选](https://github.com/kunlong-luo/monster-apartment/commit/42c445a89d20cec5fb7de3be072996747342d5c0)。

U10 自动开关争锁第二次阻塞修复候选（2026-12-02）：37b8d10 同 SHA Quality（63/309）、Pixel、Desktop success；Gameplay 221 项/217 passed/3 skipped/1 failed/0 flaky，唯一 390px 双工坊开关测试仍失败，首次 120s 超时在 finally 的 page.bringToFront，retry 锁队列排空 15s 超时。拆分后的双端真实工坊+月光街时钟、关闭运行中 peer 接力测试均通过。根因仍未实证。将开关测试的人工锁持有、释放、查询、原档读取迁至独立轻量同源 HTML 页面（无游戏 runtime、不写经营结果），不再要求重型工坊标签切换前台才释放测试锁；开启和关闭各自独立用例，关闭场景以真实 domain 生成的有效已开启档为初始条件，真实 UI 按钮和两个请求同时 pending、释放后两个 UI 与完整档校验保留，固定 Date、不改变产品规则、120s每例、无放宽重试/门禁。旧 C1/C2 临时候选 eb009d4 已提交，仍隔离，不直接覆盖 PR；先复验本修复，再基于有效基线整合临时候选。未本地运行，不宣称新测试已通过。U10 未完成，不进入 U11、不合并 main、不发布、不重评。 [Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46845869394/job/143337863940)。临时候选 [eb009d4](https://github.com/kunlong-luo/monster-apartment/commit/eb009d4bab1bb936f062955e3ab8a2ee3e83424f)。

U10-G3.1 临时候选整合准备与手机通知专项（2026-12-02，续58e76db）：正式 PR 161e5b0 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717797)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717789) success，[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717785)、[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46866717796) 查询仍运行；前一0860431完整玩法223 passed/1 flaky/3 skipped，零flaky门禁失败。精确同步161e5b0双工坊实际前台激活轮询及标签诊断到临时分支，保留15s/120s、实际点击/锁及全档断言。新增390px真实工坊+月光街专项：仅在隐藏页捕获并阻止该主档真实storage事件，确认至少一次漏收、后台旧HUD与已提交真实采购不同；实际切回前台（不伪造visibility/focus）读取最新主档，验证库存地块增量、HUD、真实Pixi选区；再注入延迟旧通知/重复通知，验证不回滚、不清选区、不重绘、全档和刷新字节一致。交易预期来自buyTownSupply纯reducer，100→88；不是已通过测试或真实OS休眠/强杀证据。桌面原专项保留，不修改生产代码、存档结构、经济、依赖或CI门禁；新增测试尚未编译/Chromium执行。G2 290份字面审计不重复；正式候选仍在独立验收，未整合入PR，不新建分支、不进入U11、不合并main、不发布、不重评。剩余同形ABA、物理进程中断、全部新增用例编译及双端实证仍为门槛。

U10-G2 测试及脚本调用字面审计收口（2026-12-02，固定候选 21ad43f）：GitHub 递归树不截断，tests/e2e/scripts 下 TS/TSX/JS/MJS/CJS 共134份，按固定路径顺序分九批逐文件读取，134/134成功；首轮超出单次工具调用限制无有效结果，不计数，拆批后完整。扫描 commitWorldAction、WorkshopAction、mountWorkshopGame/Lab、patronTap、退役 toggleWorkshopAutoDelivery、recordWorkerStoryChapter、旧无参数 shift/reset/upgrade/salvage/toggle-move/select-plot/accept-patron/import-patron-core 及新 auto/锁/快照接口；未发现实际旧命令调用，但 tests/typescript-tailwind-migration.vitest.test.ts 仍有7条要求无目标旧命令的静态断言，必与当前候选源码冲突。本轮原地更新7条，明确校验 expectedRaw、expectedDay、PlotTarget、ContractTarget；额外校验 cinematic选择、大厅和通用Action的目标构造、runtime统一锁 dispatcher，不删除既有 React 单入口约束或削弱测试。结合此前156份运行源码静态扫描，字面审计覆盖290份，非语义完备证明，仍需真实编译/单测/双端浏览器。正式PR 0860431 Quality/Pixel/Desktop success，Gameplay查询仍运行；本次只更新既有临时分支，前置回归通过后整合，若失败先修复。无新增文件/依赖/schema/分支，未本地执行或获临时CI，设备同形ABA、手机通知及物理中断剩余风险未关闭。不进入U11、不合并main、不发布、不重评。

U10-G2 第二批运行源码字面审计（2026-12-02，基于 1914fd2 固定树）：补齐剩余119份 app/src/engine/src 下 TS/TSX/JS/MJS 的逐文件读取与存储/事务符号扫描（首批37，合计156/156，树不截断）；覆盖全部引擎领域及绘制辅助、房间/人物/召唤展示、工坊与月光街/委托/仓库入口、核心模型与剩余 lib/types。检查 localStorage/sessionStorage/indexedDB/setItem/removeItem/writeRaw、共享锁/写快照/事务命令及 React onAction/Action 实际引用；未发现新增平行经营账本或首批大厅修复之外的旧 WorldCommand 入口。Pixi 动效偏好只读、房间本地预览/回放命中为注释，不参与经营；原有存档事务模块仍为权威写路径。另读取15份高相关 tests/e2e/scripts 检查 commitWorldAction、WorkshopAction、旧 toggle/剧情章节调用等；已读范围内未发现旧字符串事务调用，不能把134份测试/脚本全量扫描或编译验证标为完成。同步正式 PR 0860431 的实际 Pixi 3处渲染生命周期补丁与 E2E 4处测试补丁至临时候选，保留 C2 肖像目标和 C1/C3/F2 测试；精确上下文匹配，正常动画无上限、静态15 FPS、初始化停止 ticker、隐藏/电影式仍停止，真实按钮与原门禁保留。PR 0860431 Quality/Pixel success，Desktop/Gameplay 查询仍运行；本次不提前覆盖其 SHA，临时候选尚无独立 CI、未本地编译或 Chromium。静态扫描不是语义无缺陷证明；剩余脚本/测试调用、整合、实际运行、同形设备 ABA 与手机通知/物理中断风险继续记录。无新增文件/依赖/分支/schema，不合并main、不发布、不进入U11、不重评。

U10-G2 写入入口审计第一批（续 ff723b1，2026-12-02）：固定候选树 app/src/engine/src 下 TS/TSX/JS/MJS 共156份、不截断；本轮批量读取37份（12个主写入/事务/存储模块、12个人物/大厅/召唤 UI 与入口、13个 app 路由及偏好/研究辅助），核查 localStorage/sessionStorage/IDB 写入及共享事务调用。主档写入仍由统一 Web Lock 下初始化、工坊动作/时钟、world-store 命令或明确恢复执行；人物剧情与召唤/收藏分别在同锁内，备份为原 IDB rw 镜像；欢迎与动效偏好为独立非经营键，退役住房为只读导出。发现大厅 gothic-lobby.tsx 接受月纱仍传旧字符串 'accept'，与 C2 WorldCommand 必填目标类型冲突；现用展示 worldCommand(world,'accept') 锁前绑定，guard 无有效 offered，区分 stale/blocked/missing/unavailable/error，捕获直接存储访问失败，不新增状态账本。改原 C2 双委托所测试为真实大厅与委托所竞争同一月纱目标，仍验证单次接受、合法两次仓库付费及全档刷新，两视口，不伪造结算。仅静态复核、尚无候选编译/E2E；其余119份运行源码及脚本/测试调用待继续核查，不宣称全仓完成。PR 51bedc0 Quality/Pixel/Desktop（重跑）success，Gameplay 查询仍运行，保持原验收 SHA；不新增文件/依赖/分支，不合并 main、不发布、不进入 U11、不重评。

U10-G1 整合前差异与锁测试收敛（续 f1266d1）：GitHub compare 37b8d10...f1266d1 为8提交、27个既有修改文件；递归候选树不截断，已定位 engine/src、src 下运行源码范围，重点复核实际 main/runtime-contract/模型/领域交易、React 操作入口、通知、备份与测试选择器及初始值，未声称逐个文件全仓审计结束。临时候选此前仍携带旧 auto E2E，现从 PR 51bedc0 精确同步8个独立自动命令测试块，保留 C1/F2/C3 追加内容，不覆盖 PR。C1 轮班/重置复用 C3 同源独立持锁页关闭辅助；C2 交易每次竞争独立持锁页、读观察页不持锁，前台命令页查询队列和全档，严格 held/pending、真实按钮与完整结果不变；取消后台页面 release listener 依赖，未放宽超时/重试/门禁。未本地运行或获取临时CI，待同SHA编译及浏览器实证；PR 51bedc0 Quality/Pixel success、Desktop重跑/Gameplay查询仍运行，当前不推 PR，不创建新分支/PR，不合并/发布。已知同形设备 ABA、实际物理进程中断、手机延迟通知及全仓剩余调用点仍需记录或验收；U10未关闭、不进入U11、不重评。

U10-F2/F3 双标签恢复及召唤中断候选（续 8d8b33a）：替换原同页直接写回主档模拟修复用例为1440/390真实双工坊；先真实轮班及等待完整 IDB 备份，注入损坏主档，两个恢复 modal；peer 实际恢复、再轮班，原 modal 的 reset/restore 皆被既有锁内原字节校验拒绝，全档守恒并刷新。召唤两视口各 partial/committed 两例，通过真实 UI 召唤，故障仅注入 Storage 第二键写入+回滚 remove 或 journal cleanup，等待锁队列结束，读取真实 journal/支付/卡片，关闭故障页面、新开两标签经原恢复锁回滚或确认原 draw；partial 可重新明确抽一次、committed 不重抽，两者完整字节及刷新一致。不是强杀浏览器进程，故障注入后正常关闭页面，不宣称物理 crash 证据。未修改现有恢复 reducer、schema 或依赖；新增测试未本地/CI验证。PR 51bedc0 Quality/Pixel success，Desktop 原任务安装中文字体时取消、scene-art-review success，已请求重跑取消的 desktop-review job 143360824731；Gameplay 查询仍运行。C1–F 临时分支待整合，下一步完整门禁、全仓审计与实际验收，不进入 U11、不合并、不发布、不重评。

U10-E/F1 关闭等待标签及备份补偿候选（续 97fad7b）：Dexie 原镜像队列改为单一进行中任务与临时待镜像标记，主档有效变化触发、并发请求合并；失败保留标记，不自动循环重试，后续有效通知/恢复/重新订阅重试，即使主档 raw 未变。每次实际 IDB rw 事务取得顺序后读最新 localStorage，坏/缺主档绝不覆盖旧备份，相同有效 payload 不重复 put；不重放经营、不新增账本/schema、无额外定时器。新增双端各2个真实 E2E：仅注入 saves put QuotaExceededError，真实采购仍扣款一次，旧有效备份保留，恢复 put 后 focus 重试最新全档、刷新；真实两个街区购买排队（core 在前、fiber 在后），关闭等待 core 标签使 pending 2→1，关闭真实持锁页释放，仅存活 fiber 结算，主档/备份/刷新一致。仅故障注入及前置 seed，不伪造交易结果。未本地运行、未取得临时候选 CI；实际双恢复 modal 与召唤 journal 浏览器中断、完整源码审计仍待。PR 51bedc0 Quality/Pixel success、Desktop/Gameplay 查询仍运行；现有 Quality workflow 仅 main push / pull_request，临时 SHA API 确认无 workflow run，不改触发规则。保持候选独立，前置稳定后整合。无新增文件/依赖，不进入 U11、不合并、不发布、不重评。

U10-D 通知一致性候选（续 fec10d6）：复用 engine/src/workshop-save-transaction.ts 新增纯订阅桥 subscribeSaveNotifications，过滤键/clear、本地事件、pageshow/focus/可见 visibilitychange，统一清理监听；不增加状态管理或写入路径。Pixi 不再采用 StorageEvent.newValue，仅重读当前主档并以 observedRaw 去重，自己的写入先更新观察字节；重复/延迟事件不重绘、不清选择；真实外部改变维持既有清除暂态选择，读取失败/坏档保留原始字节并提示，异步挂载完成再重读。Zustand、人物剧情和召唤复用订阅桥，召唤恢复仍经原锁、同标签通知不递归恢复。现有 Vitest 增监听过滤/可见恢复/解绑测试；桌面真实月光街购买后工坊选择设备、注入过期通知（不注入经营结果）、校验选区/画面修订/主档及刷新。手机同类和实际后台休眠恢复待补；IDB 临时失败补偿另列 U10-F。PR 51bedc0 Quality/Pixel success、Desktop/Gameplay 查询仍执行；本次仍临时候选，无本地 Chromium 或新CI通过证据，待整合复验，不新增文件/依赖/schema，不进入 U11、不合并、不发布、不重评。

U10-C3 设备双标签专项测试候选（续 42c445a）：现有 e2e/moonwork-next-workshop.spec.ts 两视口各3例。真实 Pixi 画布按现有桌面/移动逻辑坐标点击，手机原生滚动定位，点击前 elementFromPoint 验证未遮挡；真实升级/拆除/移动/派工按钮，不注入 dispatcher 或经济结果。同源独立观察页持真实锁，逐笔确认 held=1/pending 1→2、初始全档不变，关闭持锁页触发浏览器释放，校验队列排空。旧等级重复升级或拆除不改已升级设备；重新选择新设备执行合法升级/拆除；移动后旧位置派工不得错派，重新选择实际新位置成功。比较真实 domain reducer 全档、双标签资源及关闭刷新持久化。未本地运行、无本候选 CI，不宣称通过；真实同形设备重建 ABA 仍未解决，U10-D/F 待办。PR 51bedc0 Quality success，其余查询仍运行；保持独立候选，前置稳定后整合并复验，避免覆盖新的自动争锁修复。无新增文件、依赖、存档字段或经营规则，不进入 U11、不合并、不发布、不重评。

U10-C3 设备目标保护临时候选：续 6156a62，PR 4e8b7e2 Quality/Pixel/Desktop success、Gameplay 查询仍运行。既有 runtime contract 增 transient PlotTarget（地块、设备 craft/level/worker/stored）；React 升级/拆除携带展示目标，锁内匹配后使用原 reducer。升级、移动与派工不因正常 stored 变化失效；拆除另校验 stored，防止丢弃新增物料；升级后同旧等级请求不重复购买下一等级；拆除成功才清理选区。移动发起绑定原设备，Pixi 点击锁前捕获地块和本地操作意图（工匠/建造/移动来源、工匠原位置），锁内校验目的地及来源，不按等待后的选区重新解释；React cinematic 仅选择明确地块。取消移动仍仅操作本地状态。一键派工和快捷布置保持已有幂等/前置约束。不新增持久化机器 ID，完全相同设备删除重建的 ABA 尚不可辨识；跨页通知历史载荷修复另列 U10-D。既有 Vitest 加目标匹配、真实纯 reducer 争用等级和拆除拒绝断言；真实双标签设备专项待补，尚未本地执行或 CI。无新增文件、依赖、账本或 schema。临时分支仍独立待整合，U10 未关闭，不进入 U11、不合并、不发布、不重评。

U10-C2 双标签专项候选：在 eb009d4 临时分支现有 e2e/moonwork-routes.spec.ts 增加两视口共6例；同源轻量观察页持真实 Web Lock，严格检查待处理数与原主档，真实按钮排队后释放、等待队列排空，所有期望由原 domain reducer 推导。旧日轮班先于居民/市集采购，二者 stale、主档未额外变化；次日居民与采购竞争，居民水汽交付一次、另一采购不扣款；正常订单换期后旧高额拒绝、明确重发新高额与工坊同步；双委托所接受月纱一次、双仓库合法付费两次、关闭刷新全档守恒。只为场景初始化写有效前置存档，不注入交易结果。未本地运行或通过 CI；未覆盖工坊 Pixi 肖像跨入口的真实点击竞争、同目标重建 ABA、锁关闭异常。父 PR 4e8b7e2 Quality/Pixel success，Desktop/Gameplay 查询仍运行；暂保持 PR 验收 SHA，本提交仅临时候选，待前置通过再整合并完整复验。无新增文件、依赖或产品规则变更。U10 未关闭、不进入 U11、不合并、不发布、不重评。

U10-C2 月光街及委托目标绑定候选（2026-12-02）：续临时 C1 分支 e333fc0，父验收 37b8d10 三项通过、Gameplay 查询仍运行，不推进 PR 当前 SHA。WorldCommand 明确绑定每日交易 expectedDay 或委托 due/cores/reward；使用原 transactWorkshopSave 锁内核查，过期拒写，领域不可用 blocked 与无 Web Locks unavailable 分开。工坊 React 委托按钮、Pixi 静态/动画人物点击与委托所/仓库共享 contractTarget/matchesContractTarget；不按 status 强制身份相等，现有 reducer 检查 offered/active、期限、资源，合法同目标连续付费采购保留。月光街移除按日重建 Action 的 key，使排队反馈不丢失。复用纯 reducer，不增账本/存档字段。更新既有测试：旧日排队购买必须 stale，重发成功；旧高额不能升级新订单；接受去重、合法重复采购与过期拒写、缺锁拒写。待双真实标签场景与同 SHA 四项 CI，未本地运行。完全相同目标重建 ABA 尚不能识别，不宣称解决；设备、通知、恢复仍待。U10 未验收，不合并发布或进入 U11。

2026-12-02 · U10-C1 轮班及正常重置候选：父基线 [37b8d10](https://github.com/kunlong-luo/monster-apartment/commit/37b8d1070f41c8ab48fd360386bee46666d683cf) [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46845869103)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46845869172)、[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46845869275) success，[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46845869394) 查询仍运行；为避免取消回归，必要时暂存临时候选分支，不修改当前 PR 验收 SHA。WorkshopAction shift 必须携带 expectedDay，由真实按钮渲染日期捕获；锁内不匹配直接拒绝，既有 runShift 保持。reset 必须携带确认前展示原始 expectedRaw，锁内原字节不符拒绝，要求重新确认，不以锁后最新值替代原授权。保留现有损坏档恢复 CAS 与正常确认流程，不新增持久字段/账本/依赖。现有 e2e 增双端实际工坊按钮/锁争用：两旧日 shift 只结算一次，排在 peer shift 后的 reset 不覆盖，合法新日 shift、关闭刷新全主档一致；未本地执行、未声称新增测试通过。继续父 SHA 四项门禁，失败则优先修复并重新基准化 C1。待月光街/高额/特别委托目标、设备操作、通知顺序、恢复/备份补偿、全仓审计；不合并、不发布、不进入 U11、不重评。

2026-12-02 · U10 手机双标签验收阻塞修复候选：[1c18bff](https://github.com/kunlong-luo/monster-apartment/commit/1c18bff78ee40d5c70903f6bc8dfce0891a6a282) [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46840018195)（63文件/309 Vitest，编译/静态导出通过）、[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46840018381)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46840018387) success；[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46840018236/job/143317951161) 219项/215 passed/3 skipped/1 failed/0 flaky，唯一失败 390px 双工坊自动测试，首轮 read 行772、重试 barrier 行791 耗尽120秒总时限，无经营断言不符证据。此前三个人物 flaky 与桌面自动场景本 SHA 已通过。确切调度根因未证实。将两视口的长测试拆成两独立场景：双真实工坊页四种明确开关，前台依次操作但同一真实 Web Lock 下必须同时有两个 pending，锁释放后有界队列排空、双 UI 与完整主档校验；工坊+月光街真实运行标签固定 Date，实际30秒产出/4分钟委托/奖励及库存守恒，新增运行中关闭 peer 后接力30秒，暂停刷新和手动轮班。保持120秒每用例、无放宽门禁/重试/跳过/伪结算，不修改产品运行逻辑。新 SHA 同四项 CI 待验；未本地执行。同步前两次 [跨日审计](https://github.com/kunlong-luo/monster-apartment/pull/65#issuecomment-7339298149) 与 [恢复审计](https://github.com/kunlong-luo/monster-apartment/pull/65#issuecomment-7339491168)：待轮班/每日采购/居民绑定日期、委托目标绑定、失效反馈；Pixi 历史 storage 载荷改为最新主档重读去重、统一恢复监听、IDB 临时失败补偿；真实双恢复 modal、关闭持锁/等待锁、召唤 WAL 浏览器中断及全仓逐文件审计仍待。不将新测试写作通过，不进入 U11、不合并、不发布、不重评。

2026-12-02 · U10 自动接口迁移阻塞修复：[8ab4239](https://github.com/kunlong-luo/monster-apartment/commit/8ab42397e26e6ad37d4ada32fc3b98b9dc87129e) [Quality checks](https://github.com/kunlong-luo/monster-apartment/actions/runs/46839237125/job/143315292362) 与 [static-export](https://github.com/kunlong-luo/monster-apartment/actions/runs/46839237125/job/143315292021) 原始日志 TS2724（旧 toggleWorkshopAutoDelivery 导出不存在）及 dock-clearance TS7006（类型推断连带错误）；[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46839237144/job/143315471984) 模块导入 SyntaxError，未完成浏览器测试；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46839237134) success，[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46839237156) 查询仍运行、scene-art-review success。前一 [cbb2350 Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46838312645)/[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46838312757) cancelled，人物 flaky 修复尚无完整复验证据。迁移 CI 点名三份既有测试（dock-clearance 两处、production-log 与 stage-diff 各一处）到显式开启 setWorkshopAutoDelivery(world,now,true)，检查该三文件已无旧符号，不恢复兼容 toggle、不删测试、不改断言/重试/规则。本次仅测试三份和现有架构/台账两份。全仓逐文件引用审计仍未完成，未本地运行，待新 SHA 四项门禁及 0 flaky；后续优先核实累计候选，不因旧 SHA 成功或取消跳过。跨日旧操作、并发手动轮班/委托/居民、运行中关闭恢复与剩余异常仍待实施。U10 阻塞修复候选、PR Draft、不进入 U11、不合并、不发布、不重评。

2026-12-02 · U10 自动事务修复候选：[cbb2350](https://github.com/kunlong-luo/monster-apartment/commit/cbb2350ccc6156a0be68a44f6c800d836e525c97) 查询 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46838312796)/[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46838312669) success，[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46838312645)/[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46838312757) 尚运行；未完成/取消不计通过。修复旧状态 toggle 反转导致两标签同向操作相互抵消，改为 UI 捕获明确 enabled、原经营锁内重读并设置目标，重复命令成功但不写档、不重置时钟、不自动重新派工。自动履约保持独立授权；暂停生产保留授权，已排队的显式关闭履约命令可在暂停后清除授权，不能暂停时新授权。定时器锁内再次验证 hidden/disposed。更新已有纯领域测试，扩展重复开启/关闭及暂停边界；双端真实两工坊标签用 Web Locks 排队竞争四种开关，固定浏览器 Date 以精确执行真实30秒水汽与4分钟委托事件，完整主档对照、奖励与库存守恒、关闭刷新及暂停后手动轮班。仅初始化种子 day5/core2，未注入生产或交付结果。未本地执行，待新 SHA 独立四项 CI 与 0 flaky。仍缺运行中关闭恢复、跨标签手动轮班/委托接受/居民交易、写失败等全量场景与全仓逐文件审计。原存档键/字段/概率/经济规则不变；U10 候选、PR Draft、不进入 U11、不合并、不发布、不重评。

2026-12-02 · U10 验收阻塞修复候选：基线 [1d441dc](https://github.com/kunlong-luo/monster-apartment/commit/1d441dcbaad410da615fb0c4bb9669315a99167f) 同 SHA [Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46807359073/job/143208628087) 63文件/309 Vitest（gacha 18、worker story 5），[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46807359086)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46807359071) success；[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46807359226/job/143208765654) 211 passed/3 skipped/3 flaky，工作流 failure（门禁不允许 flaky）。失败证据：character-life.spec 演出测试基线只有 visited，之后才持久化 tea；1440/390 两项首次选择竞争测试基线 null，后续得到正常新建 V2 主档。定位为断言取样早于异步写入完成，修复既有测试等待真实有效主档、真实已保存 visit/tea 后采集基线；保持完整原字节不变、真实并发与失败保护断言，旧首次对话资金检查升级为完整主档字节比较。无固定 sleep、无 skip、无重试调整、不修改产品逻辑或规则。新 SHA 四项 CI 及 0 flaky 待独立复验。初步回读 workshop-auto-runtime，两个标签对相同旧状态发 toggle 会在锁内依次反转，可能抵消同一明确意图；下一步需要显式目标状态及并发测试，尚未实施。余下真实经营并发、自动生产/履约、关闭/恢复及全仓审计待完成。仅修改既有3份文件；未本地 Chromium 或人工阅图，不将修复写作通过。U10 阻塞修复候选，PR #65 Draft，不进入 U11、不合并、不发布、不重评。

2026-12-02 · U10 第三修复候选：基线 [cc55860](https://github.com/kunlong-luo/monster-apartment/commit/cc55860cb25b502cb4844b5d1095d7d666cb2003) 查询时 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46806150656)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46806150660) success；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46806150779)、[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46806150663) 尚运行，未完成/取消不计通过。修复召唤 journal 在 snapshot 读取中写入、多个标签奖励及收藏互相覆盖：复用原经营 Web Lock 保护两键 journal 恢复、抽卡、主题选择、真实进度奖励、试玩奖、打造/穿戴。render snapshot、状态查询只读，pending 阻断半结算；订阅/恢复事件在渲染外排队。奖励重新读取有效经营及 lore 进度，不依赖 UI 数值；保留原水位、一次性 marker、原概率、旧 key/格式和失败回滚。移除未见现行调用的收藏单独抽卡写入 action 及 hook 免费补给入口，保留纯领域函数，未完成全仓逐文件证明。界面 await 成功，召唤同页防重复提交，历史 ID 区分同毫秒不同累计抽次。扩展既有 Vitest 模拟串行锁/并发抽卡奖励打造/只读 pending/缺锁，保留原损坏、回滚及概率断言；双端 Chromium spec 实际两个标签争最后一票、同一试领奖励、完整两键和 journal 守恒、关闭刷新。仅种子为结算前存档，实际操作按钮和真实 Web Locks；测试未执行，不写成通过。新候选同 SHA 四项 CI、全仓逐文件审计及其他经营并发/异常（生产、轮班、自动履约、居民、委托、后台关闭、写失败）尚待核。无新增文件、目录、依赖、键或经济规则。U10 仍候选、PR Draft，不进入 U11、不合并、不发布、不重评。

2026-12-02 · U10 第二修复候选：前一 [a61f24f](https://github.com/kunlong-luo/monster-apartment/commit/a61f24f3187970bde3ccb78a96700e8fdaf5448e) 查询时 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46805481402)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46805481415) success，[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46805481458)、[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46805481404) 仍运行；继续同一 U10，未完成/取消不计通过，新 SHA 继承所有候选改动并独立四项验收。实际回读人物 store 发现 readRaw 错误回退 null 会伪装缺档，writeRaw=false 被忽略会假报成功，直接读改写缺锁，排队章节命令未携带目标序号会越级收录。所有剧情动作复用现行 workshop Web Lock、锁内读取权威有效剧情和经营进度、严格检查写结果，读失败显示不可用；保留原 lore key 与格式。两个房间 await 后反馈，章节显式目标及纯 reducer 校验，旧第一幕命令不能收录第二幕。扩展既有 Vitest 和双端真实月纱两标签不同首次选择/不同观察争锁、模拟剧情写失败原字节保护、完整经营主档不变、跨标签同步及关闭刷新；扩展实际首单完成后泉泡故事两标签收录一次。未注入经营结算结果；新断言尚未执行，无本地 Chromium 或人工截图核验。全仓逐文件审计、召唤日志恢复、收藏/装备、赠票与其他经营并发和异常覆盖仍待实施。只修改既有文件、不新增依赖、存档键或格式，不变更奖励/概率；U10 候选、PR #65 Draft，不进入 U11、不合并、不发布、不重评。

2026-12-02 · U10 第一修复候选：U09 文档基线 [e0a1091](https://github.com/kunlong-luo/monster-apartment/commit/e0a1091ef1a1ced2b65623e7f23686646223e5d4) 四项同 SHA CI success；[Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46803524206/job/143195682288) 63 文件/307 Vitest，[Desktop 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46803524199/job/143195681965) 工坊34 passed、独立实时生产1 passed、[研究场景](https://github.com/kunlong-luo/monster-apartment/actions/runs/46803524199/job/143195681645) 8 passed，[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46803524170/job/143195681416) 1 passed，[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46803524218/job/143195681692) 211 项、208 passed/3 skipped、未报告 failed/flaky。U04–09 前置满足。回读核心存档、Zustand、Dexie、自动运行、人物、召唤事务及相关测试。此次修复旧 Dexie 镜像捕获过期快照且每标签队列无法全局排序：沿用现有 DB/表/key，在同一对象仓库读写事务实际首个请求完成后读取权威 localStorage 并校验，缺失/损坏不覆盖有效备份；同日变化不依赖 day 或时间戳排序。扩展既有公寓 spec，双端两个真实街区标签在真实 Web Lock 阻塞期间点击购买，确认两请求排队且主档未变，释放后期待200→176、仅一次孢子采购、完整主档和备份一致、关闭刷新一致。仅结算前种子/锁控制，无注入结算结果。以上为待运行断言，不是通过证据；未本地运行或人工阅图，新 SHA 四项 CI 独立验收。召唤跨键日志恢复、剧情/收藏直接读改写、进度赠票并发保护尚待修复；全仓逐文件审计和剩余真实并发（自动生产/履约、轮班、居民、委托、失败/刷新/关闭、故事和召唤）仍未完成。只修改既有五份文件，不增依赖、存档键或经济规则。PR #65 保持 Draft，U10 候选，不进入 U11、不合并、不发布、不重评。

2026-12-02 · U09 专项验收通过：代码基线 [50a0c4d](https://github.com/kunlong-luo/monster-apartment/commit/50a0c4d8f292c6b5eb3847315ba8ff626f2d4027) 四项同 SHA CI 均 success。[Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594360/job/143185729741) 63 文件/307 Vitest（工坊27、自动履约14、存档事务5、召唤16、人物8），TS/Lint/审计/静态导出/Pixi 成功；[Desktop 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594341/job/143185912006) 工坊定向34 passed、真实自动生产1 passed，其余定向成功；首次 scene-art-review 143185911637 在 fonts-noto-cjk 下载时取消，未执行场景测试，仅重试该 job 后 [143192590682](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594341/job/143192590682) 8 passed（retries=0），工作流最终 success；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594376/job/143185728137) 1 passed；[Gameplay full 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594309/job/143185868554) 211 项、208 passed/3 skipped/0 failed/0 flaky，CI failOnFlakyTests 开启。回读同 SHA character-life 与 moonwork-routes 双端 1440×900/390×844 用例，无条件跳过：正式/高额和月纱接受失败原字节不变，真实手动交付普通/高额/特别委托、库存与余额、终态及下一单一致；同日高额先交付8晶核奖励215，月纱缺货扣20，132→327，下一普通逾期扣15至312，月纱不重复扣罚；真实首单前剧情锁定、失败写入不发奖励，成功后票数4→5、水位2、刷新不重复发放、人物故事只收录一次且不改变经营档。自动履约显式开关、缺货等待、真实采购后成功一次、写失败/刷新保护保留。完整日志为 dot reporter，不逐项输出测试名和交易值；证据为同 SHA 无跳过断言与完整回归，不是人工流水。复核三个独立条件跳过：授权4K、R09 性能、WebGL，非 U09；未重新逐份扫描其余未改 spec。运行源码字面专项固定 b072bec 的175份/0读取失败，后续运行 diff 为现行 validWorkshop 报告校验，无新账本、键、引擎、依赖。月纱终态与正式完成计数职责分离，人物和召唤按真实正式进度及领取记录，不引入兑换。截图归档 [桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594341/artifacts/15567250237)、[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594341/artifacts/15567626625)、[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594376/artifacts/15565199242)、[玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/46800594309/artifacts/15567506841)，未解包人工阅图、未本地执行；非任意动态拼接形式证明。AVIF/Turbopack 警告、既有 hydration 输出与 DPR2 欠账不因此关闭。b072bec 两项取消不计通过，已由本候选完整复验取代。U09 专项通过，仅更新两份既有文档，新文档 SHA CI 独立核验。下一唯一任务 U10 多标签事务（先验收已有候选，实际并发不丢更新、不重复结算；U12 恢复/U14 全局双端/U15 发布门禁保留）。PR #65 保持 Draft，main 仍 9e683cf，不合并、不发布、不重评。

U09 全量运行源码字面专项与补充候选：固定 b072bec 完整 Git 树 841 条、app/src/engine/src 175 份 TS/TSX/JS/CSS/JSON 分批逐份读取，0 读取失败；按 patron/completed/failed/acceptPremiumOrder/acceptPatronCommission/claimProgressTickets/runShift/settleWorkshopDay/SAVE_KEY/委托/交付/履约等明确标识扫描并回读命中，未发现第二套经营委托引擎。工坊手动/自动共用结算，正式累计完成数为人物剧情和召唤进度来源，居民交易与特别委托终态独立于正式计数，保留既有规则。发现手动报告 last 未被校验，损坏报告可能产生虚假交付/里程碑或渲染异常；复用 validWorkshop 校验报告结构、计数矛盾及里程碑，保留原本无报告旧档容忍，不新增字段或写入路径。扩展既有事务单测验证原字节保护，双端真实高额/月纱同日缺货、优先结算、终态、后续正式逾期及刷新断言。b072bec 查询时 Quality/Pixel 成功、Desktop/Gameplay 运行中；新 SHA 四项独立核验。非任意动态拼接形式证明，未本地运行或人工阅图；U09 仍修复候选，不启动 U10、不合并、不发布、不重评。

U09 补充修复候选：e73d925 四项同 SHA CI 成功（Quality 63 文件/306 Vitest；Gameplay full 205 passed/3 skipped，Desktop 工坊定向 34 passed、研究 8 passed；Pixel 成功）。现有角色支线 E2E 曾在浏览器外预结算首单，改成双端浏览器真实手动轮班：先确认剧情/召唤券锁定，注入一次经营写失败并验证原字节、剧情与票数不变，再真实成功交付，检查首单剧情收录及召唤券 4→5、重复刷新不加票。扩展双端既有高额/月纱接受操作失败保护后刷新重试；委托所展示真实累计逾期数。测试种子为真实引擎生成的结算前状态，不直接写入成功结果。新 SHA 尚须独立四项 CI，未本地执行/人工阅图；全仓动态及字面审计尚未完结。未修改经营结算规则、存档键、独立人物事务或依赖，U09 仍候选，不进入 U10、不合并、不发布、不重评。

U09 修复候选：以 f1219a9（U08 验收文档 SHA，四项 CI 均 success）为基线，回读现行 workshop-engine、workshop-production、workshop-model、委托所/工坊委托面板/仓库及现有双端交易与自动履约测试。手动/自动共用 settleWorkshopDay，正式订单优先，自动履约缺任一到期库存则不推进。发现已结算月纱卡仍用实时仓库库存表示已交付进度，且 validWorkshop 接受非正数正式订单期限/奖励；修正终态展示及损坏字段校验，不更改正常订单、奖励规则、保存键或事务。扩展既有 Vitest（同日高额优先、月纱失败、下一订单、不可重复领取）及双端既有真实交易 E2E（奖励、下一单、已交付状态、跨页和刷新）。新候选须独立核对四项 CI；本轮未执行本地浏览器、未穷尽运行源码/人物奖励关联审计，U09 仍候选，不进入 U10，不合并、不发布、不重评。

2026-11-29 · U08 专项验收通过：代码基线 [241131b](https://github.com/kunlong-luo/monster-apartment/commit/241131bc6812270fd1d538110de8c3cce1c42c1f) 的四项 PR CI 全部 success。[Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46215361794/job/141198118926) 63 文件/304 Vitest、stage-diff 11 项、91 组件样式可达/0 review-unreachable；静态导出与 Pixi 作业成功。[Desktop 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46215361699/job/141198118612) 工坊定向 34 passed，其他桌面/手机及研究场景作业成功；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46215361723) 成功。[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46215361746/job/141198118751) 205 passed/3 skipped/0 failed/0 flaky。CI failOnFlakyTests 开启，dot reporter 未逐项打印交易数值；回读同 SHA moonwork-routes 两组双端 1440×900/390×844 无条件跳过用例：真实 UI 市集孢子采购失败原档不变、成功 +3，仓库两次晶核采购 8→10、余额不足拒绝；普通轮班水汽+2−1、孢子+2−2、晶核10+2−3=9，交付一次。另一组居民交付15→14、当天互斥及重复按钮禁用、接受高额和月纱委托不预扣、轮班14+2−8−5=3、水汽5+2−1+3=9、孢子3+2−2=3，熔炉暂存0；订单/仓库/街区/大厅/公寓显示3、刷新原档一致，结束后拒绝临时采购。gothic-apartment 损坏档七路由晶核不可用、工坊控制台与假设备暂存不渲染、原字节保护。证据来自 CI 执行同 SHA 的真实浏览器断言，不是人工交易流水；3 项 skip 未在本轮重新逐份归因。上一 7376bde 的 175 份运行源码样式逐份字面专项 0 读取失败，后续 diff 只删除旧召唤补给及独占图标、更新现有文档，未新增经营读写路径；本轮 compare 自 U07 文档基线共4提交、11份现有文件修改、0新增文件/依赖。现行晶核仓库、设备水汽/孢子暂存、累计生产历史和人物收藏资源职责区分；保持唯一存档与事务，不改领域经济。截图归档 [桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/46215361699/artifacts/15291633611)、[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/46215361699/artifacts/15291279543)、[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/46215361723/artifacts/15291557859)、[玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/46215361746/artifacts/15292006681)，未解包人工阅图；字面审计不保证任意动态拼接，U10 并发/U12 恢复/U14 全局双端/U15 发布门禁保留，既有 DPR2 欠账不因此关闭。df5a070 的两项失败由后续独立全绿复验取代。U08 专项通过，本次仅更新现有架构/风险台账，新文档 SHA 独立核验。下一唯一任务 U09 共享委托（已有候选先验收，实际普通/高额/月纱交付后各页进度、期限、奖励与库存一致）；PR #65 保持 Draft，main 仍 9e683cf，不合并、不发布、不重评。

2026-11-29 · U08 全量库存字面审计与清理候选：代码基线 [7376bde](https://github.com/kunlong-luo/monster-apartment/commit/7376bded1b6c134f2026ffbb244b9121e4237337) 四项 CI 均 success：[Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46213026122)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46213026171)、[Desktop 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46213026159/job/141190750221) 工坊布局/肖像回退 34 passed、[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46213026096/job/141190750140) 205 passed/3 skipped/0 failed/0 flaky。回读双端 moonwork-routes 两个无 skip 库存/采购/履约用例及损坏档用例，CI dot 日志不逐项输出数值；非人工交易。完整 Git 树按固定 SHA 对 app/src/engine/src 175 份 TS/TSX/JS/CSS/JSON 分批逐份读取，0 读取失败，按 warehouse、stored、inventory、晶核/水汽/孢子、localStorage、produced、newWorkshop、SAVE_KEY 字面匹配，结合现行引擎、Zustand、事务、备份、各场景 HUD、控制台和人物域回读。发现旧 CurrencyReplenishModal 免费血晶/月光石补给文案错误暗示经营库存转换；现行 GothicSummonScreen 已使用真实资源来源弹窗、没有导入该组件，main→候选 compare 无新增引用；默认分支索引搜索未返回结果，非穷尽动态引用证明。删除旧弹窗及独占图标导入，不改变经济、召唤、装备、存档、资源或依赖。新候选同 SHA 四项 CI 待验收，U08 仍候选；未本地执行或人工阅图，保留 U10/U12/U14/U15 独立门禁。不进入 U09、不合并、不发布、不重评。

2026-11-28 · U07 专项验收通过：代码基线 [0d391d9](https://github.com/kunlong-luo/monster-apartment/commit/0d391d946e31e9b9594eca47340f2d57ee5d5486) 的四项 workflow head_sha 一致、attempt 1、success。[Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46111873054/job/140876974013) 63 文件/303 Vitest（自动履约 14、日志 10、stage-diff 10），设计、TS、Lint、91/91 组件样式可达、577 文本旧住房专项/0 旧执行路径违规，静态导出/Pixi 构建通过。[Desktop 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46111873055/job/140876974074) 定向 --retries=0，包括真实物理自动生产且不推进日期 1 passed、34 项工坊布局、双端导航/HUD/房间/图鉴及截图；[研究场景](https://github.com/kunlong-luo/monster-apartment/actions/runs/46111873055/job/140876974289) 8 passed；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46111873065/job/140876974146) 1 passed。[Gameplay full 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46111873089/job/140877052245) 实际运行 206 项，203 passed/3 skipped/0 failed/0 flaky，CI failOnFlakyTests 启用。最新 SHA 34 份 e2e spec 逐份复核，三个条件 skip 为独立授权 4K、R09 性能、WebGL 诊断，不含 U07。回读同 SHA 双端 1440×900/390×844 moonwork-routes：手动真实轮班第 6→7 天、失败购买日期不变、跨七路由/刷新；自动履约显式开启、缺货第 6 天/132 星币/2 晶核不变、真实市集购 1 晶核后 95 星币、模拟保存失败原字节不变、刷新恢复后第 7 天/190 星币/0 晶核/完成单 2、重复通知不重复奖励、关闭履约与暂停后日期稳定。moonwork-next-workshop PC 用例实际手动第 1→2 日、自动履约第 3→4 日不重播旧 last（电影式公告/产出、Pixi phase），另有自动物理生产不推进日期；gothic-apartment 损坏档日期不可用、原字节保护。测试仅加速调度时间戳、不直接写结算结果；完整日志为 dot reporter，未逐项输出日期/交易值，证据来自同 SHA 无跳过断言与完整回归。前序 841 条完整 Git 树/175 份运行源码样式字面扫描与后续表现层修复详见下方记录；本轮 compare 确认自 U06 文档基线只修改 13 份现有文件，无新增文件/依赖、未改领域结算或存档键。前一 6fe5187 Quality 失败、Gameplay cancelled 不计通过，已由本 SHA 独立复验取代。未本地运行或人工阅图，非字面动态拼接非穷尽证明，DPR2 大厅像素欠账仍在；不替代 U10 并发、U12 恢复、U14 全局双端及 U15 发布验收。U07 专项通过，仅更新既有架构与风险台账，新文档 SHA CI 独立核验。下一唯一项 U08（共享库存，已有候选先验收；晶核实际生产、采购、委托/访客消耗、跨场景及刷新一致，发现问题最小修复）。PR #65 保持 Draft，不合并、不发布、不重评。

2026-11-28 · U07 第四次修复候选：基线 [6fe5187](https://github.com/kunlong-luo/monster-apartment/commit/6fe51870c7ff20d56d54a2b4b6332866b009c635) 的 [Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46110879504/job/140873910702) 确认 TS 通过，Lint 在 workshop-cinematic-stage.tsx:125 报 react-hooks/set-state-in-effect（1 error/0 warnings），Vitest 等后续 checks 未执行；静态导出与 Pixi job 成功。[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46110879501)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46110879611) 成功，[Gameplay](https://github.com/kunlong-luo/monster-apartment/actions/runs/46110879515) 查询时仍运行。改用受前后输入快照身份比较保护的 React render-time state adjustment，不在 effect 中同步 setState，不关闭 Lint 规则、不删测试；保留共享单日手动判定及原动画清理。仅改电影式表现及现有两份文档，不改领域规则/存档/资源/依赖。未本地运行测试；新 SHA 独立验收，U07 不关闭、不进入 U08、不合并不发布不重评。

2026-11-28 · U07 全仓日期专项与第三次修复候选：基线 [eabc5ab](https://github.com/kunlong-luo/monster-apartment/commit/eabc5abd91cf859f9dc0ee9559a874ef49eca247) 四项实际 workflow success：[Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46106831792/job/140861354511) 63 文件/302 Vitest（日志测试 10 项）、设计/TS/Lint/组件及路径审计通过，静态导出与 Pixi 构建成功；[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46106831771/job/140861430655) 各双端专项及独立自动生产 --retries=0 通过；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46106831846)、[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/46106831763/job/140861421680) 202 passed/3 skipped（dot reporter，不逐项输出交易数值），四工作流全部成功。全量未截断 Git 树 841 条，逐份读取 app/src/engine/src 共 175 份 TS/TSX/JS/CSS/JSON，按 day/days、setInterval、Date.now、nextContractAt、旧键及中文日期标识扫描，0 读取失败。区分实际日期、委托期限、市集每日标签、动画/发布时间、剧情文案和 Dexie 备份元数据；并非任意动态拼接的形式证明。发现 Pixi 与电影式工坊均以日期增长加 last 推断手动产出，自动履约会保留旧报告并误播；电影式章节也有初始化假日期。以既有 stage-diff 表现模块统一观察到的单日手动转移判定，排除自动生产/自动履约、初次挂载和跨日跳变；电影式未就绪日期用不可用标记。新增真实引擎与 PC 浏览器手动后连续自动履约不重播的测试（加速现有时间戳，不写日期、库存或结果），待新 SHA 运行。不改经济、存档、引擎时间规则或资源，无新增文件、目录、依赖；截图未人工阅图，旧 DPR2 欠账仍在。U07 保持修复候选，不进入 U08，不合并不发布不重评。

2026-11-28 · U07 补充修复候选：回读 [43fe697](https://github.com/kunlong-luo/monster-apartment/commit/43fe697156809f4a0a689bc77a6807476a576074) 后发现生产日志以当前 `day-1` 推断历史手动轮班日期；自动履约推进仍保留 last，导致旧记录日期随当前时钟改变。改用真实来源标签“手动轮班”，诊断明确“上一班”，不新增存档字段；既有日志单测更新日期语义并补真实引擎自动履约推进时手动报告及日志不变断言。原 U07 候选四项 CI 查询时仍运行，不视为通过。已尝试本地 Git 连接但 github.com 无法解析，连接器批量全仓读取触及调用上限；尚未完成全仓审计、本地构建或浏览器复验，下一候选 SHA 四项 CI 独立核验。U07 未通过，不进入 U08。

2026-11-28 · U07 修复候选：基线 [9656787](https://github.com/kunlong-luo/monster-apartment/commit/9656787df1dd9e4989025eca0478200fe6b4029c) 的 Quality 与 Pixel 查询成功，Desktop/Gameplay 查询时运行中；U04–U06 既有验收记录保留，前序最新 SHA 四项仍需核对。回读共享 Zustand、锁事务、物理自动生产、履约、手动轮班及七路由相关展示，确认工坊 HUD 仍会以准备模型显示虚假第 1 天；改用有效快照，并在无有效快照时不展示委托剩余日/轮班报告，台词提示不可用。扩展现有 E2E：双端手动第 6→7 天、失败采购日期不变、七场景/刷新；新增双端真实 UI 自动履约开关、缺货等待、实际市集采购、自动结算写入失败原字节不变、重载后第 6→7 天/普通单奖励一次、关闭履约与重复事件保护。仅加速保存的自动履约时间戳，不写入日期或奖励；这些是待运行断言而非已通过结果。损坏档增加日期和工坊期限保护。无本地 clone/依赖执行/浏览器，未完成全仓动态扫描、自动履约双端及同 SHA 四项 CI 验收；不进入 U08，不改引擎规则、存档键、星币、资源、依赖或路由，不新增文件。PR #65 保持 Draft、不合并、不发布、不重评。

2026-11-28 · U06 专项验收通过：候选 [231f000](https://github.com/kunlong-luo/monster-apartment/commit/231f00060d30e68820a8fe690b87b90f9428e261) 的四项 workflow head_sha 一致、attempt 1、success。[Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46006834610/job/140531995314) 确认设计、TypeScript、Lint、63 文件/301 Vitest、329 审计文件/91 组件样式全部可达、0 未解析/非字面导入、577 文本旧住房专项（runtime 1 只读旧键、tests 3、docs 19、css/tooling/internal 0）、0 旧执行路径违规；静态导出与 Pixi 作业通过。[完整玩法原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46006834655/job/140531995516) 实际执行 203 项，200 passed、3 skipped、0 flaky、0 failed，CI failOnFlakyTests 生效。回读同 SHA e2e/moonwork-routes.spec.ts 双端 1440×900/390×844 两个无 skip 测试：真实 UI 采购写入失败 132 原字节不变；市集孢子 132→108，库存设备增加 3；仓库两次采购各扣 42，108→66→24，晶核 8→10，余额不足拒绝再购；工坊真实轮班交付 3 晶核并奖励 95，24→119，完成单数变 2；大厅、公寓、街区、仓库回读均 119，刷新与返回大厅存档仍 119。公寓损坏档测试覆盖大厅、公寓、街区、仓库、委托、工坊显示不可用及原字节保护；损坏样本通过 init script 在各页注入，不能替代 U12 独立恢复/外部破坏场景。完整日志用 dot reporter，不逐项输出测试名和余额；交易证据由同 SHA 的无跳过源码断言与 203 项完整回归结果共同支持，不是另采人工交易流水。34 份 spec 逐份检查显式 skip：4K 授权原图、R09 性能及 R09.5 WebGL 三个条件跳过，均非 U06。对完整未截断 841 条 Git 树中 app/src/engine/src 的 175 份 TS/TSX/JS/CSS/JSON 文件逐份按 coins、星币、star coin、旧/现行存档键和 newWorkshop 字面扫描；回读现行事务锁、Zustand、Pixi 工作快照、自动运行及 Dexie 恢复副本，未发现平行经营账本。该专项不是任意动态拼接或所有历史文档内容的形式证明；现有工坊内部初始模型仅作运行准备/显式重置，HUD 不回退余额，写入须通过有效快照和锁；完整并发与恢复门槛仍归 U10/U12。 [桌面/手机](https://github.com/kunlong-luo/monster-apartment/actions/runs/46006834620)、[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/46006834614) 通过，实际截图归档 [桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/46006834620/artifacts/15200669731)、[研究](https://github.com/kunlong-luo/monster-apartment/actions/runs/46006834620/artifacts/15200843679)、[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/46006834614/artifacts/15200903502)、[玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/46006834655/artifacts/15202173648)；未解包人工阅图，既有大厅 DPR2 像素欠账仍在。不重复修改生产代码；本次仅提交现有台账/架构验收记录，文档新 SHA CI 独立核验。当前 U06 专项通过，下一唯一任务 U07（共享日期：无独立旧时钟，真实手动轮班及独立自动履约推进，跨页、刷新和异常保护；先核验最新候选与 CI，不重复开发）。U08–U16 不提前执行；PR #65 继续 Draft，不合并、不发布、不重评。

2026-11-27 · U06 修复候选：基线 [9e47376](https://github.com/kunlong-luo/monster-apartment/commit/9e473768511559897ba522ef0b1e1a4eb2ed3020) 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46001448862)、[Desktop](https://github.com/kunlong-luo/monster-apartment/actions/runs/46001448846)、[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46001448757)、[Gameplay full](https://github.com/kunlong-luo/monster-apartment/actions/runs/46001448974/job/140513826060) 均成功，原始日志为 63 文件/301 Vitest、198 passed/3 skipped；U04/U05 前置满足。回读现行共享 Zustand、锁定事务、领域 reducer、五场景余额展示与现有交易测试；发现大厅使用未持久化 newWorkshop() 回退显示初始余额/委托奖励、工坊 HUD 也回退初始余额。大厅改用现有 ensureWorkshopWorld 安全初始化，未取得有效共享存档不显示虚假余额/奖励；工坊 HUD 显示实际存档余额或不可用标记，恢复流程不变。扩展既有浏览器 spec：双端 1440×900/390×844 购买失败原字节不变、132→108→66→24（不足禁止采购）→119（真实普通委托奖励 95、实际晶核消耗），五场景同步/刷新/返回，以及损坏记录各场景不伪造余额、不覆盖。新增断言为待运行的预期值，不是已通过的交易证据。未在本地 clone 或运行浏览器（网络不可用），全仓动态引用审计未穷尽；新 SHA 四项 CI 和双端真实交易日志待核，不标 U06 通过，不进入 U07。保留原引擎、存档键、规则、资源、路由与既有恢复逻辑；不新增依赖或文件，PR #65 保持 Draft，不合并、不发布、不重评。

2026-11-27 · U05 验收收口：候选 [e088d41](https://github.com/kunlong-luo/monster-apartment/commit/e088d4117658772ae3250e71c665409730e7e4ef) 四项同 SHA workflow 均成功。[Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45977729568/job/140433580390) 确认 63 个 Vitest 文件/301 项通过，329 审计文件、91/91 组件及样式可达、0 未解析本地引用/非字面导入，577 跟踪文本、退役 CSS 引用文件 0、退役住房及旧引擎路径违规均 0；设计、TypeScript、Lint、静态导出和 Pixi 作业通过。[桌面原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45977729740/job/140433749165) 定向用例 --retries=0：公寓 HUD、月纱直链/Back、手机四门选择器各 1 passed；人物房间观景及审稿隔离 4 passed；导航/弹窗、四场景 smoke、图鉴/房间定向均成功。现有 E2E 明确使用 1440×900 和 390×844，检查 HUD 与房门可见、边界、实际入口、研究隔离，并在真实 Chromium 截图。独立 [研究场景作业](https://github.com/kunlong-luo/monster-apartment/actions/runs/45977729740/job/140433749791) 8 passed；[像素工作流](https://github.com/kunlong-luo/monster-apartment/actions/runs/45977729553) 成功。[完整玩法日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45977729665/job/140433730958) 198 passed、3 skipped、0 flaky、0 failed，CI failOnFlakyTests 已启用。截图 ZIP 已归档：[桌面/手机](https://github.com/kunlong-luo/monster-apartment/actions/runs/45977729740/artifacts/15188337398)、[研究场景](https://github.com/kunlong-luo/monster-apartment/actions/runs/45977729740/artifacts/15188610259)、[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/45977729553/artifacts/15188625059)。未解包人工阅图，3 项跳过未逐项归因；已知大厅 PC DPR2 像素欠账仍存在（1672×941，coverScale 1.913，underResolved=true），不因此晋级原画或评产品分。前序文档 SHA c25d9f1 的桌面/玩法为 cancelled，Quality/Pixel 成功；不计作通过，已由 e088d41 独立完整复验取代。U05 专项自动验收通过，不代替 U14 全局双端验收或 U15 发布回归；动态拼接与所有 CSS 级联不作穷尽证明。仅更新现有架构与台账，不重复改生产代码。新文档 SHA CI 独立核验。下一唯一任务 U06（共享星币，已有候选，不重复实现）：先核对最新候选及前置，验证大厅/公寓/工坊/月光街/仓库真实交易前后一致，发现缺口再最小修复；不提前执行 U07–U16。PR #65 保持 Draft，不合并、不发布、不重评。

2026-11-27 · U05 代码候选：基于 `c25d9f1`（U04 原代码 SHA `bf806e0` 已验收）；逐一核对 19 份 CSS、现行公寓/房门/研究组件、main 已退役抽屉与旧房门实现及相关 E2E，删除四份目标 CSS 中旧抽屉、旧告警/救援、旧反馈、旧装载、旧居民/按压状态和其专属动画，收窄共享选择器及修正过时注释。保留当前四人房门、共享故事、绘景、研究模式、有效焦点和减弱动效；未改运行 TS/TSX、资源、存档、路由、数值或测试。现有 `audit:engine-paths` 从 U05 延后报告改为退役表现标识门禁（历史文档可引用），候选 CI 将执行全仓跟踪文本检查；无法在本地 clone/安装/运行浏览器，不能宣称本轮全仓动态覆盖或视觉已验收。保留有效的真实行为测试，不为通过而删测试。仅候选，待同 SHA Quality、Desktop、Pixel、Gameplay full 及双端证据；U05 未通过前不进入 U06。PR #65 保持 Draft，不合并、不发布、不重评。

2026-11-27 · U04 验收收口：候选 [bf806e0](https://github.com/kunlong-luo/monster-apartment/commit/bf806e0770777ed5b28b37170e9e67864c2cef8f) 四项同 SHA workflow 均成功。[Quality checks 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45953564313/job/140354748866) 确认 TypeScript、Lint、63 文件/301 Vitest、组件审计 329 文件/91 组件及样式全部可达、0 未解析本地引用和未知动态导入、0 旧引擎路径及住房专项违规；静态导出和 Pixi job 成功。住房专项实际扫描 577 个跟踪文本，报告 runtime 1（公寓只读原始键声明）、tests 3（保护/回归）、docs 19、tooling/internal 0，另有四份 U05 CSS：gothic-apartment.css 21/33/34/46；gothic-desktop-ui.css 204/209/210/215/218；gothic-polish.css 112/113/116/118/119/158；gothic-red-gold.css 80/89/93/99（均为 bf806e0 行号，U05 重新核对）。[完整玩法原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45953564371/job/140354851637) 198 passed、3 skipped、0 flaky、0 failed；[桌面原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45953564302/job/140354887612) 月纱直链 --retries=0 通过、图鉴/房间四项定向回归通过，手机/研究场景相关步骤成功；[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/45953564292) 成功。U04 通过；U13 前置现已满足，按既有专项与本轮回归同步为通过，不重复实施。3 跳过项未逐项归因，未人工阅图，已知名称文本门禁不证明任意字符串拼接或所有 CSS 覆盖，相关视觉及发布门禁仍独立。仅提交验收文档，不改生产代码；文档新 SHA 的 CI 另查，不以 bf806e0 结果冒充新 SHA。下一唯一任务 U05：在新会话核验最新候选和前置后，逐选择器清理四份 CSS 的死规则，保留活跃场景与研究样式。每个原子任务验收、更新台账及 PR 后生成下一会话完整研发命令；当前任务未验收不得切换。由用户开启新会话，不宣称后台跨会话执行。PR #65 保持 Draft，不合并、不发布；历史综合评分不变，R14 产品未评。

2026-11-27 · U04 残留引用清理候选：基线 [c318085](https://github.com/kunlong-luo/monster-apartment/commit/c3180858370857f62463268780a25a10d62c8da0) 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45953008719) 三个 job 成功，63 文件、301 Vitest、329 审计文件、91/91 组件样式可达、0 不可达/未解析/未知动态导入、0 旧引擎路径违规；[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/45953008690) 成功，核查时桌面与完整玩法仍运行。前序 dbf7d52 的 U13 专项复验为 198 passed、3 skipped、0 flaky；U01–03 回读欢迎页、存档保护测试、导航及最新类型检查。完整 Git 树 841 条（未截断），PR 已删除 cozy-engine、cozy-save-transaction、gothic-room-drawer 及两份旧单测；不重复删除。此次删除共享 GothicResourcePill 中已退出玩家路径的幸福度/入住图标分支，不动有效资源、经营规则或存档。现有 audit:engine-paths 增加 Git 跟踪文本的旧住房文件/符号/旧键检查及历史/测试/U05 CSS 分类报告，允许公寓现有只读原始键声明，不扩大兼容层。已确认 gothic-apartment.css、gothic-red-gold.css 存在 ga-room-drawer/ga-warning 定义，U05 再逐条核查，保留场景/研究 CSS 和原画。修正现行架构旧技术债。未能在本地检出仓库运行依赖工具，使用新候选 CI 完成实际全仓检查；新 SHA 尚未验证，不将旧 CI 冒充本轮验收。审计为已知路径/符号的文本门禁，不能证明任意动态拼接或 CSS 覆盖；新 CI 报告与必要浏览器回归待核。U04 保持候选，U05 不开始；PR #65 保持 Draft，不合并、不发布、不重评产品。

2026-11-27 · U13 失败复验结论：候选 [dbf7d52](https://github.com/kunlong-luo/monster-apartment/commit/dbf7d521f61748d1826449da9bfa2c2805985963) 的四项 PR workflow 均核对 head_sha 一致、attempt 1、success。[完整玩法原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45935518799/job/140297714131) 为 198 passed、3 skipped、0 flaky、0 failed；[桌面专项日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45935518839/job/140297714596) 中月纱深链接以 --retries=0 首次通过（1 passed），人物图鉴的房间入口/历史回退等四项定向测试通过，桌面与手机相关步骤通过。[Quality 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45935518778/job/140297714323) 为 63 文件、301 Vitest 通过、0 不可达模块、0 未解析本地引用；静态导出及 Pixi 作业成功。[像素工作流](https://github.com/kunlong-luo/monster-apartment/actions/runs/45935518770) 成功。回读 playwright.config.ts、e2e/gothic-apartment.spec.ts 和 e2e/character-collection.spec.ts：CI failOnFlakyTests 生效，月纱仍保留真实焦点、共享余额、外部 History、Back、关闭及审稿参数断言；公寓四门链接和人物图鉴泉泡/青枝/炽角实际打开覆盖保留。本次消除 U13 已观察到的 flaky 验收阻塞，不声称已经独立复现生产根因或证明永不 flaky；3 项跳过未逐项归因，截图未人工审阅。U13 专项证据通过，但 U04 前置尚未穷尽残留引用，队列暂记候选；U15 回到待办，U14 前置尚未完成。完整 Git 树未截断且已退役住房文件名未见匹配，但未逐文件扫描动态引用，不代替 U04。仅提交本台账的验收记录，不为重复实现修改生产代码或测试，不恢复旧住房、不新增目录/依赖。该证据绑定 dbf7d52，文档新 SHA 的 CI 另核。PR #65 继续 Draft，不合并不发布；下一唯一任务 U04（先确认 U01–03 证据，再完成残余引用审计和必要清理），不提前进入 U05 或新功能。历史73/100不变，新产品未评分。

2026-11-27 · U13 验收阻塞修复候选：PR [#65](https://github.com/kunlong-luo/monster-apartment/pull/65) 在 [00a08d0](https://github.com/kunlong-luo/monster-apartment/commit/00a08d032848fc99f558bcc7b335469ed7affd20) 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931982731)、[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931982729)、[像素](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931982726) 均成功，63 个 Vitest 文件、301 项通过，组件审计 0 不可达、0 未解析。[完整玩法原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/45931982721/job/140286457501) 实为 197 passed、1 flaky、3 skipped；月纱直链测试第 93 行首次执行在外部 pushState 后仍存在私人房间，重试通过，不视为 U13/U15 验收。怀疑 SSR 可见早于客户端 History API 桥接就绪，尚未独立复现根因。本轮在现有 E2E 中等待弹窗真实焦点和共享经营余额加载后才调用 History API，增加 URL 断言，保留原有关闭、后退、查询参数及其他测试断言；Playwright CI 启用 failOnFlakyTests，保留重试诊断但不允许绿色掩盖 flaky。未修改生产路由、存档、经济、资源或依赖。本修复 SHA 尚无新浏览器验证；下一唯一项：核对同 SHA CI 与原始日志，确认 U13 无 flaky 后返回 U04 残留引用，U05–U16 按前置顺序推进。PR 保持 Draft，不合并，不发布。全仓引用仍未穷尽。main [9e683cf](https://github.com/kunlong-luo/monster-apartment/commit/9e683cfc56e62c05a96a37574df4311b1b53b580) 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45809152014) 和 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45809315642) 已成功；未重新评分。


用户明确要求不再保留两套游戏。公寓候选不再启动 Cozy V1 两秒时钟、租金、房屋建造/装饰/搬迁/救援经济，直接订阅现行工坊 Zustand/同一持久化快照的天数、星币、晶核和已交付单数；四个正式人物房间真实入口与月纱剧情保留。六门研究原图仅作独立几何命中检查，不再调用旧住房游戏。旧原始 localStorage 记录不写、不删、不兑换，提供只读导出；当前未设兑换比例，旧住房资产不再可玩，不能称旧资产已迁移。角色剧情/收藏专项存档不是另一套经营余额，仍保留，后续合并需完整事务与迁移设计。

本候选未运行浏览器或 CI；不能合并/发行，需核对全部引用、同步旧功能测试到统一产品合同、验证跨页及跨标签页同一经济、旧原始字节保持、四房实际入口、研究工具隔离及原有存档恢复。只在这些验收通过后称经营统一上线。不新增依赖或路由，不另建文档。候选删除旧住房引擎、事务写入器、房屋操作抽屉及仅验证已退役规则的两份单测；替换旧住房 E2E 为共享经济、跨标签页、存档保护、四房可达及研究隔离，保留其他经营与剧情回归。全仓引用枚举因接口批量限制未完成，不能声称零残留。下一项：核验完整 Quality、桌面/手机与完整玩法，修复任何残留引用、文档链接及测试问题，再合并。

## R14.0 / R14.1-A · 产品重制与月纱首局衔接（同一候选）

用户确认重新设计产品，现行路线和评分见 [PRODUCT](../../PRODUCT.md#r14-产品重制路线现行方向)。以 [9e683cf](https://github.com/kunlong-luo/monster-apartment/commit/9e683cfc56e62c05a96a37574df4311b1b53b580) 为本轮候选基线；当前提交状态接口未返回检查项，不能确认本基线最新 Pages/完整浏览器结果。暂停没有真实缺陷的目录/文档治理与批量内容扩张；R13 未解决的发布阻塞、美术人审、分支保护、布局问题仍保留，不直接关闭。

复现（源码）：大厅 GothicLobby 的月纱交谈只区分特别委托 offered 和其他，普通首单完成、特别委托完成后仍可能要求先交付第一批。候选修复：复用 workshop-guidance 的真实存档状态，在原有对话和唯一下一步链接中区别缺晶核、备齐、已交首单、特别委托待接受/进行中/已完成/失败；将玩家导向既有工坊、委托或月纱房间。没有新奖励、解锁、存档字段、资产、路由、依赖或概率变动。新增三个定向 Vitest 用例；本轮尚未运行，待候选 SHA Quality、桌面/手机普通点击与完整玩法验证，不宣称上线。验收需真实首单结算前后再次交谈、核对奖励、特别委托接受及结束、房间实际可达、刷新状态一致；月纱向导不是保证召唤获得人物。真实试玩与正式美术仍未完成。

旧综合73/100仅历史基线，新产品评分待独立人工证据，不给分；正式商业发行仍暂缓。下一唯一项：核对候选 CI、发布基线与真实首局全链（包括旧档和自动履约），按复现修正阻塞，之后完成奖励→人物互动的真实因果切片，再推进原画。不凭文案修复宣称整个 R14.1 完成。

## R13.1-J · 新美术收件与发布收口（历史记录）

上一轮 9c5aea9 同 SHA [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45746624328)、[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/45746624262)、[玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/45746624275)、[Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45746721073) 全部成功。随后 3174568 新增五项媒体及召唤组件；[Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45750825010) 在媒体目录审计失败，仅缺 S02 desktop-candidate-v2.png 行，实际146项/165666116 B、0意外重复；静态导出/Pixi通过，[玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/45750825015) 成功，桌面取消，Pages跳过。本轮不覆盖新增资源；核对完整 Git tree 与库存146行，补全源图清单/资源目录与汇总，S02同历史 blob 的1672×941原图为rework，新增字节/尺寸/哈希测试；两张清洁CG候选实际登记，但未经人审，五卡均portrait生产状态，四人G1 0/4。更新PRODUCT/SOP/场景准入与索引。此轮不改运行样式、经济、存档、原画；先恢复发布门禁，公寓布局与全站Tooltip验收顺延，不能称7/7布局完成。已上线基线73/100，免费Alpha可继续；最新提交需同SHA Quality/Pages，正式商业发行仍缺人审、独立场景、真人样本、主线保护。下一步核对新SHA发布与桌面再完成公寓及提示治理。

## R13.1-I · 图鉴空间减负与首页回归校准（历史记录）

上一 SHA 80a035c [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45746246261)、[Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45746348755) 成功；[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/45746245979) 失败在 r12-lobby-mobile-art-clearance:52，旧PC召唤卡≥200px与R13.1-H主动缩短为176px冲突；手机路径已运行至PC断言，不能宣称整项通过。玩法45746245983核查时运行中。保留160–180px双边界并验证内容不溢出、真实链接命中，保留其余手机与导航检查；尚需实际重跑。图鉴维持 A05 五卡骨架，常规PC边距24、列距16、卡距14、右栏27%，属性14px/专长12px、核心动作44px，装备槽迁至养成、介绍保留详情，图鉴资源提示向下向内。真实经济、存档、卡面源图不变。修改现有 A05 真实交互测试以覆盖新标签位置与几何；新 SHA 待 Quality/Pages/桌面及实机验证。评分73/100为已部署基线，免费公开Alpha可用，正式商业发行未达标，主线未保护、0/5生产CG、独立场景及十名真人试玩仍未完成。下一轮优先核对首页/图鉴与此前工坊、委托仓库、月光街回归，再公寓及全站提示治理。

## R13.1-H · 首页侧栏与提示可读性（历史记录）

用户反馈首页左右侧栏太高、拥挤，Tooltip 不可见。上一 SHA 45f3745 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45745869142) 成功，Pages 45745970280、桌面 45745868918、玩法 45745868922 核查时运行中。本轮优先首页：保留既定四人纵列、中央绘景、右召唤/两海报/剧情与角落导航；压缩桌面活动高度224→176px（短屏154px），去重复人物条和装饰诗句，左右留白/卡距调整，辅助文字12px；顶部 Tooltip 明确向下、右侧向内对齐、13px可换行、提高顶栏层级但低于弹窗。仅改变首页样式与文案，不改玩法、存档、路由、原画。追加四视口真实浏览器边界/hover/focus/截图检查；本 SHA 未验证。评分维持73/100；当前已部署免费试玩可继续，正式商业发行暂缓。下一轮先收口新旧 CI 与实机，再推进人物图鉴，不把新代码当作已上线。

## R13.1-G · 修复 Quality 与月光街空间减负（历史记录）

上一 SHA e71b02b 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45745672800) 失败：63/64 测试文件、331/332 测试通过；唯一失败为 typescript-tailwind-migration 的库存与世界操作布局边界（job 139660993943）。TypeScript、Lint、设计、静态导出及 Pixi 均通过；未发布。前一轮工坊桌面/玩法被后续推送取消，不能视为通过。本轮将仓库网格和库存行恢复 Tailwind 组件所有权，保留原测试、删除新增 mw-stock CSS，委托操作链接恢复原 Tailwind 结构；未修改测试门槛。月光街桌面宽440–600px、24px 内边距、16px 内容间距、260–300px 街景、132×192px 最小向导、18px 居民面板、44px 交易按钮；去重复英文眉题，真实交易与引擎不变。既有桌面测试追加月光街几何、原图解码、交易可达性和PC/手机截图；新 SHA 未验证，先恢复 Quality/Pages，再查桌面结果，避免持续取消。73/100 是上次验证基线；最新主线暂不具备发布条件，线上旧 Alpha 可试玩，正式商业发行暂缓。下一阶段先收口视觉检查，再图鉴；原画、真人验证、分支保护仍缺失。

## R13.1-F · 委托所/仓库空间减负（历史记录）

上一 SHA 5d39355 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45745307306) 与 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45745393784) 已成功；桌面 45745307194、玩法 45745307322 核查时运行中。本轮在委托所/仓库保留场景与单一右侧操作区，PC 宽度 440–600px、面板间距 16px/内边距 20px、正文 14px、核心操作 44px；委托两列交期/奖励与前置工坊/仓库入口，仓库共享晶核突出、水汽孢子并列、缺口优先；移除重复眉题并压缩未获原画的中性横幅。所有价格、手动风险、采购资格、原画审稿与原存档不变。现有桌面场景 E2E 增加 1440×900 和 390×844 几何、可达动作与截图验收；尚无本 SHA 实机证据，仍为 73/100、可免费 Alpha、正式商业发行暂缓。下一轮优先核验桌面结果，再推进月光街；独立高清原画、真人试玩及分支保护仍未完成。

## R13.1-E · 桌面空间减负与发行资格（历史记录）

PR #63 已合并为 [8e5041f](https://github.com/kunlong-luo/monster-apartment/commit/8e5041f2437a734a3d71e149ee897e45b5c174ae)，该 SHA [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45744157784)、[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/45744157821)、[Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45744277695) 成功，完整玩法 45744157688 核查仍运行中；主线未保护。旧验证分支尚未删除。用户指出布局紧凑，源码确认工坊旧全局 desktop CSS 重复硬编码控制台高度与旧 90px dock 预留；本轮删除这两组旧几何，保留工坊唯一几何变量，PC 展开面板间距/内边距 16px、外边距 24–32px、核心按钮最小 44px、工匠头像 52px、姓名 13px、卡片最小高度 144px 并移除旧绝对定位状态覆盖；默认 64px 场景优先栏、移动布局、真实引擎、存档与原画不变。现行 DESIGN 新增全站设计目标，非全站已完成。扩展既有 Playwright 真实几何断言与截图路径，尚未取得新 SHA 实机证据。评分维持 73/100（17/20 架构、19/20 文档资源、15/20 功能、10/20 视觉、12/15 验证、0/5 真人），公开免费 Alpha 可运行；正式商业发行需美术、玩法、真人和发布治理，85 分为内部目标非充分条件。下一切片先核验本轮布局，随后委托所/仓库密度，再月光街、图鉴及其他场景。

## R13.1-D · 跨场景履约口径与发布验收（历史记录）

上一提交 74781eb 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45743630726) 与 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45743740622) 同 SHA 成功；玩法 45743630713 运行中，前一轮玩法 45743359766 已取消，不能视为成功。PR #63 Quality/桌面成功，完整玩法 45742258647 核查时仍运行中，未合并。本轮将 workshopCalendarStatus 用于工坊目标、委托所、仓库：明确手动轮班、仅自动生产、自动履约及到期共享库存缺口；原手动预测显式标注手动结算，不再暗示自动缺货扣罚。委托所展示真实累计交付，工坊月纱奖励读实际订单、采购禁用复用引擎、库存进度 ARIA 不越界。新增两项定向测试；未改经济、存档键、概率、原画或布局系统。新 SHA CI 与真实视口验证待完成。综合维持 73/100，免费 Alpha 可继续，正式商业发行暂缓；须完成独立高清美术、完整玩法、真实玩家及分支治理。下一轮优先收口 PR #63，不在完整回归未完成时宣称合并；经营与人物收藏仍使用各自账本，跨场景状态展示不等于账本统一。

## R13.1-C · 经营成长目标与共享库存反馈（历史记录）

上一提交 8a337f0 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45743360015) 已通过；核查时 Pages 45743474739 与玩法 45743359766 尚未完成。PR #63 的 Quality/桌面成功，完整玩法仍运行中，未合并。本轮复用真实 machineUpgradeQuote / workshopRank，在月纱既有对话中反馈首单后可购买的升级、费用/资金不足和下一等级目标；优先有工匠且可负担的熔炉，不承诺收益、不自动购买、不变更经济规则。自动履约与提示共用 autoContractShortage，修复普通订单库存足够而同时到期月纱特单缺货时仍显示可推进的问题；同时修正自动生产已开启但未开履约的选择说明。三项定向测试覆盖首单升级解锁/费用、共享库存缺货与未来特单不阻塞。新 SHA 待 CI、发布及实机；无新美术与真人样本，评分 73/100，免费 Alpha 可继续，正式发行暂缓。下一阶段优先完成 PR #63 回归及发布，核对真实工坊/委托反馈与跨场景经营目标；不新增存档字段。

## R13.1-B · 首单结算反馈（历史记录）

上一主线 e3ece48 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45742748433) 与 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45742856178) 已成功。PR #63 候选 7eb469c 的 Quality 45742258649、Desktop 45742258663 已成功；完整玩法 45742258647 核查时运行中，未合并。本轮发现真实展示缺口：自动履约结算增加 completed 与 coins，但保留 last 手动报告，因此首单自动交付后可能仍显示欢迎语、日志缺少已交付结果。本轮在现有只读对话及日志中使用真实 completed、当前订单与 patron 数据，显示累计成果、下一单需求/日期和月纱私人委托入口提示；不虚构自动结算金额、时间或手动轮班，不更改规则、概率、保存键或资源。新增三项真实引擎路径测试（自动首单、缺货未交付、旧手动失败与后来自动成功），待本提交 Quality。无新画面截图及真实玩家数据，综合 73/100，仍仅建议免费 Alpha，暂缓正式商业发行。下一轮核验新 SHA、PR #63 全量回归及安全合并，再继续真实首单体验和独立原画。

## R13.1-A · 上线资格评估与首轮公开试玩（历史基线）

2026-11-26 实际核验：主线 [e1aa356](https://github.com/kunlong-luo/monster-apartment/commit/e1aa356cf5940ed32e3ea80e18325adffc9d795a) 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45742227852) 三作业与 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45742328737) 成功；release.json 仍 V3.109.0。PR #63 已同步主线，候选 7eb469c 仅 CSS 与架构记录差异，核查时 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45742258649) 成功，[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/45742258663) 与 [完整玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/45742258647) 运行中；未合并，不影响此前已发布基线。GitHub API 确认 main protected=false，#9/#10/#16/#24/#25 均 open。

**发布定位建议：可公开免费 Alpha/试玩，暂不作为正式商业发行，不大规模推广或开启付费抽卡。** 这是产品风险判断，不是外部认证或已更改游戏版本/商业策略。综合 **73/100** 不变（17/20 架构，19/20 文档资源，15/20 功能存档，10/20 UI视觉，12/15 验证发布，0/5 真人反馈）；85/100 是内部正式发行目标而非充分条件。

| 门槛 | 当前证据 | 正式发行前建议验收 |
| --- | --- | --- |
| 基础部署与稳定 | Quality/Pages 同 SHA 成功；PR 新视觉/玩法待验 | 冻结功能 SHA 的 Quality、桌面、完整玩法及 Pages 成功；无阻断性崩溃、丢档、结算错误 |
| 真实美术 | G1 0/4，正式 CG 0/5，独立 S02/S05/S06 正式 0/3，私室正式背景及角色层 0/4，欢迎正式 0/2 | 优先四人身份、五卡、关键 PC/手机独立场景及角色层具名签审；实际视口像素与交互验收，不用候选代替正式 |
| 核心循环 | 有首条产线、自动生产/独立自动履约；长循环与下一目标未获玩家验证 | 首单→真实奖励→人物契约/剧情→下一目标，保存、刷新、回到场景与继续经营全链路可验证 |
| 玩家验证 | #10 open，无独立样本 | 复用十人协议，PC/手机覆盖、匿名真实记录、三大卡点修复复测；不以重玩意愿当留存 |
| 发布治理与商业化 | #9 open，main 未保护；未验证收费、服务条款及发行合规 | 管理员真实 required checks/PR 规则，发布与回退方案；如计划商业化，另行评估数据隐私、消费与平台合规及支付安全 |

建议下一轮并行：邀请 10 名首次接触玩家（PC 5/手机 5），现有 [匿名记录页](https://kunlong-luo.github.io/monster-apartment/research/first-session/) 与 [观察协议](../research/2026-11-13-r113-first-session-protocol.md) 已可用；首单操作路径先以观察为依据，不增虚假任务或奖励。内部初轮目标建议 8/10 自主找到工坊、在具备观察机会者中 ≥80% 自主开启两项独立自动操作；首单完成率按足够等待时间分母报告，不编造成功率；这些是建议目标，不是已经实现或统计显著结论。艺术生产继续依赖真实正面参照、S02 独立原画与签审；本轮无新画面/真人结果，不加分。历史 R13.0-G 记录保留，现行发布判断以本节为准。

## R13.0-G · 历史发布基线、评分与执行优先级

2026-11-26 核验 [90b4959](https://github.com/kunlong-luo/monster-apartment/commit/90b495912bd103831af9facfa36662bb1ca68716) 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45619281666) 三作业与 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45619429730) 成功，25 项 G1/CG 专项测试已纳入并通过该 Quality。已完成审核草稿、身份绑定和 CG 晋级/失败回滚技术闭环，但没有真实原画签审。PR #63 的原 CSS 候选三项 CI 成功；共同祖先与当前主线 CSS 原 blob 相同，准备复用现有验证分支同步主线，不再因旧文档冲突推迟；同步后的新 SHA 需独立验收，不能沿用旧 CI 宣称合并。当前树 141 媒体，四张新版侧脸与四份 G1 approval.json 均不存在。

综合评分仍 **73/100**（架构 17/20、文档资源 19/20、功能存档 15/20、UI 视觉 10/20、验证发布 12/15、真人反馈 0/5）；85 是目标，不为新增审核工具单独加分。现行优先级：

| 优先 | 交付与判定 |
| --- | --- |
| P0 ART-01 | 四人真实正面参照、四张独立原生侧脸、四份具名 G1 证据；泉泡/炽角 CG 返工，月纱两卡/青枝 CG 先审。见 [角色 SOP](../CHARACTER-CREATION-SOP.md)，不无参照生成新脸。 |
| P0 VIS-01/VIS-02 | PC 优先 S02 独立高分辨率原画与独立手机构图，再 S05/S06；真实热点、HUD、人审。 |
| P0 UX-01 | 并行执行真实独立玩家首单观察；无样本不得宣称留存改善。 |
| P1 产品经营闭环 | 首单→自动履约→奖励→契约/剧情→下一目标，逐段核对真实玩家路径；保存键、抽卡概率不变。 |
| P0 GOV-01 / QA-01 | PR #63 新 SHA 验收/合并、同 SHA Pages；分支保护配置须管理员实际设置并读回。 |

停止无真实问题的工具扩张及重复目录清理；下一轮优先实际原画交付或玩家可见经营切片，不再把技术准备标成视觉完成。

## R12.108 · 历史评分与执行优先级

8ac89d7 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45611878515)、[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/45611878567)、[完整玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/45611878531)、[Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45612035406) 全部成功。PR #62 候选 3529ac9 的 Quality 45612055891、像素 45612055884、桌面 45612056041、玩法 45612055914 均成功，已合并 main 083699c；同 SHA Pages 尚未确认。

正式基线 73/100（架构 17/20、文档与资源 19/20、功能与存档 15/20、UI 与视觉 10/20、验证发布 12/15、真人反馈 0/5）。资源维 +1：公开历史三 PNG 隔离、稳定人物/场景路径、141 项库存及唯一重复例外、Quality 和 Pages 同 SHA 成功；其他维不变，未取得新原画人审/真人试玩、长循环证据或保护配置。85/100 仍是目标。优先完成 PR #62 发布与最后一批 CSS 候选验收，之后转入 R13.0 身份基准、独立绘景、经营首单到下一目标闭环及真人反馈，不继续以目录整理代替玩家价值。本段为历史评分；当前任务以 R13.0-G 为准。

## R12.91 · 2026-11-25 综合复审（历史优先级）

审查基线 [ef5aa5b](https://github.com/kunlong-luo/monster-apartment/commit/ef5aa5bc01c2d54d52ab7a666ebe3dcafaff7132)： [Quality checks](https://github.com/kunlong-luo/monster-apartment/actions/runs/45556789291/job/139010655591) 和 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45556888621) 成功，Quality 三作业成功。实际日志 64 个 Vitest 文件/321 测试全通过，333 文件/11 app 根/92 组件及样式模块全部可达，未解析及不可达均为 0；185 Markdown、16 必需入口、580 条匹配相对链接、0 违规；144 媒体、156696945 B、0 库存偏差、0 未登记重复；[静态导出](https://github.com/kunlong-luo/monster-apartment/actions/runs/45556789291/job/139010655224) 七路由 23 个 SSR 图片 URL 可解析。V3.109.0 功能基线 80eb69a 四项工作流成功；后续 CSS 修改 be66775 的 Quality/Pages 成功， [桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/45556397863) 和 [玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/45556397722) 核查时仍运行，不视为新视觉验收。本轮不重新截屏、不进行真人试玩、不改变版本。

评分是本轮证据约束的工程/产品判断，非客观质量仪器，也不是玩家评分。缺证据不给满分；85 是目标而非当前结论。

| 维度 | 分数 | 扣分与依据 |
| --- | ---: | --- |
| 工程架构 | 17/20 | 规则分层、七路由、组件可达与静态构建通过；-3：工坊舞台/公寓规则与大型 CSS 仍有拆分和覆盖审查风险，未全量证明导出/动态类使用 |
| 文档与资源 | 18/20 | 185 份文档、144 资源库存对账、10 工作流；-2：历史内容时效、三份公开设计 PNG、动态资源引用和来源工作流库存联动仍待治理 |
| 功能与存档 | 15/20 | 已发布自动生产、招募、私室与需求反馈，321 测试及旧功能 SHA 完整工作流；-5：双独立账本、经营长循环与跨场景闭环尚未全部验证 |
| UI 与视觉 | 10/20 | 已有角落地图、四房观景、PC 过渡绘景；-10：五卡 portrait（0/5 production），三独立场景 review（0/3 production），四房正式背景和人物层均 concept，#16/#24/#25 开放且本轮没有新截图人审 |
| 验证与发布 | 12/15 | 最新 Quality/Pages 成功，前功能基线四项通过；-3：main protected:false、后续 CSS 视觉/玩法未完成回读，不将旧 SHA 等同当前 |
| 真实玩家反馈 | 0/5 | #10 仍 open；docs/research 仅协议和空白 CSV 模板，未取得独立玩家有效记录 |
| **合计** | **72/100** | 证据约束暂定评分；距 85 尚差 13 分 |

工程与文档合计 35/40；其余 37/60。继续减少历史文件不应代替真实玩家价值。现行任务只在本台账与 Issues 管理；以下优先级覆盖旧历史轮次顺序。

| 优先级 / 下一切片 | 交付及验收 |
| --- | --- |
| P0 R12.92（QA-01/UI-01） | 回读 be66775 两条浏览器结果、失败日志与截图；如失败先修最小根因并重验；核对实际顶角地图/焦点/PC 与手机画面；本轮没有实际截图复审，不提前关 #25 |
| P0 GOV-01 | 管理员配置真实 main required checks、PR 规则及高风险验收，读回验证；#9 保持 open，不能用文档或 CI 替代 |
| P0 UX-01（与视觉准备并行） | 按十人协议招募独立玩家；真实首单/求助/重玩记录和三大卡点，#10 保持 open；无样本不得宣布留存改善 |
| P0 VIS-01/VIS-02/ART-01 | PC 优先独立 S02/S05/S06 绘景与人审，S01/欢迎和 G1 身份按现行视觉合同依赖顺序推进；PC 3840×2160、手机独立 1080×1920 为目标生产门槛，按现行准入；CG 原生 ≥1086×1448 加身份/武器/具名人审；保留 review/portrait 状态直到实物合格 |
| P1 功能闭环 | 先验证首单→自动履约→契约/角色故事→下一目标，优先改善真实阻塞原因与奖励反馈；账本统一单独设计、迁移与回滚验证，禁止擅自清除存档 |
| P1 ENG-02/DOC-01 | 按证据处理工坊约 49.8 KB CSS、40.7 KB 舞台、34.0 KB 公寓引擎的职责；三张 public 参考 PNG（9.16 MB）隔离前检查引用；旧来源工作流同步库存门禁，保留原图与历史证据 |

达到 85 需要真实补齐视觉、玩法及验证/玩家证据，再用同口径重新评分；不承诺固定分数增长。历史台账以下内容保留当时事实。

## P0：历史初始缺口（现行以 R12.91 为准）

| ID | 缺口 / 事实依据 | 建议最小行动与关闭条件 | 状态 |
| --- | --- | --- | --- |
| GOV-01 | [Issue #9](https://github.com/kunlong-luo/monster-apartment/issues/9)：`branches/main` 于本轮查询仍为 `protected:false`；仓库 CI 文件不能替代保护规则 | 管理员配置实际 PR/required checks，并读回验证 `protected:true` 与具体 job；在此之前禁止宣称主分支治理完成 | **未完成，需管理员** |
| VIS-01 | [Issue #24](https://github.com/kunlong-luo/monster-apartment/issues/24)：全屏图仍有模糊反馈；仅凭 WebP 扩展名/分辨率不能判定清晰度 | 四种视口记录图片真实解码、DPR、裁切、回退和前后截图；修掉可复现的 P0 模糊 | **R12.72 首批修正图鉴 DPR 变化；其他全屏图仍待实机复核** |
| VIS-02 | [Issue #16](https://github.com/kunlong-luo/monster-apartment/issues/16)：独立场景与人物分层交付尚未有全量正式美术验收证据 | 优先补有独立设计的首页/公寓/委托/仓库场景；按 R12 审稿清单真实晋级而非复用背景换色 | **待美术交付/人审** |
| ART-01 | `public/art/characters/cg-manifest.json` 五张卡截至本轮读取**均为 `portrait`**（月纱两卡、泉泡/青枝/炽角各一） | 每卡核对独立原生图、身份和武器人体、许可、三视口；有真实签署再晋级，不能更改卡池概率或玩家存档 | **0/5 正式 CG（按清单）** |
| DOC-01 | V0.x 旧规划与技术记录、ADR 混有 Vite/Phaser/V0.1 记录（见[固定快照](https://github.com/kunlong-luo/monster-apartment/tree/f3a3b708f4ae8cda2ef1d4ee9088c71c9eef36ac/docs)） | 本轮标记历史版本，建立 [文档入口](../README.md)、现行 [工作手册](ITERATION-PLAYBOOK.md) 和 ADR 被替代关系；后续文档审核继续更新 | **R12.74 已退役 management；R12.81 退役六份早期 Markdown，仍需整理剩余设计/资源文档** |

## P1：紧随其后

| ID | 缺口 / 风险 | 下一行动 / 验收条件 | 状态 |
| --- | --- | --- | --- |
| UX-01 | [Issue #10](https://github.com/kunlong-luo/monster-apartment/issues/10)：尚无经验证的 10 名独立首次玩家记录 | 按 [首次玩家协议](../research/2026-11-13-r113-first-session-protocol.md) 观察真实 15–20 分钟流程，定量记录 3 个主要卡点；不可用 E2E 替代 | 待真实玩家 |
| UI-01 | [R12 导航](../design/R12-01-LOBBY-NAVIGATION-REDESIGN.md) 中一些“待实施”措辞与 [R12 总计划](../design/R12-00-VISUAL-REBUILD-PLAN.md) 的“已合并部分代码”可能不同步 | 以现行路由与截图复核：七路由两步可达、PC 中央人物不被遮挡、手机不重复导航；只更新已证实的状态 | 待复核 |
| ENG-01 | `bun.lock` 和 `pnpm-lock.yaml` 均在 Git Tree；CI 文案声称未跟踪 pnpm lock，可能已有时效差异 | 核对哪些文件被实际安装器读取、是否误导；不经复现不要删除 lockfile 或更换构建工具 | R12.71 已核对三份锁的独立职责，保留 |
| ENG-02 | `docs/CURRENT_ARCHITECTURE.md` 仍有按轮次叠加的长期说明，难以一眼判断“当前/曾经” | 后续把运行时架构简图与历史升级日志分开；不得因为拆文档误删 `engine` Pixi sidecar | 待整理 |
| QA-01 | 已有 Quality、Desktop Visual、Gameplay Browser 与 Pages，但文档/审核容易把单一绿灯写成全量验收 | 每轮按 [分层门禁](ITERATION-PLAYBOOK.md) 记录同 SHA 和必要截图/人审；阶段发布才执行 `full` | 常驻检查 |

## 固定执行顺序与停机条件

1. **本轮（文档治理）**：规范入口、ADR、历史提示、工作手册、真实缺口与统一回执；不变更玩法、美术清单、玩家存档、依赖或 CI。
2. **下一轮（优先视觉可见）**：VIS-01 真实像素诊断和最严重的首页/委托/仓库模糊点；同批只处理一类可验证根因。
3. **再下一轮（原画验收）**：VIS-02 / ART-01 独立场景和五卡候选逐张身份与尺寸复核；先审批后正式接入。
4. **并行治理与验证**：GOV-01 需要仓库管理员真实配置；UX-01 需要真实玩家，不能由自动化或文档更新代办。

**结束条件**：每轮至少关闭一个可观察缺口，有路径 + SHA + 审核证据；遇到“没有源图/没有真人审稿/没有 admin 权限”，明确标记 `BLOCKED`，不通过改状态冒充完成。

## 2026-11-22 功能切片补充：首单一键布置

- **已实现代码**：严格限制于未经修改的第 1 天默认布局，`prepare-starter-line` 在工坊运行时锁内一次完成温室搬迁、熔炉购买和三人派工；源头规则及用途见 [专项说明](2026-11-22-starter-line-onboarding.md)。
- **质量与发布状态**：以引入此功能的提交 SHA 对应 GitHub Actions 为准；没有截图和人工审查之前，不代表 UX 已获玩家验证。
- **剩余挑战**：开自动生产/开自动履约仍需玩家主动选择；首次玩家是否理解这两步由 UX-01 的真实观察决定。

## 2026-11-22 角色经营联动纵向切片

- **实现范围**：工坊真实完成 1/3 单委托 + 私室正确调查物件 + 已有第一次交谈选择 → 各收录 1/2 幕专属剧情；三位工匠最多 6 幕，独立且可持久读取；见 [专项说明](2026-11-22-worker-bond-stories.md)。
- **未假定完成**：高清场景、人物 CG、外观大改与新经济增益仍须另行验收；CI、Pages 和 PC/手机浏览器证据以该功能的提交 SHA 为准。
- **待解答的玩家问题**：这些支线是否足够让玩家主动往返工坊与人物房间，归入 UX-01 的 10 名首次体验者观察。

## 2026-11-22 Pages 发布竞态防护

- 2026-11-22 的人物支线代码（`e09e01e`）Quality 已通过，但两次 `Deploy GitHub Pages` 在 `actions/upload-pages-artifact` 成功后立即查询时得到 0 个可见产物，失败来自 `actions/deploy-pages@v4` 的 artifact metadata 查询，而非 Next 编译或资源生成。
- 已在 `.github/workflows/deploy-pages.yml` 增加最多 15 次、每次间隔 5 秒的 GitHub Actions API 可见性轮询；看到本次 `github-pages-<run_attempt>` 后才继续部署，未索引则明确失败，绝不误称成功。
- **完成状态**：以包含该修复的 SHA 对应 Quality 和 Pages 工作流验收结果为准；GitHub Pages 必须核实实际部署成功后才标成上线。

### 发布流程根因修正（后续修订）

对 `4af3a9c` 的部署日志确认：`gh api`（REST）已能读到 `github-pages-1`，但 `actions/deploy-pages@v4` 使用的内部 Actions Artifacts API 仍返回 0；仅轮询 REST 不足以保证部署动作成功。与 [actions/deploy-pages#451](https://github.com/actions/deploy-pages/issues/451) 报告的同作业上传与立即查询竞态一致。

因此将发布工作流拆成**同一工作流运行内**的 `build` 和 `deploy` 两个串行作业。仅当 Quality 为 main push 的成功结果才开始 build，build 完成才启用带 Pages 写权限的 deploy；artifact 名为 `github-pages-<run_id>`，重试仅失败的部署作业时沿用同名且不会再次上传。部署作业再次执行带上限的 REST 检查，并为内部 artifact service 留出额外 5 秒。最终结果必须核对新 SHA 的 Pages 运行结果，不可宣称已上线。

## 2026-11-22 A05 人物画作高清显示约束

- 五张契约卡均已选择各自独立的 `3:4` 候选 WebP，原先 A05 浏览器测试仍按“四张方脸肖像、一张竖幅”检查，造成旧桌面验收红灯；现在将 `portrait/candidate/production` 三种状态显式区分，禁止通过“有竖幅候选”推断人工 CG 已获准晋级。
- 人物画作放大鉴赏使用 `object-fit:contain` 并按**实际加载成功的图片 naturalWidth、naturalHeight 与至少 DPR2**限制 CSS 画框宽高。即使请求失败回退到 512px 肖像也不会被全屏拉糊；窄卡片仅作图像封面裁切，正常鉴赏保留全幅武器、足部和发梢。
- [A05 Playwright](../../e2e/a05-character-gallery-layout.spec.ts) 按当前 manifest 证据检查五张候选的真实尺寸、distinct source、状态、画廊完整比例、桌面与 390px 手机横向溢出，并配合 [资源身份 Vitest](../../tests/heroine-portrait-identity.vitest.test.ts) 校验资源状态和像素上限。**0/5 production CG 的审核结果没有变化**。质量审核之外还需真实人审画面。

## 2026-11-22 三栏召唤布局与画作回归同步

- 全量浏览器回归曾发现召唤页主舞台的第四个独立 `SummonActionBar` flex 子节点压缩中央人物区，1648px 时中心占比实际约 0.103（原基线要求大于 0.39）。本轮将操作组和 `SummonHeroineSpotlight` 包装为**同一个中央 flex 栏**，仍复用原按钮和真实抽卡结算，不新增导航/卡片；`e2e/cinematic-summon.spec.ts` 继续验证左右栏与中央面积，并确认单抽/十连位于同一中央列。
- `e2e/character-collection.spec.ts` 与 `e2e/moonwork-routes.spec.ts` 原先错误地把三位已选用竖幅候选稿的角色认作 portrait layout，现按真实 `candidate`、`figure` 检查。
- 去除召唤页对已不存在的 `data-tier` 数字属性的脆弱断言。实际稀有度和概率仍由 `GACHA_CHARACTERS` 的真实卡牌显示与原有测试核对，不再添加只为通过测试的虚假标签。
- 全量回归先前还有 A05 旧断言；新一轮必须以**当前提交 SHA** 重跑验证。美术 CG 仍旧 0/5 正式签署，不能因为候选显示更清晰就改变正式入库结论。

## 2026-11-22 十连结果：缩略身份与大幅候选分级

- 桌面审核发现十连结果缩略卡仍加载真实方形身份肖像，但旧 `getCardPortraitKind` 按可选候选画稿把它错误分类成 `candidate-figure`，导致画作与验收语义混淆。
- 按 `feature/thumbnail` 视图判定**实际显示的图像**：缩略保留 512px 人物身份肖像，放大结果卡显示对应的 3:4 候选画稿。两者都复用同一人物基准，不把 candidate 当生产 CG。
- 为候选结果大卡补上克制的收藏画框，继续 `contain` 展示原画，保持四肢、武器完整可见。定向 Vitest 与桌面十连 Playwright 同时检查缩略身份、放大卡种类、真实图片、边框、既有结算和原奖品账本。

## 2026-11-22 美术资产全量重制审计（R12.7）

- 基线 `551008d` 的 Git Tree 共 **86 个 png/webp/avif/jpg/svg 文件**（包含文档与设计参考，不是 86 张正式图）；重新检查了实际 WebP/AVIF/SVG 像素、角色候选与动作研究稿的可见画面、各场景/私室/工坊资产清单及运行时回退。
- 关键待办：**5/5 角色卡候选动作与已定武器/站姿冲突、0/5 CG production**；S02/S05/S06 **0/3 双端场景晋级**；4 间私室 **0/4 正式背景、0/4 正式人物层（缺 16 姿态）**；工坊 9 张设备 512px 候选 status=review、3 套动态帧和 3 个透明工人仍缺。另发现 `.aistudio` 与 `public/assets/aistudio` 的 3 对 SHA 完全重复的参考 PNG。均**未**在本轮改成 ready / production。
- 完整事实、当前路径、逐张重做方向、验收门槛与 A0–C 执行次序见 [R12.7 审计](../art-reviews/R12-07-ASSET-REBUILD-AUDIT-2026-11-22.md) 和 [CSV 台账](../art-reviews/R12-07-ASSET-REBUILD-BACKLOG.csv)。新增的是**文档和排期**，不是原画生产、真实浏览器截图、人审签署或者功能变化；#16/#24/#52 保持待办。

## 2026-11-22 S05 新绘景首张样板（仅候选）

- A1 批次新绘一幅与旧大厅不同的**契约大厅横版场景**，包含契约台、红月玫瑰窗和 HUD 安全区；真实源图原生 **1672×941**，WebP 同尺寸，源图与 WebP SHA 已登记，另有 4 张仅用于构图的裁切预览。
- **未完成、未上线**：低于 R12 正式 PC 源尺寸，独立竖版手机原画不存在，没有人工视觉/来源签署、浏览器截图或 Git 资产入库。不要因为有一张图片就关闭 #16/#24。对话 ZIP 可作为制作参考，不应误认为已经进入 `public/art`。
- 详细结果与下一轮真实尺寸/审核要求：[R12.8 S05 审稿](../art-reviews/R12-08-S05-CONTRACT-HALL-REVIEW-2026-11-22.md)；可执行 CSV 的 `ART-S05-D` 保留补画/审批状态。

## 2026-11-22 R12.9 图像来源与入库边界

- 已新生成 **S05 独立手机场景 941×1672** 和 **青枝藤弓拉弓 1086×1448**，并复用 S05 独立桌面 1672×941；每张提供原生 PNG 和未经插值的 WebP，总计 6 个实物文件，SHA 在 [R12.9](../art-reviews/R12-09-ART-PACK-2026-11-22.md) 以及 [资源签名 JSON](../art-reviews/R12-09-REVIEW-ASSETS-2026-11-22.json)。
- 文件已置于对话 ZIP 的**项目相对路径**中，可在仓库根目录解压；当前 GitHub 连接不支持读取并上传本地二进制，**原画尚未进入远端 Git commit，亦未改变线上画面**。本轮提交的只是项目内校验代码、manifest 文档和进度台账。绝不将其标成「CG 正式晋级」「4K 图片已上线」。
- S05 PC 和手机原生像素门槛均未达；青枝通过 1086×1448 像素门槛，但身份/弓弦/权利/浏览器人审仍待办。三个生产状态维持 review / portrait。下一轮优先完成真实素材远端入库及审核，再修正 PC/手机原生尺寸不足。

## 2026-11-22 R12.10 图片真实入库（后续更正）

- 已将 R12.9 的 **三张原生 PNG、三张 WebP 及 JPG 联系表**实际创建为 Git 二进制 blob，并合并到 `main` 的 `art-sources/review/...`、`public/art/world-scenes/review/...`、`public/art/beauty-beasts/characters/fern/review/...` 和 `docs/art-reviews/...`。每个 Git blob SHA 与本地原始字节 SHA 核对相符；不再要求用户手动解压、复制、上传。
- 已将 `availableInGit` 设为 **true**、`productionApproved` 仍为 **false**，并新增 Quality 门禁 `pnpm audit:r12-review-art`，检查真文件长度、SHA-256、像素及资源状态。R12.9 之前“只有聊天附件”陈述属于历史时点，已被本轮更正。
- **不代表正式可用**：S05 PC 1672×941 与手机 941×1672 的原生尺寸不达标；青枝 1086×1448 尺寸通过但身份、武器受力、人审未完成。CG 正式晋级仍 0/5，S05 生产清单仍为 review，线上委托所场景并未替换。

## 2026-11-22 R12.11 S06 晶核仓库独立候选入库

- **ART-S06-D**：真正新绘的晶核仓库横版环境 PNG 1672×941、同尺寸 WebP 387164 bytes，已作为真实 Git 二进制分别写入 `art-sources/review/2026-11-22/warehouse-desktop-v1.png` 与 `public/art/world-scenes/review/2026-11-22/warehouse-desktop-v1.webp`；SHA-256、Git SHA 和准入状态详见 [R12.11](../art-reviews/R12-11-WAREHOUSE-DESKTOP-REVIEW-2026-11-22.md)。
- 不同于 S05 契约大厅，此图具备大量晶核货架、起重轨道、装运台和蓝紫月光，供独立地点美术审稿；**不代表正式 2560×1440 场景已完成**。实际只生成合格的桌面方向图，S06 独立手机版仍为 TODO，不能把误生成的 UI/海报当场景。
- 共享 `R12-09-REVIEW-ASSETS-2026-11-22.json` 新增 ART-S06-D 校验条目，`pnpm audit:r12-review-art` 将强制验证新的 PNG 和 WebP；所有 `productionApproved` 继续 false，正式运行时场景 manifest 无修改。

## 2026-11-23 S02 六门中庭桌面候选（review 入库）

- `ART-S02-D` 本轮新绘一幅左右各 3 扇实体门的 S02 场景，原生 PNG **1672×941** 与同像素 WebP 已真实提交 `art-sources/review/2026-11-23/`、`public/art/world-scenes/review/2026-11-23/`；源图 SHA-256 `5dd2fa1a943064fc9b7996f3329068ba174582f12c746a878defa2b96f7acad5`，WebP `61aa2ad62dac99a8a2d976cb77361bcc1a41dc5e2dd855444f7fe84a46599f31`。纳入 `pnpm audit:r12-review-art` 实物门禁。详情：[R12.13](../art-reviews/R12-13-S02-SIX-DOOR-DESKTOP-REVIEW-2026-11-23.md)。
- **未完成 / 严格禁止误报**：S02 PC 正式源像素至少 **3296×1856**，手机必须独立 1080×1920；这张仅 1672×941。原生手机仍待绘制；无具名人审、无 6 点 `roomHotspots`、无四视口/逐门点击证明，因此没有更新 `r12-scene-manifest.json` production、没有将旧大厅背景替换、没有更改六间房存档。

## 2026-11-23 R12.14 S02 独立手机六门画稿

- `ART-S02-M` 真实原生 PNG **941×1672** 与同尺寸 WebP 已在 Git review 入库，原始 SHA-256 为 `cffd902c4a4c60cabab52d593516459a5f7e54bb46b7657e84c5b8e1cea99a58`；与此前 S02 桌面 1672×941 独立，六门实体从左蔷薇／潮汐／青叶至右火焰／银月／紫晶。
- 提交了**非生产门心坐标草案、390×844 和 390×550 的静态 cover 裁切预览、几何 CI 检查**：理论门心距边 ≥22px 且中心间隔 ≥44px。该证明不是游戏真实浏览器截图、未安装点击热点，不改变 `CozyState` 的房间归属或点击逻辑。
- **仍未完成**：S02 桌面原生 3296×1856 与手机 1080×1920 质量门槛、具名美术/权利审核、PC/手机四视口交互回归和 production 晋级。完整文件哈希与待办在 [R12.14](../art-reviews/R12-14-S02-SIX-DOOR-MOBILE-REVIEW-2026-11-23.md)。

## 2026-11-23 R12.15 首页底部菜单移除

- 用户再次反馈底部菜单抢人物画面、缺游戏质感。代码确认它与左侧角色列表、右侧工坊/月光街海报重复；参考《潮汐守望者》主城“画面主导、系统入口靠角落”的信息层级，不机械复制其底栏。
- 新实现：PC 右上角仅“公寓 + 世界地图”小入口，手机右上角仅 44×44 世界地图，七个真实场景仍两步可达；原全宽底栏删除。单独的 [R12.15 设计决策和验收](../design/R12-15-LOBBY-CORNER-WORLD-ATLAS-2026-11-23.md) 取代 R12.1 旧 Dock 方案。
- 不涉及新 PNG/CG 生产晋级，不涉及 S02 六门运行时映射和存档；Quality / 视觉 / 浏览器 / Pages 应分别核对**此 SHA** 后更新结论。

## 2026-11-23 · R12.16 视觉密度与真实候选画模糊回归

- 基线 `bf750bea` 的 **Desktop Visual Review 失败**，失败在 `e2e/a05-character-gallery-layout.spec.ts` 的真实像素防放大检查：候选图宽度约 552.11px，高于 DPR2 许可 546px（高约 6.11px）。问题来源是进入阶段 `scale:1.025`，不是原始 WebP 额外变小；本轮取消候选画进入动画的 transform scale，只保留 opacity。
- 首页右侧重复展示第三张月纱肖像大牌：本轮保留工坊/街区独立风景海报、将剧情回顾改为紧凑文字按钮，**不修改**角色列表、剧情弹窗或现有路由。完整设计、源文件和验收门槛见 [R12.16](../design/R12-16-LOBBY-RAIL-DENSITY-AND-CG-DPR-2026-11-23.md)。
- S02/S05/S06 的高清源图仍为 review，5 张角色正式 CG 的人工晋级仍未完成；**此轮没有新增生产原画**。Quality、Visual、Browser、Pages 的本轮最新结果需要按 SHA 实查，不把此前 Pages 成功等同于新改动验收通过。

## 2026-11-23 · R12.17 全站视觉与「同脸」资产溯源

- 直接检查了 `world-cover.webp` 三位群像、`lobby-hero-v3.webp` 月纱单人和四张实际居民身份头像。判断：「文件不同」不等于「脸骨不同」，现有头像在眼线、颌线、表情上过于统一；现有五张 CG 也不能因此认证 G1/G4 已过。跨人物身份规范和七页面重制顺序已写入 [R12.17](../design/R12-17-FULL-SITE-VISUAL-IDENTITY-AUDIT-2026-11-23.md)。
- 两处真正的代码误用已修：① 首页玩家资料「夜色蔷薇」不再使用月纱脸，而用独立家纹，不改变按钮行为；② `/town/` 不再把三位同模版女性的 `world-cover.webp` 当成市集街景，切回现成 `town-moonlit-gate.webp` **过渡**建筑图。相应 Playwright 检查已同步。**没有创造已签审的真月光街，也没有新角色 CG 晋级**。
- 品牌封面 PC/手机需要重新设计：四位可玩女主真正不同骨相、独立动作和服装，月纱两卡仍同人同脸；先 G1 人工面部板对照再各卡制作。S02/S05/S06 等 review 图正式状态不变，仍需原生尺寸与人审；本轮 Quality / Visual / Browser / Pages 应按最新 SHA 验收。

- 回查旧主分支 `3891ab8` Gameplay Browser Review 共 178 通过、3 跳过、1 失败；失败用例从旧首页底栏寻找已取消的「工坊」快捷链接。新提交更新为**顶角世界地图→工坊**真实用户路径，而不是删除工坊存档/经济测试。需要新 SHA 的浏览器运行结果确认。

## 2026-11-24 · S02 六门研究交互（R12.35）

VIS-02 / VIS-01 仍开放：已实现独立双端研究图的显式门位检查，真实房间索引不变，新增四视口浏览器回归与截图路径，见 [R12.35](../design/R12-35-S02-RESEARCH-DOOR-INTERACTION-2026-11-24.md)。这是研究交互而非玩家生产画面；正式原生高清、正常 HUD 避让和具名人审未完成，CI 以新提交实际结果核验。

## 2026-11-24 · S02 实机点击与 hydration 回归（R12.36）

R12.35 已部署，但 Desktop Visual Review 失败（场景审稿 5 通过/1 失败）。明确记录真实命中层阻挡与 SSR 错误，按 [R12.36 修复](../design/R12-36-S02-POINTER-AND-REVIEW-HYDRATION-2026-11-24.md) 复验；VIS-01/VIS-02 未关闭。

## 2026-11-24 · 当前视觉合同纠偏（R12.37）

UI-01 规范差异已修正：DESIGN / PRODUCT / 历史参考说明不得再要求恢复底栏、第三大肖像海报。实际截图与玩法验收仍以 R12.36 对应 SHA 为准。VIS-01/VIS-02/ART-01 不关闭：见 [现行视觉合同](../design/R12-37-CURRENT-VISUAL-CONTRACT-2026-11-24.md) 的独立欢迎封面、S01、S02、G1、五卡交付顺序及原包入库阻塞。

## 2026-11-24 · 研究绘景来源同步（R12.38）

已纠正 S05/S06 四份旧 ZIP 候选来源，并将 S02/S05/S06 六份候选与现有已通过哈希审计的 R12-09 台账绑定；新增一致性校验见 [R12.38](../art-reviews/R12-38-SCENE-RESEARCH-PROVENANCE-SYNC-2026-11-24.md)。不改变生产状态或版本，VIS-01/VIS-02/ART-01 不关闭，G1 原包仍未取得。

## 2026-11-24 · 场景输出几何门禁（R12.39）

生产审计与真实 44×44 命中盒统一，正式 WebP 必须保持原图比例且不得放大；补三个定向反例，见 [R12.39](../art-reviews/R12-39-SCENE-OUTPUT-AND-HOTSPOT-GEOMETRY-2026-11-24.md)。VIS-01/VIS-02 保持开放；真实原画和 HUD 仍需交付，新增检查以新 SHA 验证。

## 2026-11-24 · 私室刷新回归（R12.40）

R12.36 全量浏览器 186/1/3，唯一失败为旧月纱剧情测试在深链刷新恢复私室后点击背景。按现行 URL 合同调整真实操作顺序及持久化断言，见 [R12.40](https://github.com/kunlong-luo/monster-apartment/blob/80eb69abb56c8a0a398e53ff27cdf513e76b695e/docs/design/R12-40-YUESHA-RELOAD-LORE-REGRESSION-2026-11-24.md)。新回归待确认；R12.36 独立 Desktop Visual 最终 cancelled，VIS-01/VIS-02 不关闭。

## 2026-11-24 · 场景视觉验收独立（R12.41）

R12.36 场景专项执行时取消，R12.40 全量回归仍运行。将六项场景原画/真实六门测试移至并行独立 job，单独保存截图与失败证据，补齐资源变更触发路径。见 [R12.41](R12-41-INDEPENDENT-SCENE-VISUAL-REVIEW-2026-11-24.md)；新 job 结果待核实，VIS-01/VIS-02 未关闭。

## R12.72 首批 PC 体验

R12.71 Quality 三作业通过，321/321 Vitest，144 个媒体路径、0 未登记重复。V3.106.0 更新鉴赏画框实时 DPR、欢迎页实际召唤引导，删除已证实无引用装饰组件。新增 Chromium 真实分辨率切换回归，待同 SHA 检查；VIS-01、VIS-02、ART-01、UX-01 不因此关闭。

## R12.72-B PC 大厅布局与回退

V3.106.0 Quality/Pages 成功；独立场景视觉作业成功，综合视觉和全量玩法尚未取得结果。V3.107.0 源码核查发现右栏两组绝对定位独立，且地点海报错误时回退旧大厅人像。已改为共享活动高度/间距、紧凑矮屏、统一普通 HUD 材质、同地点绘景回退。新增 Chromium 三视口及网络失败测试；新 SHA 待验收，VIS-01/UI-01 不提前关闭。

## R12.72-C

V3.107.0 Quality/Pages 成功，综合桌面 27 项相关测试通过、A05 动态 DPR 一项失败（实际 543×724 未按 DPR3 更新）；新候选保留原断言并补充可见期间采样。S05/S06 现有独立图仅显式预览，普通业务横幅精简，研究面板不挡 PC 业务栏。正式独立原画和完整人工视觉验收仍未完成，VIS-01/VIS-02 不关闭。

## R12.74 · 统一任务入口（替代旧 CSV）

旧 [TASKS.csv](https://github.com/kunlong-luo/monster-apartment/tree/782fc74fd6e597048a293cbf9777593447c76bb3/management/TASKS.csv) 保留在 Git 历史，不再作为当前状态。其未完成事项迁移原则：P016/P017/P021/R113-05 → UX-01 真人首次体验；P020/V040-06/R113-06/R120-03/04/05 → VIS-01/VIS-02/ART-01；R113-04 → GOV-01；R120-01/02/06、P035/P040/P041 与旧 V040/UI-08 验收 → QA-01/UI-01，按现行七路由重新核验，旧底栏和 Vite/Phaser 验收标准退役。仍未启动的商业/发行事项不冒充完成：P022 真实玩法短视频、P023 网页游戏平台发行规则、P024 产品继续/调整/停止复盘、P025 Electron 调研（待真人验证后考虑）均作为后置候选；核心体验优先。当前任务只维护本台账与 GitHub Issues。

## R12.75 · 工坊目录收敛

R12.74 Quality 已通过（45378259228）。`v2/docs/` 四份收为一份 [设备规格](../design/WORKSHOP-ASSET-SPEC.md)，旧资料使用固定 SHA。旧工坊 M3/M4/M5 尚有多路线/新配方、设备与仓储容量、剧情协作、音效及经济长期平衡等长期候选，未实施不得标 DONE；优先真实玩家验证、独立原画及现行经营循环。引擎更名独立进行，先读 `audit:engine-paths` 实际报告，再迁移所有引用并验证 Quality、构建与浏览器。DOC-01/ENG-02 仍有历史文档及资源命名待清理。

R12.76：R12.75 Quality 与 Pages 成功；路径报告 19 runtime、26 tests、12 tooling、38 docs、1 internal。候选完成引擎根路径替换与原字节迁移；待 PR Quality 和相关浏览器验证，不关闭存档或视觉风险。

R12.81：#60 已合并、Quality/Pages/性能/WebGL 生命周期通过；#53/#54/#58 的新候选 Quality 均通过，浏览器仍待结果，不标记合并。原 V0.x 六份 Markdown 退役，商业验证原则保留：先免费真人试玩，按理解/核心乐趣/重玩反馈决定调整或停止，真实录屏后再评估发行，收入不作保证；旧守卫战保留为历史实验，重新立项需明确产品价值及存档兼容，不自动恢复旧代码。DOC-01 仍未整体关闭。

R12.82：三功能独立 Quality、Desktop、Gameplay 全部成功，组合候选保留原运行/测试 blob 并合并最新文档；待组合 SHA 质量与浏览器验收，不关闭真人、正式 CG 或原画风险。#54/#58 外部 4K 原包获取失败另行追踪。

R12.83–84：V3.109.0 主线 80eb69a 的 Quality、Desktop、Gameplay 与 Pages 全部成功；#54/#58 有效运行/测试 blob 已逐一核对一致并关闭重复 PR。原包下载失败与 VIS-01/VIS-02/ART-01/UX-01 不关闭；DOC-01 继续收敛，四份旧设计报告退役，保留独立原画/审批和回归历史。实际分支 refs 尚未删除。

## R12.92 · 真实浏览器视觉回归与像素诊断

R12.91 主线 `81bf2d9` 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45557278055) 成功；R12.89 `be66775` 的 [Desktop Visual Review](https://github.com/kunlong-luo/monster-apartment/actions/runs/45556397863) 两 job 成功，导航测试覆盖 PC 地图七路由、键盘焦点返回、手机 44px 入口与矮屏；独立场景 8 项通过。完整 [玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/45556397722) 核查时仍运行。大厅 DPR2 1648×928 实测 1.972、390×844 实测 1.010，均 filter/transform none，源图像素而非 CSS 是当前已测的清晰度瓶颈。新增四视口真实 JSON/PNG 留存及 CI 产物检查，详见[像素证据](../art-reviews/R12-01-REAL-BROWSER-PIXEL-EVIDENCE.md)；新结果独立核对。本轮未亲自打开截图、未取得新原画/签审、不变更运行代码和版本；#24/#16/#25 仍 open，综合 72 暂不提高。R12.93 优先按现行视觉合同准备 S02/S05/S06 原生独立场景及四人身份基准；不凭历史截图宣称画质已修复。

## R12.93 · 独立美术重制第一批

基线 `7056767` 的 [Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/45557615576) 与 [Pages](https://github.com/kunlong-luo/monster-apartment/actions/runs/45557718604) 已成功；[桌面](https://github.com/kunlong-luo/monster-apartment/actions/runs/45557615689) 和 [玩法](https://github.com/kunlong-luo/monster-apartment/actions/runs/45557615628) 核查时仍运行。R12.93 第一批（2026-11-25）实际生成 S02 六门中庭 PC 独立候选 v2，聊天原始 PNG 实测 1672×941 RGB、2528106 B、SHA-256 `c59fcb3fcf96faa0eb23a3051015090592c104412b8a049cfd0303287c0d384e`、本地计算 Git blob `bcb3d211792cce3613aa16e5d0475f0134b69639`（非已写入远端证明）。拟入库稳定路径 `art-sources/scenes/apartment/desktop-candidate-v2.png`，暂未传入 GitHub；本会话生成 PNG 可读，但当前连接的 Git blob 写入只接受 base64 文本，没有可用的大文件二进制直传桥接。禁止将拟定路径写成实际可用资源，禁止把未入库文件加入第 5 节库存或 manifest。原生尺寸低于 S02 ≥3296×1856 和目标 3840×2160，不执行插值超分晋级；手机独立原画尚未生成。现有两份已入仓六门研究图、六房索引、生产 review 状态、存档和 V3.109.0 均不变。

具体交付条件见[现行视觉合同](../design/R12-37-CURRENT-VISUAL-CONTRACT-2026-11-24.md)和[场景准入](../art-reviews/R12-02-SCENE-ART-INTAKE.md)。VIS-01/VIS-02/ART-01 不关闭，评分仍 72；下一批优先原图入库、独立竖版及其他地点，不假设新图已可上线。

R12.94 资源清退专项：用户要求先整理 public/art。实际 67 文件、56 媒体；已按 35 正常/回退 + 1 Pixi 回退 + 7 交互研究 + 10 离线研究候选 + 3 优先退役候选分类，最多拟减少公开目录 5756254 B。清单与执行条件见[资源总目录](../ART-RESOURCE-CATALOG.md) 第 4.1 节；未穷尽全部引用，不实际删除、移动图片或修改运行逻辑，S02 新 v2 PNG 仍未入库。先完成 3 张退役候选引用闭环，再处理离线研究与运行 review 路径，不因文件名误删有效素材。

R12.95：对 R12.94 资源分类实施第一批实际迁退：10 个离线研究 WebP 原 blob 移出 public，3 个旧肖像删除；public/art 56 → 43 媒体，减少 5756254 B；全仓媒体 144 → 141。核查 351 源/测试/工具、19 JSON/CSV 和 185 Markdown 的相关名称，保留生产和正常/审稿回退。源图、审批、存档不变，新增 CI 待确认。余下正常 review 路径、必要回退和历史设计参考继续按用途逐步迁名，S02 v2 新图仍未上传。详见[资源目录](../ART-RESOURCE-CATALOG.md)。

R12.96：将 public/art/a05 与 public/art/feature-postcards 两组历史命名迁为 decorations 与 postcards；5 个媒体、2 个来源清单原 Git blob 不变。同步 3 个 React 消费者、海报回退 E2E、转换脚本和来源工作流，保留 A05 验收 ID、截图目录、旧历史 SHA、来源与审批。351 个代码/工具/测试文件、185 个 Markdown、19 个资源 JSON/CSV 已做相关路径与文件名专项扫描。未改变玩法、布局、图片字节及存档；43 公开媒体、141 全仓媒体不变。新提交 CI/Pages/视觉结果独立验证。 剩余角色、封面、场景、房间及历史设计参考路径仍待独立核查。

R12.103 评分复核：正式已发布基线暂保持 72/100（17 架构 +18 文档资源 +15 功能存档 +10 视觉 +12 验证发布 +0 真人反馈）。候选已解决公开设计 PNG 与根目录散落图片，但未完成 CI/合并/Pages，不提前加分。待合并且同 SHA 通过 Quality 与 Pages，资源维可考虑 19/20（候选参考 73/100），仍需独立原画生产、人审、长循环、真人试玩、分支保护及动态引用/CSS 验证，85 分未达成。

## R12.104 · 现行职责与验收

现行评分仍为 72/100；候选具备提高资源维度至 19/20 的证据，但先完成浏览器验收、合并与同 SHA Pages，再更新正式评分。未登记重复媒体为零，已登记的月纱审稿重复组及人工原画批准仍有独立职责。

[美术资源总目录](../ART-RESOURCE-CATALOG.md)：完整迁移经过、失败修复和审计证据统一保存在资源总目录；清理前各文档的完整版本见 [372f26f 固定快照](https://github.com/kunlong-luo/monster-apartment/tree/372f26f28933050840b6c6f8ff5f18ed99075e44)。不再逐轮复制报告。

R12.105：CSS 级联风险与动态资源测试见 [架构审计](../CURRENT_ARCHITECTURE.md#r12105--css-与动态资源专项核查)；优先收口 PR #61，后续只处理有实际浏览器证据的样式覆盖，不把 !important 数量直接计为缺陷。不调整正式 72/100 评分，不删除有职责的 CSS 或媒体。

R12.106：召唤移动端同断点覆盖第一批收敛，详见 [架构](../CURRENT_ARCHITECTURE.md#r12106--召唤移动断点覆盖收敛候选)。PR #61 的 Quality、像素、独立场景通过，桌面/玩法尚未结束；PR #62 原 2e598b3 Quality 与像素通过，新增 CSS 候选须独立验收。正式评分保持 72/100；不再创建第三条验证分支。

R12.107：PR #61 四项候选验收均通过并已合并，完整玩法 199 通过、3 跳过、0 失败；同 SHA Pages 未确认前正式 72/100 不提高。PR #62 同步主线后待新 CI，详见[资源总目录](../ART-RESOURCE-CATALOG.md)。


2026-11-28 · U08 修复候选：基线 [186dfd3](https://github.com/kunlong-luo/monster-apartment/commit/186dfd3cb62eff03b42727f161e8908d507e0f57) 四项 PR CI 成功（Quality 46113515421、Desktop 46113515555、Pixel 46113515445、Gameplay 46113515485）。回读工坊 HUD/控制台、共享场景、仓库与市集/委托领域实现，发现晶核 HUD 仍读取未持久化的 newWorkshop 备用模型，控制台也可展示假材料/成品；改为有效快照或不可用，保留场景准备及既有存档保护。扩展现有 E2E 双端普通生产守恒、损坏档跨页、真实居民晶核消耗、高额及特别委托同日结算、水汽采购、设备暂存/共享晶核及跨页刷新；新增断言是待运行预期，不是验收结果。未改变引擎、保存键、经济、依赖或路由。全仓审计、真实双端及同 SHA CI 待完成；U08 仍候选，不进入 U09，PR 保持 Draft、不合并不发布不重评。

2026-11-28 · U08 补充修复候选：前一 [f8ddd2a](https://github.com/kunlong-luo/monster-apartment/commit/f8ddd2ad246e343e2a2bc4342008507860c64d65) 四项 CI 查询时 in_progress（46117735953/46117735949/46117735934/46117735938），未视为通过。继续回读共享 Zustand、Dexie 备份、事务锁、物理自动生产、手动结算与 Pixi/电影式设备表现：自动累计产量非库存，设备暂存非晶核；电影式未就绪仍显示备用设备的暂存/预测，精密建造与情境面板熔炉仍用 stored 数值。限制库存/预测与设备操作到就绪快照，熔炉明确直入仓库，补既有 Vitest 与损坏档断言；不新增文件、不改领域规则。当前环境 Git 无法解析 github.com，未本地运行；全仓审计未穷尽、新 SHA 四项 CI 独立验证，U08 仍候选，不进入 U09，不合并、不发布、不重评。

2026-11-29 · U08 第三次修复候选：基线 [df5a070](https://github.com/kunlong-luo/monster-apartment/commit/df5a0706327af6bb97565e03acfec65322648ad3) 四项 workflow 完成；[Quality](https://github.com/kunlong-luo/monster-apartment/actions/runs/46117827645/job/140895493321) 63 文件/304 Vitest，11 项 stage-diff，类型/Lint/静态导出/Pixi 成功；[Pixel](https://github.com/kunlong-luo/monster-apartment/actions/runs/46117827632) 成功。[Desktop 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46117827705/job/140895570116) 33 passed/1 failed，[Gameplay 原始日志](https://github.com/kunlong-luo/monster-apartment/actions/runs/46117827643/job/140895570419) 204 passed/3 skipped/1 flaky；均指向现有 R10.6 肖像回退测试 line 1099，naturalWidth=0。依据源码，初始 portrait tier 可能先于 art index 或替换图片解码完成；未独立复现生产缺陷。现有 E2E 增加真实 404 响应等待、回退 src 和异步解码完成断言，保留原档及 art tier 验证、不关闭 failOnFlakyTests。仅现有一份 spec 与两份文档，不改运行代码、资源、经济或存档。新 SHA 四项 CI 和剩余全仓专项仍待核，U08 不关闭、不进入 U09、不合并、不发布、不重评。

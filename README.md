# 星际火力网：异星防线 · STARFIRE GRID

100% 原创科幻竖屏 9:16 站桩肉鸽弹幕闯关游戏 —— 参照《喵塔叠叠乐》全平台商业化发布体系构建，完整集成 **5 大主线关卡 + 无尽星渊**、**6 大原创武装 23 项质变词条**、**机甲四大芯片纳米洗练**、**7 大 IAA 激励广告商业接口**，以及由 **OhMyGame Studio** 驱动的 **Lyria 3.5 科幻原声配乐** 与 **Gemini 3.8 Flash TTS 中文战术语音**。

## 在线试玩（五端线上直玩 · 三云容灾）

- **GitHub Pages**：https://pan-yee.github.io/ai-game-fire/
- **Netlify**：https://starfire-panyee.netlify.app/
- **Cloudflare Pages**：https://ai-game-fire.pages.dev/
- **itch.io（已公开上线 · HTML5 网页直玩）**：https://pan-yee.itch.io/starfire-grid-xeno-frontier
- **Game Jolt（已公开上线 · HTML5 网页直玩）**：https://gamejolt.com/games/starfire-grid-xeno-frontier/1125218
- **TapTap 小游戏（审核中 · App ID `1124941`）**：https://developer.taptap.cn/v3/550617/app/1124941/store/update （版本 `V-20261203` · 小游戏包 `690316` 已绑定 · 10/10 资料与 12+/AI/隐私资质已提交审核）
- **CrazyGames（Draft · QA 已就绪）**：https://developer.crazygames.com/games/f25e77f0-be22-4f20-860e-46a5577db7a9 （21 文件扁平 H5 包已上传，待桌面浏览器点击 `Go to QA → Continue` 解锁 Details）
- **全平台发布包与原声母带下载（微信 / 抖音 / 小红书 / TapTap / itch.io / CrazyGames）**：[GitHub Release v1.0.0](https://github.com/pan-yee/ai-game-fire/releases/tag/v1.0.0)

## 核心商业化特色

- **100% 版权合规原创科幻题材**：零丧尸、零血腥、零第三方雷同命名，内置自动化合规词库回归测试（`npm test`）。
- **爽感拉满的站桩肉鸽构筑**：前 30 秒双升级，星核脉冲分裂弹、等离子熔核火海、液氮绝对冰封、超导脉冲电弧、磁悬浮破阵钻机、三架浮游翼炮自由组合，支持点击锁定 Boss 集火（+15% 增伤）与满能释放「轨道星核歼灭炮」。
- **深度局外养成与 IAA 混变闭环**：四大机甲芯片槽 5 品质洗练、六大武装图鉴里程碑升级、4 套全局增伤涂装；`src/platform/adSdk.ts` 自动桥接微信 `wx.createRewardedVideoAd` / 抖音 `tt.createRewardedVideoAd` 与 Web 激励预览层。
- **极致轻量包体与 60fps 稳帧**：内置对象池 + 空间哈希网格碰撞引擎；含 5 张高清原画/战场图 + 2 首 Lyria 3.5 BGM + 2 条中文语音的微信/抖音/小红书小游戏整包仅 **2.25 MB / 4.00 MB**。

## 全平台构建、测试与发布命令

```bash
npm install
npm run dev          # 本地开发预览 (http://127.0.0.1:5173)
npm run build:all    # 一键构建 H5、TapTap、微信、抖音、小红书全部 5 端包体并校验 ≤ 4MB
npm test             # 运行合规词库、资源完整性、4MB 主包预算与推广物料自动化测试
```

更多商店过审资料、9 端发布矩阵与社媒推广文案见：[docs/RELEASE_AND_PROMOTION.md](docs/RELEASE_AND_PROMOTION.md)、[docs/SOCIAL_PROMO_KIT.md](docs/SOCIAL_PROMO_KIT.md) 与 [CHANGELOG.md](CHANGELOG.md)。

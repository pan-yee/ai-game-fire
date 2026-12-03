# 《星际火力网：异星防线》全平台发布与商店资料手册 (`v1.0.0`)

> 参照《喵塔叠叠乐》多平台发布体系构建，完整接入 OhMyGame Studio 画布、`__OHMYGAME_PLAYTEST__` 确定性试玩桥接、**Lyria 3.5** 科幻原声配乐与 **Gemini 3.8 Flash TTS** 中文战术指挥官语音。
> 在线试玩：**[GitHub Pages](https://pan-yee.github.io/ai-game-fire/)** · **[Netlify](https://starfire-panyee.netlify.app/)** · **[Cloudflare Pages](https://ai-game-fire.pages.dev/)**
> 仓库与发布包：**[GitHub Repository](https://github.com/pan-yee/ai-game-fire)** · **[GitHub Release v1.0.0](https://github.com/pan-yee/ai-game-fire/releases/tag/v1.0.0)**
> 配套宣发文档：**[海内外一键推广文案包](SOCIAL_PROMO_KIT.md)** · **[版本日志](../CHANGELOG.md)**

---

## 1. 全平台发布总览（9 端矩阵）

| 平台 | 产物 / 标识 | 体积 | 当前状态 | 交付/上架方式 |
| :--- | :--- | :--- | :--- | :--- |
| **GitHub Pages** | `gh-pages` (`dist/` + `og-cover.jpg`) | 2.25 MB | **已上线（HTTP 200）** | https://pan-yee.github.io/ai-game-fire/ （OpenGraph/PWA/SEO 就绪） |
| **Netlify** | `starfire-panyee` | 2.25 MB | **已上线（HTTP 200）** | https://starfire-panyee.netlify.app/ （公开免登录） |
| **Cloudflare Pages** | `ai-game-fire` | 2.25 MB | **已上线（HTTP 200）** | https://ai-game-fire.pages.dev/ （边缘缓存 + 三源容灾） |
| **微信小游戏** | `minigame/` (`wechat-minigame-1.0.0.zip`) | **2.25 MB / 4 MB** | **打包与 4MB 预算校验通过** | 微信开发者工具导入 `minigame/` 或填入真实 AppID 后执行 `npm run upload:wechat` |
| **抖音小游戏** | `douyin-minigame/` (`douyin-minigame-1.0.0.zip`) | **2.25 MB / 4 MB** | **打包与 4MB 预算校验通过** | 字节开发者工具导入 `douyin-minigame/`，已集成 `tt` 激励广告与分享接口 |
| **小红书小游戏** | `dist-platforms/xiaohongshu/` (`xiaohongshu-minigame-1.0.0.zip`) | **2.25 MB / 4 MB** | **打包与 4MB 预算校验通过** | 执行 `npm run build:xiaohongshu` / `npm run upload:xiaohongshu` |
| **TapTap 小游戏** | App ID `1124941` · 包 ID `690316` (`taptap-h5-1.0.0.zip`) | **2.14 MB** | **审核中（版本 `V-20261203` · 过审后立即发布）** | [TapTap 后台](https://developer.taptap.cn/v3/550617/app/1124941/store/update) 协议已签、10/10 商店图包+小游戏包+AI/12+适龄/隐私声明均已提审 |
| **itch.io** | Project `5506953` · `starfire-grid-h5-1.0.0.zip` | **2.19 MB** | **已公开上线（HTTP 200 · 450×800 网页直玩）** | https://pan-yee.itch.io/starfire-grid-xeno-frontier |
| **Game Jolt** | Game `1125218` · `starfire-grid-h5-1.0.0.zip` | **2.19 MB** | **已公开上线（HTTP 200 · 450×800 网页直玩）** | https://gamejolt.com/games/starfire-grid-xeno-frontier/1125218 |
| **CrazyGames** | `f25e77f0-be22-4f20-860e-46a5577db7a9` | **2.20 MB** | **Step 1 完成（21 扁平文件已传）& QA 可玩（Draft）** | [CrazyGames 后台](https://developer.crazygames.com/games/f25e77f0-be22-4f20-860e-46a5577db7a9) 需在桌面 Chrome/Edge 点击 `Go to QA → Continue` 跨源回传后解锁 Details 并上传 `release/promo/cg-*.jpg` 提交 |

---

## 2. 一键构建、测试与上传命令

```powershell
# 1. 一键构建 H5、TapTap、微信、抖音、小红书全部 5 端产物与 ZIP（自动校验 ≤ 4MB）
npm run build:all

# 2. 运行全端自动化测试（商业防侵权词库扫描 + 资产完整度 + 4MB 预算 + 推广图包校验）
npm test

# 3. 本地试玩服务 (http://127.0.0.1:4173)
npm start

# 4. 微信小游戏二级深度加固 & CI 密钥上传（先替换 minigame/project.config.json 中的 appid）
$env:WECHAT_UPLOAD_KEY = "你的私密路径\private.<appid>.key"
npm run upload:wechat

# 5. 小红书小游戏 CLI 上传
$env:XHS_APPID = "你的小红书AppID"
$env:XHS_UPLOAD_TOKEN = "你的小红书Token"
npm run upload:xiaohongshu
```

---

## 3. 合规商店资料库（100% 原创科幻 · 0 侵权 0 血腥）

### 国内平台（微信小游戏 / 抖音 / 小红书 / TapTap）
- **推荐过审名称**：`星际火力网`（副标题：`异星防线`）
- **一句话简介（≤30 字）**：`单手爽刷科幻站桩肉鸽射击！量子分裂弹幕迎战异星虫潮`
- **推荐类目**：`射击` / `塔防肉鸽` / `休闲动作`
- **推荐标签**：`肉鸽射击`、`弹幕塔防`、`科幻机甲`、`单手爽游`、`闯关`、`无尽模式`

### 海外平台（itch.io / Game Jolt / CrazyGames / Poki）
- **Title**：`STARFIRE GRID: Xeno Frontier — Sci-Fi Roguelike Turret Bullet-Hell`
- **Short Tagline**：`One-hand sci-fi turret roguelike! Evolve quantum split-shots, magma fields, cryo lances & orbital ion arcs against alien swarms!`
- **Tags (10)**：`roguelike`, `tower-defense`, `bullet-hell`, `sci-fi`, `shooter`, `mecha`, `html5`, `casual`, `arcade`, `singleplayer`

---

## 4. 商店图包清单 (`release/promo/`)
1. `og-cover.jpg`（`1200×630`）：OpenGraph / 社媒分享横版封面
2. `itch-cover.jpg`（`630×500`）：itch.io 标准商店封面
3. `icon-512.png`（`512×512`）：微信 / 抖音 / 小红书 / TapTap / PWA 方形应用图标
4. `xhs-cover.jpg`（`900×1200`）：小红书 3:4 竖版封面
5. `banner-1920x1080.jpg`（`1920×1080`）：TapTap / Game Jolt 16:9 宣传头图
6. `cg-landscape-16x9.jpg`（`1920×1080`）、`cg-portrait-2x3.jpg`（`800×1200`）、`cg-square-1x1.jpg`（`800×800`）：CrazyGames 三规格官方封面图包
7. `screenshots/01-lobby.png` ~ `05-commercial-art-gallery.png`：5 张实机高清截图（大厅、武装图鉴、升级三选一、熔核+钻机实机战斗、5张商业原画画廊）
8. `taptap-screenshots/tap-shot-01.png` ~ `tap-shot-05.png`：5 张 TapTap 专用 `720×1280` 竖屏商店实机截图
9. `canvas/assets/audio/bgm_battle_master.mp3` & `bgm_lobby_master.mp3`：由 **Lyria 3.5** 生成的 3 分钟完整无损原声母带（同步附于 GitHub Release `v1.0.0`）

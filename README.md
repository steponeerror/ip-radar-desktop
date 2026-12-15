# IP Radar Desktop

<p align="center">
  <a href="https://ipradar.huxiao0207.dpdns.org"><img src="https://img.shields.io/badge/%F0%9F%93%A1_Live_Demo-ipradar.huxiao0207.dpdns.org-FF6B35?style=for-the-badge" alt="Live Demo"></a>
</p>

[简体中文](#简体中文) | [English](#english)

<p align="center">
  <img src="assets/hero.png" alt="IP Radar Desktop — multi-IP lookup with consensus badges">
</p>

## 简体中文

**IP Radar 的官方桌面伴侣。** 托盘常驻,全局快捷键(`Ctrl/Cmd+Alt+I`)唤起 → 自动读取剪贴板中的 IP → 多源并行查询 → 弹窗展示完整画像。安全运维的贴身 IP 情报入口。

- **一键即查** —— 复制 IP 后按下快捷键,剪贴板中的 IP(单个或一批,上限可在设置中调整)直接出结果,无需粘贴确认
- **划词查询(仅 Windows)** —— 无需先复制:选中文本后直接按快捷键,自动捕获选区优先查询其中的 IP;选区无 IP 时回退剪贴板
- **多源并列** —— 查询你自部署的 [IP Radar](https://github.com/steponeerror/ip-radar) server(verdict / 置信度 / geo / ASN / 分类证据),同时并列 [AbuseIPDB](https://www.abuseipdb.com/) 云端信誉;源互相隔离,一个挂了另一个照常
- **源可插拔** —— 新增查询源 = 在 `src/sources/` 加一个文件,零注册代码
- **多 IP 批量** —— 从日志/告警里复制的一串 IP 一次全查,紧凑列表点击展开详情,verdict 徽章一目了然
- **多平台** —— Linux / macOS / Windows 三平台构建,轻量(Tauri 2)

<p align="center">
  <img src="assets/detail.png" alt="Expanded IP detail — source cards with evidence">
</p>

### 浏览器扩展(Chrome / Firefox)

同一套查询能力的浏览器版,不必安装桌面程序:点工具栏图标弹出 600px 小窗口,或以分页打开。查询在后台运行,关闭弹窗不会中断。

- **右键查询** —— 在任意网页选中文本 → 右键「用 IP Radar 查询选取的 IP」,自动提取其中完整的 IPv4 / IPv6 并立即开始查询
- **批量与双源** —— 一批默认最多 100 个 IP(可调);IP Radar server 整批流式接收,AbuseIPDB 逐个查询并处理 429 冷却与额度,两个来源互不影响
- **查询记录** —— 按批保存(默认 20 批 / 7 天,可调);可按 IP、地区、ISP、总判定、AbuseIPDB 分数筛选,并按分数或判定(恶意优先)排序
- **导出与复用** —— 前端生成 CSV(UTF-8 BOM,防公式注入);一键复制筛选或勾选的 IP 清单(一行一个,可直接贴进防火墙封锁清单);「带回查询」把记录中的 IP 填回查询页
- **便捷操作** —— `Alt+Shift+R` 打开扩展;打开时自动读取剪贴板里的 IP 清单;繁体中文 / 简体中文 / English;深色 / 浅色主题

<p align="center">
  <img src="assets/extension-history.png" width="380" alt="浏览器扩展 — 查询记录、筛选与排序、复制 IP">
  &nbsp;
  <img src="assets/extension-detail.png" width="380" alt="浏览器扩展 — 展开的来源详情">
</p>

**安装**

- **Chrome / Edge 等 Chromium 浏览器** —— 从 [Releases](../../releases) 下载 `IP.Radar.Chrome_v<版本>.zip` 并解压(macOS 双击、Windows「全部解压缩」都会自动生成同名文件夹)→ 打开 `chrome://extensions`,开启「开发者模式」→「加载已解压的扩展程序」→ 选择**直接包含 `manifest.json` 的那个文件夹**。更新时解压新版覆盖同一文件夹,再按扩展卡片上的重新加载
- **Firefox** —— 下载经 AMO 签名的 `IP.Radar.Firefox_v<版本>.xpi`,在 `about:addons` 选「从文件安装附加组件」;之后随 GitHub 正式 Release 自动更新

在扩展的「设置」页填入 Server URL、IP Radar API key 与 AbuseIPDB API key(与桌面版相同)。首次查询新的 server 时浏览器会请求该主机的访问权限。完整说明见 [extension/README.md](extension/README.md)(繁体中文)。

### 安装

**macOS —— 推荐 Homebrew**

```bash
brew install --cask steponeerror/ipradar/ip-radar-desktop
```

更新:`brew upgrade --cask ip-radar-desktop`。仅支持 Apple Silicon(arm64)Mac。

次选:从 [Releases](../../releases) 下载 `.dmg`,将应用拖入 Applications 后打开。macOS 构建对完整 `.app` 做 ad-hoc 签名以保证包内资源完整性,但尚无 Developer ID 签名或 Apple 公证。首次打开下载的应用仍可能被 Gatekeeper 拦截;确认来源可信后,在「系统设置 → 隐私与安全性」中选择「仍要打开」。

若提示「已损坏」,请勿直接清除隔离属性。可先验证安装后的包:

```bash
codesign --verify --deep --strict --verbose=2 "/Applications/IP Radar Desktop.app"
```

旧版 0.1.14 DMG 可能只有 linker 临时签名、缺少资源封装签名,验证会失败;请使用修复后的构建。Ad-hoc 签名不等于 Apple 信任认证,面向公众免手动放行的发行仍需 Developer ID 和公证。

**Windows**

从 [Releases](../../releases) 下载便携版 `.exe`(免安装,双击即用)。未签名,SmartScreen 弹「已保护你的电脑」时点「更多信息 → 仍要运行」。

**Linux**

暂无安装包,请[从源码构建](#从源码构建)。

### 配置

打开设置(窗口右上角齿轮):

- **Server URL** —— 指向你自部署的 ip-radar(默认 `http://127.0.0.1:8000`)
- **IP Radar API key** —— 新版 server 对跨源程序化查询要求 Bearer key:浏览器打开 `{serverUrl}/admin` → API Keys → 签发后粘贴到此处(旧版无鉴权 server 不填也可用)
- **AbuseIPDB API key** —— 免费额度 1000 次/天,在 [abuseipdb.com/account/api](https://www.abuseipdb.com/account/api) 申请
- 快捷键、单次最大查询数、语言、源开关、开机自启等均可在设置中调整

### 已知限制

- 终端与内嵌终端(如 VSCode 终端)请先复制再按热键(模拟复制在这些场景不可靠)

### 从源码构建

```bash
# Linux 依赖
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev

npm ci
npm run tauri build
```

### 许可

[AGPL-3.0](LICENSE)。主项目 [IP Radar](https://github.com/steponeerror/ip-radar) 同许可。

## English

**The official desktop companion for IP Radar.** Lives in your tray: press the global hotkey (`Ctrl/Cmd+Alt+I`) → IPs on your clipboard are read automatically → multiple sources are queried in parallel → a popup shows the full profile. Your at-hand IP intelligence entry for security operations.

- **Clipboard-to-verdict** — copy an IP (or a whole list, cap configurable), press the hotkey, results appear — no pasting, no confirmation
- **Selection lookup (Windows only)** — no copying needed: select text and press the hotkey; the selection is captured and queried first, falling back to the clipboard when it holds no IPs
- **Parallel multi-source** — queries your self-hosted [IP Radar](https://github.com/steponeerror/ip-radar) server (verdict / confidence / geo / ASN / per-classification evidence) alongside [AbuseIPDB](https://www.abuseipdb.com/) cloud reputation; sources are isolated — one failing never blocks the other
- **Pluggable sources** — adding a query source is dropping one file into `src/sources/`, zero registration code
- **Batch lookups** — a list of IPs copied from logs or alerts is queried in one shot; compact rows expand into full detail views with verdict badges
- **Cross-platform** — Linux / macOS / Windows builds, lightweight (Tauri 2)

<p align="center">
  <img src="assets/detail.png" alt="Expanded IP detail — source cards with evidence">
</p>

### Browser extension (Chrome / Firefox)

The same lookups in your browser, no desktop install needed: the toolbar icon opens a 600px popup, or open it in a tab. Lookups run in the background, so closing the popup never interrupts them.

- **Right-click lookup** — select text on any page → right-click "Look up selected IPs with IP Radar"; whole IPv4 / IPv6 addresses are extracted and the lookup starts at once
- **Batches, two sources** — up to 100 IPs per batch by default (configurable); the IP Radar server streams the whole batch while AbuseIPDB is queried per IP with 429 cooldown and quota handling; one source failing never blocks the other
- **History** — saved per batch (20 batches / 7 days by default, configurable); filter by IP, region, ISP, consensus verdict or AbuseIPDB score, and sort by score or verdict (malicious first)
- **Export and reuse** — CSV built in the browser (UTF-8 BOM, formula-injection safe); copy the filtered or ticked IPs one per line, ready for a firewall block list; "Re-query" sends history IPs back to the query tab
- **Conveniences** — `Alt+Shift+R` opens the extension; an IP list on the clipboard is picked up on open; Traditional / Simplified Chinese and English; dark / light theme

<p align="center">
  <img src="assets/extension-history.png" width="380" alt="Browser extension — history with filter, sort and copy">
  &nbsp;
  <img src="assets/extension-detail.png" width="380" alt="Browser extension — expanded source details">
</p>

**Install**

- **Chrome, Edge and other Chromium browsers** — download `IP.Radar.Chrome_v<version>.zip` from [Releases](../../releases) and extract it (double-click on macOS or "Extract All" on Windows both create a folder named after the zip) → open `chrome://extensions`, turn on Developer mode → "Load unpacked" → pick **the folder that directly contains `manifest.json`**. To update, extract the new version over the same folder and press reload on the extension card
- **Firefox** — download the AMO-signed `IP.Radar.Firefox_v<version>.xpi` and use "Install Add-on From File" in `about:addons`; later versions update automatically from published GitHub Releases

In the extension's Settings tab, enter the Server URL, IP Radar API key and AbuseIPDB API key (same as the desktop app). The browser asks for access to a new server host on its first lookup. Full details: [extension/README.md](extension/README.md) (Traditional Chinese).

### Install

**macOS — Homebrew recommended**

```bash
brew install --cask steponeerror/ipradar/ip-radar-desktop
```

To update: `brew upgrade --cask ip-radar-desktop`. Apple Silicon (arm64) Macs only.

Fallback: download the `.dmg` from [Releases](../../releases), drag the app into Applications, then open it. macOS builds ad-hoc sign the complete `.app` to seal its resources, but do not yet have Developer ID signing or Apple notarization. Gatekeeper may still block the first launch of a downloaded app; if you trust its source, use **System Settings → Privacy & Security → Open Anyway**.

If macOS reports that the app is damaged, verify the installed bundle before removing any quarantine attributes:

```bash
codesign --verify --deep --strict --verbose=2 "/Applications/IP Radar Desktop.app"
```

The original 0.1.14 DMG can fail this check because it has only a linker-generated signature with no resource seal; use a repaired build. Ad-hoc signing does not establish Apple trust. Public distribution without a manual exception requires Developer ID signing and notarization.

**Windows**

Download the portable `.exe` (no installer, double-click to run) from [Releases](../../releases). Unsigned — when SmartScreen says "Windows protected your PC", choose "More info → Run anyway".

**Linux**

No packages yet — [build from source](#build-from-source).

### Configuration

Open settings (gear icon, top right):

- **Server URL** — points to your self-hosted ip-radar (default `http://127.0.0.1:8000`)
- **IP Radar API key** — newer servers require a Bearer key for cross-origin programmatic queries: open `{serverUrl}/admin` in a browser → API Keys → issue one and paste it here (older servers without auth work with no key)
- **AbuseIPDB API key** — free tier is 1,000 checks/day, apply at [abuseipdb.com/account/api](https://www.abuseipdb.com/account/api)
- Hotkey, max IPs per query, language, source toggles and autostart are all configurable

### Known limitations

- In terminals and embedded terminals (e.g. the VSCode terminal), copy first and then press the hotkey (simulated copy is unreliable there)

### Build from source

```bash
# Linux deps
sudo apt install libwebkit2gtk-4.1-dev build-essential curl wget file libxdo-dev libssl-dev libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev

npm ci
npm run tauri build
```

### License

[AGPL-3.0](LICENSE). Same license as the main project [IP Radar](https://github.com/steponeerror/ip-radar).

### macOS packaging verification

On macOS, run `npm run tauri build -- --bundles dmg`, then:

```bash
bash scripts/verify-macos-dmg.sh src-tauri/target/release/bundle/dmg/*.dmg
```

CI runs this check on pull requests and before release uploads. It verifies the DMG checksum and the signature of the app inside the mounted image. It does not assert Gatekeeper acceptance. Test a browser-downloaded (quarantined) copy separately for first-launch behavior. Never disable Gatekeeper globally to validate a release.

The macOS-only `src-tauri/tauri.macos.conf.json` enables ad-hoc signing (`-`). For Developer ID distribution, configure a real signing identity and Apple notarization credentials following the [Tauri macOS signing guide](https://v2.tauri.app/distribute/sign/macos/), then verify with `spctl --assess --type execute --verbose=4` and `xcrun stapler validate` in addition to the integrity check.

### macOS DMG layout in CI

The macOS release and test build steps set `TAURI_BUNDLER_DMG_IGNORE_CI=true`
so Tauri runs its Finder layout step even when GitHub sets `CI=true`.
`src-tauri/tauri.macos.conf.json` fixes the installer window at 660×400,
with the app on the left and the Applications shortcut on the right;
Tauri's bundled DMG script uses 128-point icons.

Release verification uses `scripts/verify-macos-dmg.sh <dmg> --require-layout`
to reject images without Finder layout metadata (`.DS_Store`) or the
Applications shortcut, in addition to validating the app signature. This
metadata-presence check is not a pixel-level visual test. The layout step
requires working Finder automation on the macOS runner; a failure stops the
build rather than silently uploading a default-layout DMG.

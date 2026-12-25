# CarPlay v8.2 QCA for Tesla INFOZ (2026.26.200.11)

Tesla Model 3 MCU（INFOZ 2026.26.200.11）上的
QCA6595 独立热点 CarPlay 接收端（版本 1.0.2+qca.8.2），`/var` 布局 + bind，不改只读根分区。

## 优化项目

| 优化项目 | 实现效果 |
|---|---|
| 原车应用集成 | 原生应用抽屉入口，支持 Dock 栏快捷启动 |
| 无线自动连接 | 首次配对后自动连接，无需开启 iPhone 热点 |
| 原车蓝牙复用 | 无需额外蓝牙适配器或外接盒子 |
| 5 GHz Wi-Fi 优先 | 优先使用高速无线连接，支持自动回退 |
| 60 FPS 支持 | 优先硬件解码，提升地图滑动和动画流畅度 |
| 动态分辨率 | 支持小窗、全屏动态适配，充分利用屏幕空间 |
| 低延迟触控 | 优化触控采样、事件传输和画面响应，支持多点触控 |
| 音频支持 | 支持音乐、导航播报及自动降低背景音乐音量 |
| 麦克风接入 | 支持 Siri 语音交互及通话音频上行 |
| 车辆定位 | 支持向 iPhone 提供原车 GPS 定位数据 |
| 自动重连 | 优化蓝牙断连、会话超时及异常恢复机制 |
| 原车风格界面 | 简洁的连接引导，支持日夜模式切换 |
| 运行状态监控 | 实时查看连接状态、帧率、网络及异常信息 |
| 原车声道（8.2） | 识别原厂 audiod 路由，复用通往车内 SINK_CABIN 的 mediaserver；无可用路由时申请并核实归属 |
| 原车音乐暂停（8.2） | 检测到原车音乐正在播放时尝试一次原厂暂停，确认暂停或停止后再接入；不循环暂停 |

## 目录

- `README-v8.1-qca-full.md` — 从 0 开始的逐行安装/升级/回退操作（8.2 只需替换 `carplay-d`）
- `carplay-d` — 接收端（`1.0.2+qca.8.2`）
- `start.sh` / `stop.sh` / `check.sh` / `bt-type`
- `web/` — `http/index.html`、`config`、`webapp.json`、`websocket.json`、`icon.png`
- `firewall.d/carplay.iptables` — 应用网络策略（WLAN1 上 TCP 7000/7011/7012、
  UDP 音频 7020:7027、语音上行 7028:7029、DHCP 67/68）
- `source/` — 构建源码与 v8.2-vs-v8.1 diff、`tests/`
- `SHA256SUMS` — 全部文件校验（`sha256sum -c SHA256SUMS`）

## 关键校验值

| 文件 | SHA-256 |
|---|---|
| `carplay-d` | `49b7ab9684fede170e41caf78f419a2fbb88f52d2051905cc3dc41b3fe6566fc` |
| `web/http/index.html` | `1047f88cad959f8de476317633b7bb99231ceedc50effb3caac7df91f962ff40` |
| `web/webapp.json` | `5ebfea3f910c98d479412681dd9bced92fd14fa545dbba521b8271c96e286b32` |
| `firewall.d/carplay.iptables` | `74c8bee672a8f1933596d19a5abf1dbe0e4c85230a2177657add1c90ecbeb1c7` |
| `start.sh` | `410866a5a3117c62760268fbc995048fe8dc200eddbc522850c198e07cca607e` |

## 8.1 → 8.2 改动

只有 `carplay-d` 变化（35,097,424 B）。以下全部沿用 8.1：`start.sh` / `check.sh` /
`stop.sh` / `bt-type` / `web/*` / `firewall.d/*`。**不要用包内的 `web/webapp.json`
覆盖车上文件**（包内为 `allowInDrive: false`，车上应为 `true`）。

- **原车声道**：从非静音媒体采样开始，核对原厂 `audiod` 的 stream-dump（stream、owner、
  pcm、enabled、sink、role）。优先复用通往 `SINK_CABIN` 的 mediaserver；没有可用路由且
  状态允许时，用带本次进程号的所有者申请，收到应答后重新读取并核实。提示流单独走
  `plug:app_out_announcement`。另有音乐暂停确认、播放期间复查和退出清理。
- **与其它音源配合**：识别到原车媒体管理器 / a2dp / chromium-app 的车内路由时，通过私有
  本地通道读取 `GUI_phoneCallActive` 与 `GUI_mediaPlaybackStatus`（`GUIPlaybackStatusNameMap`
  0 Stopped / 1 Playing / 2 Paused），GPS 通道与媒体状态分开。检测到其他音乐在播放时只
  尝试**一次**原厂 `pauseMedia()`；约 160ms 后随下一个有效音频块首次复查，此后约每秒复查。
  原厂音乐确认暂停或停止后继续申请/复用；仍在播放则等待，绝不循环暂停。
- **释放与回退**：多条流共用一份路由；全部停止、持续静音或无块约 2 秒、页面关闭、断线、
  停服务时按使用情况释放；释放前核对归属，只释放自己申请的 mediaserver；复用的流不释放。

**测试**：打开右上角「日志」并开启「原车声道」，在 iPhone CarPlay 播放音乐。先让 QQ 音乐 /
蓝牙音乐播放，再从 CarPlay 播放一首歌，观察原车音乐是否被暂停一次、CarPlay 是否出声。
播放中切回音乐源，接收端下次检查会让出路由。重新请求可暂停 CarPlay 音乐超过 2 秒再播放。

**查看状态**：

```bash
nsenter --net=/var/run/netns/chromium curl -fsS --max-time 3 \
  http://127.0.0.1:49530/api/status | jq '{version,phase,audio,cabin}'
grep -a 'CarPlay media route' /var/log/carplay/current | tail -n 15
```

`cabin.media_route`：`idle` / `pausing` / `owned` / `shared` / `music_active` /
`call` / `busy` / `focus_unavailable` / `unavailable` / `release_failed`。

## 安装摘要

完整步骤见 `README-v8.1-qca-full.md`；简要：

1. 解压到 PC，改占位符 `<解压目录>`、`<你的SSH私钥路径>`、`<车机IP>`。
2. 上传 `carplay-d`、脚本、`web/*`、`firewall.d/carplay.iptables` 到车机
   `/var/car-menu/stage-v81/`（8.2 只需上传 `carplay-d` 到 `/var/car-menu/stage-v82/`）。
3. 车机 `bash /var/car-menu/carplay-v5/stop.sh` → 替换
   `$B/carplay-d`、`$B/exec/carplay-d`、`$B/start.sh`/`check.sh`/`stop.sh`、
   `$B/web-apps-merged/carplay.native/http/index.html`、`webapp.json`（保持
   `allowInDrive: true`）→ 补 iptables（TCP 7000/7011/7012、音频 7020:7027、
   语音上行 7028:7029、DHCP 67/68）→ `bash /var/car-menu/carplay-v5/start.sh`。
4. 重启 QtCar 后在应用抽屉打开 CarPlay；右上角「日志」可开麦克风/定位/原车声道。

### MFi 身份（不随仓库分发）

`identity.pk8` 与 `certificate.p7b` 是设备级 MFi 身份（含私钥），需自备并放到
`/var/car-menu/carplay-d/data/offline-mfi/`（`bt:bt` 0600）。详见
`README-v8.1-qca-full.md` 的「MFi 身份」一节。

## 回退 / 清理

卸载 `exec`、`/usr/tesla/UI/assets/web-apps`、`/etc/sandbox.d/vars`、
`/usr/bin/bt-type` 的 bind、删除 `/var/car-menu/carplay-v5`、
`/var/car-menu/carplay-d`、`/var/log/carplay`、恢复 iptables 规则，重启车机
即回到原厂状态（全部改动都在 `/var` 布局，未写只读根分区）。

## 说明

- 仅适用于 2026.26.200.11 INFOZ x86_64、前排蓝牙 BTQC6595（无 TCU）实车。
- 原厂 `/usr` 只读、`/var` noexec：脚本必须以 `bash ...` 调用，`carplay-d`
  经 `/var/car-menu/carplay-v5/exec` 的 `bind + remount,bind,exec` 运行。
- 日志目录为 `/var/log/carplay`（原厂 AppArmor 只放行此路径给 log 用户）。
- `web/webapp.json` 的 `allowInDrive` 已设为 `true`（官方包为 `false`）。
- 不提供任何服务端、第三方固件修改或联网功能；仅做本地无线 CarPlay 接收。

## 视频演示

**地图滑动（低延迟触控）**

![CarPlay 地图滑动](docs/carplay-01-scroll.gif)

**小窗 / 全屏切换（动态分辨率）**

![CarPlay 大小屏切换](docs/carplay-02-window.gif)

## 合作者

感谢合作者 佳昊 的贡献。

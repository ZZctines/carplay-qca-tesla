# CarPlay v8.1 QCA for Tesla INFOZ (2026.26.200.11)

Tesla Model 3 MCU（INFOZ 2026.26.200.11）上的
QCA6595 独立热点 CarPlay 接收端（版本 1.0.2+qca.8.1），`/var` 布局 + bind，不改只读根分区。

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

## 目录

- `README-v8.1-qca-full.md` — 从 0 开始的逐行安装/升级/回退操作
- `carplay-d` — 接收端（`1.0.2+qca.8.1`）
- `start.sh` / `stop.sh` / `check.sh` / `bt-type`
- `web/` — `http/index.html`、`config`、`webapp.json`、`websocket.json`、`icon.png`
- `firewall.d/carplay.iptables` — 应用网络策略（WLAN1 上 TCP 7000/7011/7012、
  UDP 音频 7020:7027、语音上行 7028:7029、DHCP 67/68）
- `source/` — 构建源码与 v8.1-vs-v8.0 diff、`tests/`
- `SHA256SUMS` — 全部文件校验（`sha256sum -c SHA256SUMS`）

## 关键校验值

| 文件 | SHA-256 |
|---|---|
| `carplay-d` | `61bdc3d11634a2deafcb525414fd611c872de7f9e9c98f220b1b6fcb7d8397b9` |
| `web/http/index.html` | `1047f88cad959f8de476317633b7bb99231ceedc50effb3caac7df91f962ff40` |
| `web/webapp.json` | `5ebfea3f910c98d479412681dd9bced92fd14fa545dbba521b8271c96e286b32` |
| `firewall.d/carplay.iptables` | `74c8bee672a8f1933596d19a5abf1dbe0e4c85230a2177657add1c90ecbeb1c7` |
| `start.sh` | `410866a5a3117c62760268fbc995048fe8dc200eddbc522850c198e07cca607e` |

## 安装摘要

完整步骤见 `README-v8.1-qca-full.md`；简要：

1. 解压到 PC，改占位符 `<解压目录>`、`<你的SSH私钥路径>`、`<车机IP>`。
2. 上传 `carplay-d`、脚本、`web/*`、`firewall.d/carplay.iptables` 到车机
   `/var/car-menu/stage-v81/`。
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

（GIF 960×540 自动循环；完整视频见 [carplay-demo.mov](https://github.com/ZZctines/carplay-qca-tesla/releases/download/v8.1/carplay-demo.mov) 或在 [Releases v8.1](https://github.com/ZZctines/carplay-qca-tesla/releases/tag/v8.1) 附件中下载）

## 合作者

感谢合作者 佳昊 的贡献。

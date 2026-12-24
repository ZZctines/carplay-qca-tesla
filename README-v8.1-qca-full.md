CarPlay v8.1 QCA 实车完整包（从 0 开始执行）2026.26.200.11 INFOZ

本包：car-play-real-8.1-qca-full.zip
内容：v8.1 QCA 全套接收端 + 应用防火墙规则 + MFi 身份 + 本车所需修补
适用：无 TCU、前排 BTQC6595 的实车；/var 布局 + bind（不动只读根分区）。

已合并的修复（相对官方 v8.1 包）
--------------------------------
  1. 挂挡可点：web/webapp.json 的 allowInDrive 已改为 true
     （官方包是 false，会挂 D 挡后图标/窗口不可点）。
  2. 日志目录 /var/log/carplay（原厂 AppArmor 只放行此路径给 log 用户），
     start.sh 启动前先 cd 进目录再降权。
  3. 只读 /usr 下不能建目录：carplay-d 走 exec 挂载点
     /var/car-menu/carplay-v5/exec（bind 自身 + remount,bind,exec）。
  4. MFi 身份文件（identity.pk8 / certificate.p7b）不随仓库分发，请自备并放到
     /var/car-menu/carplay-d/data/offline-mfi/（bt:bt 0600）；用法见下方“MFi 身份”。
  SHA256SUMS 已随上述改动重算。

产物与校验（车上核对）
----------------------
  carplay-d              61bdc3d11634a2deafcb525414fd611c872de7f9e9c98f220b1b6fcb7d8397b9  34943328 B  1.0.2+qca.8.1
  start.sh               410866a5a3117c62760268fbc995048fe8dc200eddbc522850c198e07cca607e
  check.sh               0d5a08afd04fe893b16b77e2ab38cf74262821b9f020c95720918d5a3dc5e981
  stop.sh                2c88ec13452738803be44c73c354bc1267db678edaf845830e20653baa6c9abb
  bt-type                f35944c6b25b6e33434391561ff4d771e56e5accb7ffa8b1cfa5f7e4e53a1944
  web/http/index.html    1047f88cad959f8de476317633b7bb99231ceedc50effb3caac7df91f962ff40
  web/webapp.json        5ebfea3f910c98d479412681dd9bced92fd14fa545dbba521b8271c96e286b32  (allowInDrive=true)
  web/config             e569c6173bd5f8277be9472c229b1f4bc58e9622402edc99af4b39b322ea5694
  web/websocket.json     aacaf2e9f2d2adcf61737e5f4055b0e2d7145697ad0aa5a34aa142113ea6a5a3
  firewall.d/carplay.iptables 74c8bee672a8f1933596d19a5abf1dbe0e4c85230a2177657add1c90ecbeb1c7
  mfi/（identity.pk8 / certificate.p7b） 不随包分发，自行放入（见“MFi 身份”）

v8.1 功能与优化（本包：从 0 安装的完整包）
  （窗口显示与全屏切换：宽/窄屏显示区域协商、整帧显示、区域变化后的触摸坐标适配）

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

目录（车上）
------------
  /var/car-menu/carplay-v5/                 ← 应用包（脚本保留此目录名）
      carplay-d start.sh stop.sh check.sh bt-type
      exec/carplay-d                        ← bind 自身 + remount,bind,exec
      web/ web-apps-merged/ sandbox-vars/
      run/v3/
  /var/car-menu/carplay-d/data/             ← CARPLAY_DATA_DIR（身份/配对/偏好）
      offline-mfi/{identity.pk8,certificate.p7b} (bt:bt, 0600)
  /var/log/carplay/                         ← svlogd 日志
  bind 目标：/usr/tesla/UI/assets/web-apps ← web-apps-merged
             /etc/sandbox.d/vars          ← sandbox-vars（-b$M,$W）
             /usr/bin/bt-type             ← $B/bt-type

PC 端变量（PowerShell，先 cd 到解压后的本包根目录）
--------------------------------------------------
  Set-Location '<解压目录>'
  $P = (Get-Location).Path
  $KEY = '<你的SSH私钥路径>'
  $IP = '<车机IP>'
  $T = "root@${IP}"
  (Get-FileHash .\carplay-d -Algorithm SHA256).Hash        # 期望 61BDC3D1…D8397B9
  (Get-FileHash .\web\http\index.html -Algorithm SHA256).Hash  # 期望 1047F88C…62FF40
  (Get-FileHash .\web\webapp.json -Algorithm SHA256).Hash  # 期望 5EBFEA3F…6B32

第 0 步：先看空间（/var 只有 ~190MB 可用，务必先看）
----------------------------------------------------
  ssh -p 2222 -i $KEY $T 'df -h /var; du -sh /var/car-menu/* 2>/dev/null | sort -h'
  期望 Avail >= 80MB；不足先清旧暂存与 *.bak（见文末“空间清理”）。

第 1 步：只读核对
-----------------
  ssh -p 2222 -i $KEY $T 'id -u; uname -m; cat /etc/customer-version'
  # 期望 0 / x86_64 / 2026.26.200.11

第 2 步：上传到暂存目录（不覆盖运行中的文件）
--------------------------------------------
  ssh -p 2222 -i $KEY $T 'rm -rf /var/car-menu/stage-v81 && mkdir -p /var/car-menu/stage-v81'
  scp -O -P 2222 -i $KEY "${P}\carplay-d" "${T}:/var/car-menu/stage-v81/carplay-d"
  scp -O -P 2222 -i $KEY "${P}\start.sh" "${P}\check.sh" "${P}\stop.sh" "${T}:/var/car-menu/stage-v81/"
  scp -O -P 2222 -i $KEY "${P}\web\http\index.html" "${T}:/var/car-menu/stage-v81/index.html"
  scp -O -P 2222 -i $KEY "${P}\web\webapp.json" "${T}:/var/car-menu/stage-v81/webapp.json"
  scp -O -P 2222 -i $KEY "${P}\firewall.d\carplay.iptables" "${T}:/var/car-menu/stage-v81/carplay.iptables"
  # MFi：把自备的 identity.pk8 / certificate.p7b 放到 $P\mfi\ 后再传：
  # scp -O -P 2222 -i $KEY "${P}\mfi\identity.pk8" "${P}\mfi\certificate.p7b" "${T}:/var/car-menu/stage-v81/"

第 3 步：车端核对暂存（不符=传输截断，删掉重传）
----------------------------------------------
  cd /var/car-menu/stage-v81
  sha256sum carplay-d start.sh check.sh stop.sh index.html webapp.json carplay.iptables
  # 期望 61bdc3d1… / 410866a5… / 0d5a08af… / 2c88ec13… / 1047f88c… /
  #      5ebfea3f… / 74c8bee6…
  ls -l carplay-d     # 期望 34943328 字节
  grep -n 'allowInDrive' webapp.json   # 期望 true

第 4 步：全新车落位（已装过就跳到第 5 步）
-----------------------------------------
  B=/var/car-menu/carplay-v5
  D=/var/car-menu/carplay-d/data
  mkdir -p "$B/exec" "$B/run/v3" "$B/web/http" "$D/offline-mfi" /var/log/carplay
  chmod 755 /var/car-menu "$B"
  chmod 700 "$B/run" "$B/run/v3"
  chown log:log /var/log/carplay && chmod 700 /var/log/carplay
  chown -R bt:bt "$D"
  chmod 700 "$D" "$D/offline-mfi"
  # MFi：把自备的 identity.pk8 / certificate.p7b 放到 $S（或直接放到 $D/offline-mfi/）
  # cp -p "$S/identity.pk8" "$S/certificate.p7b" "$D/offline-mfi/"
  chown bt:bt "$D/offline-mfi/identity.pk8" "$D/offline-mfi/certificate.p7b" 2>/dev/null || true
  chmod 600 "$D/offline-mfi/identity.pk8" "$D/offline-mfi/certificate.p7b" 2>/dev/null || true

第 5 步：停旧接收端
-------------------
  B=/var/car-menu/carplay-v5
  bash "$B/stop.sh" 2>/dev/null || true
  ps -eo user,pid,args | grep 'carplay-d' | grep -v grep || echo NO_CARPLAY_D

第 6 步：换入 v8.1（已有旧脚本/旧网页先留 .bak 可选）
----------------------------------------------------
  S=/var/car-menu/stage-v81
  B=/var/car-menu/carplay-v5
  E=$B/exec
  M=$B/web-apps-merged/carplay.native

  cp -p "$S/carplay-d" "$B/carplay-d"; chmod 755 "$B/carplay-d"
  cp -f "$B/carplay-d" "$E/carplay-d"; chmod 755 "$E" "$E/carplay-d"
  sha256sum "$B/carplay-d" "$E/carplay-d"   # 期望 61bdc3d1…
  "$E/carplay-d" --version                  # 期望 1.0.2+qca.8.1

  cp -p "$S/start.sh" "$B/start.sh"; cp -p "$S/check.sh" "$B/check.sh"; cp -p "$S/stop.sh" "$B/stop.sh"
  chmod 755 "$B/start.sh" "$B/check.sh" "$B/stop.sh" "$B/bt-type"

  cp -p "$S/index.html" "$M/http/index.html"; chmod 644 "$M/http/index.html"
  cp -p "$S/index.html" "$B/web/http/index.html"
  cp -p "$S/webapp.json" "$M/webapp.json"; chmod 644 "$M/webapp.json"
  cp -p "$S/webapp.json" "$B/web/webapp.json"
  sha256sum "$M/http/index.html" "$B/web/http/index.html"
  grep -n 'allowInDrive' "$M/webapp.json"  # 期望 true

  mkdir -p "$B/firewall.d"
  cp -p "$S/carplay.iptables" "$B/firewall.d/carplay.iptables"

  sv restart chromium-webapp-http 2>/dev/null || true

第 7 步：exec 挂载点（实际启动的程序在这里）
--------------------------------------------
  E=$B/exec
  cp -f "$B/carplay-d" "$E/carplay-d"; chmod 755 "$E" "$E/carplay-d"
  findmnt -T "$E" -o TARGET,FSTYPE,OPTIONS
  # 若没有 exec 挂载：
  # umount -l "$E" 2>/dev/null || true
  # mount --bind "$E" "$E"
  # mount -o remount,bind,exec,nosuid,nodev "$E"
  "$E/carplay-d" --version   # 期望 1.0.2+qca.8.1

第 8 步：WebApp 合并与 sandbox vars（已合并过只需更新两份 webapp.json）
-----------------------------------------------------------------------
  B=/var/car-menu/carplay-v5
  W=/usr/tesla/UI/assets/web-apps
  M=$B/web-apps-merged
  if [ ! -d "$M" ] || [ ! -f "$M/carplay.native/webapp.json" ]; then
      mkdir -p "$M"
      cp -a "$W/." "$M/"
      mkdir -p "$M/carplay.native/http"
      cp -a "$B/web/config" "$B/web/webapp.json" "$B/web/websocket.json" "$B/web/icon.png" "$M/carplay.native/"
      cp -a "$B/web/http/index.html" "$M/carplay.native/http/index.html"
      chmod -R a+rX "$M"
  fi
  V=/etc/sandbox.d/vars
  SV=$B/sandbox-vars
  if [ ! -d "$SV" ]; then
      mkdir -p "$SV"; cp -a "$V/." "$SV/" 2>/dev/null || cp -a "$V" "$SV"
      for vf in "$SV"/chromium*.vars; do
          [ -f "$vf" ] || continue
          grep -q -- "-b$M,$W" "$vf" || sed -i "s|-b/usr,/usr|-b/usr,/usr -b$M,$W|g" "$vf"
      done
      chmod -R a+rX "$SV"
  fi
  umount -l "$W" 2>/dev/null || true; mount --bind "$M" "$W"
  umount -l "$V" 2>/dev/null || true; mount --bind "$SV" "$V"
  umount -l /usr/bin/bt-type 2>/dev/null || true; mount --bind "$B/bt-type" /usr/bin/bt-type
  sv restart chromium-webapp-http 2>/dev/null || true

第 9 步：防火墙（WLAN1 上的 TCP 应用 + 音频 7020:7027 + 语音上行 7028:7029 + DHCP）
----------------------------------------------------------------------------------
  id -u bt >/dev/null && echo BT_USER_OK
  # 应用端口
  iptables -C WLAN1_INPUT -i wlan1 -m iprange --src-range 192.168.22.3-192.168.22.254 -d 192.168.22.2/32 -p tcp -m multiport --dports 7000,7011,7012 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT 2>/dev/null || \
  iptables -I WLAN1_INPUT 1 -i wlan1 -m iprange --src-range 192.168.22.3-192.168.22.254 -d 192.168.22.2/32 -p tcp -m multiport --dports 7000,7011,7012 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT
  iptables -C WLAN1_OUTPUT -o wlan1 -s 192.168.22.2/32 -m iprange --dst-range 192.168.22.3-192.168.22.254 -p tcp -m multiport --sports 7000,7011,7012 -m owner --uid-owner bt -m conntrack --ctstate ESTABLISHED -j ACCEPT 2>/dev/null || \
  iptables -I WLAN1_OUTPUT 1 -o wlan1 -s 192.168.22.2/32 -m iprange --dst-range 192.168.22.3-192.168.22.254 -p tcp -m multiport --sports 7000,7011,7012 -m owner --uid-owner bt -m conntrack --ctstate ESTABLISHED -j ACCEPT
  # 入站音频
  iptables -C WLAN1_INPUT -i wlan1 -m iprange --src-range 192.168.22.35-192.168.22.97 -d 192.168.22.2/32 -p udp --dport 7020:7027 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT 2>/dev/null || \
  iptables -I WLAN1_INPUT 1 -i wlan1 -m iprange --src-range 192.168.22.35-192.168.22.97 -d 192.168.22.2/32 -p udp --dport 7020:7027 -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT
  # 语音上行
  iptables -C WLAN1_OUTPUT -o wlan1 -s 192.168.22.2/32 -m iprange --dst-range 192.168.22.35-192.168.22.97 -p udp --sport 7028:7029 --dport 1024:65535 -m owner --uid-owner bt -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT 2>/dev/null || \
  iptables -I WLAN1_OUTPUT 1 -o wlan1 -s 192.168.22.2/32 -m iprange --dst-range 192.168.22.35-192.168.22.97 -p udp --sport 7028:7029 --dport 1024:65535 -m owner --uid-owner bt -m conntrack --ctstate NEW,ESTABLISHED -j ACCEPT
  # DHCP
  iptables -C WLAN1_INPUT -i wlan1 -s 0.0.0.0/32 -d 255.255.255.255/32 -p udp --sport 68 --dport 67 -j ACCEPT 2>/dev/null || \
  iptables -I WLAN1_INPUT 1 -i wlan1 -s 0.0.0.0/32 -d 255.255.255.255/32 -p udp --sport 68 --dport 67 -j ACCEPT
  iptables -C WLAN1_INPUT -i wlan1 -m iprange --src-range 192.168.22.35-192.168.22.97 -d 192.168.22.2/32 -p udp --sport 68 --dport 67 -j ACCEPT 2>/dev/null || \
  iptables -I WLAN1_INPUT 1 -i wlan1 -m iprange --src-range 192.168.22.35-192.168.22.97 -d 192.168.22.2/32 -p udp --sport 68 --dport 67 -j ACCEPT
  iptables -C WLAN1_OUTPUT -o wlan1 -s 192.168.22.2/32 -d 255.255.255.255/32 -p udp --sport 67 --dport 68 -m owner --uid-owner 0 -j ACCEPT 2>/dev/null || \
  iptables -I WLAN1_OUTPUT 1 -o wlan1 -s 192.168.22.2/32 -d 255.255.255.255/32 -p udp --sport 67 --dport 68 -m owner --uid-owner 0 -j ACCEPT
  iptables -C WLAN1_OUTPUT -o wlan1 -s 192.168.22.2/32 -m iprange --dst-range 192.168.22.35-192.168.22.97 -p udp --sport 67 --dport 68 -m owner --uid-owner 0 -j ACCEPT 2>/dev/null || \
  iptables -I WLAN1_OUTPUT 1 -o wlan1 -s 192.168.22.2/32 -m iprange --dst-range 192.168.22.35-192.168.22.97 -p udp --sport 67 --dport 68 -m owner --uid-owner 0 -j ACCEPT
  iptables -S WLAN1_INPUT  | grep -E '7000,7011,7012|dport 67|7020:7027'
  iptables -S WLAN1_OUTPUT | grep -E '7000,7011,7012|sport 67|7028:7029'

第 10 步：启动并检查
--------------------
  bash -n "$B/start.sh"; echo "start rc=$?"
  bash "$B/start.sh"
  # 期望 CarPlay receiver started pid=<PID> phase=VEHICLE_BT transport=none frames=0
  bash "$B/check.sh" front && echo FRONT_OK || echo FRONT_FAIL
  bash "$B/check.sh" radio
  grep -aE 'carplay-d v|Step 2 |passive listener only' /var/log/carplay/current | tail -n 10
  # 期望 v1.0.2+qca.8.1；Step 2 无线 CarPlay 引擎已启动

第 11 步：重启 QtCar，验车
-------------------------
  sv restart qtcar
  for i in $(seq 1 40); do test -f /var/run/netns/chromium && break; sleep 1; done
  sv status qtcar
  # 抽屉点 CarPlay（D 挡也应可点）
  bash "$B/check.sh" | grep -E 'MISS|OK' | head -n 30
  nsenter --net=/var/run/netns/chromium curl -q --noproxy '*' -sS --max-time 3 \
    http://127.0.0.1:49530/api/status | \
    jq '{version,phase,transport:.connected_transport,regions,area_updates,view_area:.screen.view_area}'
  # 期望 version=1.0.2+qca.8.1；连手机后 phase 进 WIFI_JOINING→STREAMING、frames 递增

回退（全新车可整体移除）
------------------------
  bash /var/car-menu/carplay-v5/stop.sh
  umount -l /var/car-menu/carplay-v5/exec 2>/dev/null || true
  umount -l /usr/tesla/UI/assets/web-apps 2>/dev/null || true
  umount -l /etc/sandbox.d/vars 2>/dev/null || true
  umount -l /usr/bin/bt-type 2>/dev/null || true
  rm -rf /var/car-menu/carplay-v5 /var/car-menu/carplay-d /var/log/carplay
  iptables -D WLAN1_INPUT 1 2>/dev/null || true
  iptables -D WLAN1_OUTPUT 1 2>/dev/null || true
  sv stop qtcar-bluetooth; sv stop btd
  /usr/bin/bt-power cycle; /usr/bin/bt-power on
  sv start qtcar-bluetooth
  # 重启车机后自动恢复原厂状态（挂载全在 /var 布局，未写只读根）

空间清理（仅在 /var 不足时）
----------------------------
  # 确认 .old/旧暂存未在 mountinfo 后再删；不要删正在使用的 .patch / web-apps-merged
  grep -F car-menu /proc/self/mountinfo | awk '{print $5, "<-", $4}'
  rm -rf /var/car-menu/stage-v71 /var/car-menu/stage-v72 /var/car-menu/stage-v80 /var/car-menu/stage-v81
  rm -f /var/car-menu/carplay-v5/*.bak /var/car-menu/carplay-v5/*.before-log
  df -h /var

注意
----
  · 脚本在 /var（noexec）下不能直接执行，统一用 bash "$B/start.sh" 等。
  · 只读 /usr 下不能 mkdir：carplay-d 用 exec 挂载点 $B/exec 运行。
  · 本包 webapp.json 已 allowInDrive=true；不要用官方 v8.1 包的 web/ 覆盖。
  · 不混用旧版本二进制和 v8.1 脚本，四件套一起换。
  · 有画面触控没声音：检查入站 UDP 7020:7027；Siri/通话上行没声音：
    检查出站 UDP 7028:7029。
  · 麦克风/定位/原车声道默认关闭，在右上「日志」里打开。

MFi 身份（不随本仓库分发）
--------------------------
  identity.pk8 与 certificate.p7b 是设备级 MFi 身份（含私钥），不放进公开仓库。
  请自备这两个文件，放到车机：
    D=/var/car-menu/carplay-d/data
    mkdir -p "$D/offline-mfi"
    # 上传后：
    chown -R bt:bt "$D/offline-mfi"
    chmod 700 "$D/offline-mfi"
    chmod 600 "$D/offline-mfi/identity.pk8" "$D/offline-mfi/certificate.p7b"
    /sbin/chpst -u bt /bin/sh -c 'test -r "$1/identity.pk8" && test -r "$1/certificate.p7b"' _ "$D/offline-mfi" && echo MFI_OK

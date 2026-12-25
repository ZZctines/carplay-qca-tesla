CarPlay 8.2 QCA 实车升级（从 8.1，只换 carplay-d）2026.26.200.11 INFOZ

本包：car-play-real-8.2-qca-user.zip
产物：carplay-d  35,097,424 B
      SHA 49b7ab9684fede170e41caf78f419a2fbb88f52d2051905cc3dc41b3fe6566fc
版本：1.0.2+qca.8.2

相对 8.1 的改动
---------------
  1. 原车声道：从非静音媒体采样开始，核对原厂 audiod 的 stream-dump，
     优先复用通往 SINK_CABIN 的 mediaserver；没有可用路由且状态允许时，
     用带本次进程号的所有者申请，收到应答后再核实。
  2. 原车音源配合：识别到原车媒体管理器 / a2dp / chromium-app 的车内路由时，
     通过私有本地通道读取 GUI_phoneCallActive 与 GUI_mediaPlaybackStatus；
     检测到其他音乐正在播放时只尝试暂停一次（原厂 pauseMedia），
     约 160ms 后随下一个有效音频块复查，之后约每秒复查一次。
  3. 释放与回退：多条流共用一份路由；全部停止 / 静音约 2 秒 / 页面关闭 /
     断线 / 停服务时按使用情况释放；只释放自己申请的 mediaserver。
  详见 CHANGES.txt。

只换一个文件
------------
  8.1 → 8.2 只有 carplay-d 发生变化。
  start.sh / check.sh / stop.sh / bt-type / web/* / firewall.d/* 全部沿用 8.1，
  不要覆盖（尤其 web/webapp.json：车上已 allowInDrive=true，8.2 包内是 false，
  覆盖后会变回挂挡不可点）。
  MFi 身份、配对、偏好、原车库、网络规则均无需改动，无需重启 QtCar。

PC 端变量（PowerShell，先 cd 到本包解压目录）
---------------------------------------------
# 上传在另一台电脑（用户 www99）上做；把 zip 解压到下面目录后执行
#   C:\Users\www99\Documents\我的POPO\car-play-real-8.2-qca-user
  Set-Location 'C:\Users\www99\Documents\我的POPO\car-play-real-8.2-qca-user'
  $P = (Get-Location).Path
  $KEY = 'C:\Users\www99\Downloads\fsd_usb_auto_ssh\usbauto_ssh_ed25519'
  $IP = '192.168.137.247'
  $T = "root@${IP}"
  (Get-FileHash .\carplay-d -Algorithm SHA256).Hash
  # 期望 49B7AB9684FEDE170E41CAF78F419A2FBB88F52D2051905CC3DC41B3FE6566FC

第 0 步：只读核对（车端）
-------------------------
  id -u; uname -m; cat /etc/customer-version
  # 期望 0 / x86_64 / 2026.26.200.11
  df -h /var
  B=/var/car-menu/carplay-v5
  ls -l "$B/carplay-d" "$B/exec/carplay-d"
  sha256sum "$B/carplay-d" "$B/exec/carplay-d"
  # 期望 61bdc3d11634a2deafcb525414fd611c872de7f9e9c98f220b1b6fcb7d8397b9（8.1）
  "$B/exec/carplay-d" --version
  # 期望 1.0.2+qca.8.1

第 1 步：停旧接收端（先关 CarPlay 页面）
----------------------------------------
  B=/var/car-menu/carplay-v5
  bash "$B/stop.sh" 2>/dev/null || true
  ps -eo user,pid,args | grep 'carplay-d' | grep -v grep || echo NO_CARPLAY_D

第 2 步：上传新 carplay-d 到暂存（PC 端，scp -O，端口 2222）
------------------------------------------------------------
  ssh -p 2222 -i $KEY $T 'rm -rf /var/car-menu/stage-v82 && mkdir -p /var/car-menu/stage-v82'
  scp -O -P 2222 -i $KEY "${P}\carplay-d" "${T}:/var/car-menu/stage-v82/carplay-d"

第 3 步：车端核对暂存（不符=传输截断，删掉重传）
------------------------------------------------
  S=/var/car-menu/stage-v82
  ls -l "$S/carplay-d"     # 期望 35097424 字节
  sha256sum "$S/carplay-d" # 期望 49b7ab96…6566fc

第 4 步：换入 8.2（两个位置都要换）
----------------------------------
  S=/var/car-menu/stage-v82
  B=/var/car-menu/carplay-v5
  E=$B/exec

  cp -p "$S/carplay-d" "$B/carplay-d"; chmod 755 "$B/carplay-d"
  cp -f "$B/carplay-d" "$E/carplay-d"; chmod 755 "$E" "$E/carplay-d"
  sha256sum "$B/carplay-d" "$E/carplay-d"   # 期望 49b7ab96…6566fc
  "$E/carplay-d" --version                  # 期望 1.0.2+qca.8.2

第 5 步：启动并检查
-------------------
  bash -n "$B/start.sh"; echo "start rc=$?"
  bash "$B/start.sh"
  # 期望 CarPlay receiver started pid=<PID> phase=VEHICLE_BT transport=none frames=0
  bash "$B/check.sh" front && echo FRONT_OK || echo FRONT_FAIL
  bash "$B/check.sh" radio
  grep -aE 'carplay-d v|Step 2 |passive listener only' /var/log/carplay/current | tail -n 10
  # 期望 v1.0.2+qca.8.2；Step 2 无线 CarPlay 引擎已启动

第 6 步：验车（D 挡也应可点）
-----------------------------
  nsenter --net=/var/run/netns/chromium curl -q --noproxy '*' -sS --max-time 3 \
    http://127.0.0.1:49530/api/status | \
    jq '{version,phase,transport:.connected_transport,audio,cabin}'
  # 期望 version=1.0.2+qca.8.2；audio/cabin 显示当前声道与路由状态

第 7 步：清理暂存（可选）
------------------------
  rm -rf /var/car-menu/stage-v82
  df -h /var

原车声道测试（人工）
--------------------
  · 打开右上角「日志」并开启「原车声道」，在 iPhone CarPlay 里播放音乐
  · 先让 QQ 音乐/蓝牙音乐播放，再从 CarPlay 播放一首歌：
    若原车报告音乐正在播放，接收端会尝试一次原车暂停，等确认后再接入
  · 播放中手动切回音乐源：接收端下次检查让出路由，不会反复暂停
  · 想重新请求：暂停 CarPlay 音乐超过 2 秒再播放
  · 退出时不会自动恢复之前音乐；原车通话优先

查看状态（只读）
----------------
  nsenter --net=/var/run/netns/chromium curl -fsS --max-time 3 \
    http://127.0.0.1:49530/api/status | jq '{version,phase,audio,cabin}'
  grep -a 'CarPlay media route' /var/log/carplay/current | tail -n 15

cabin.media_route 含义
----------------------
  idle / pausing / owned / shared / music_active / call / busy /
  focus_unavailable / unavailable / release_failed

回退（不做备份，用本地 8.1 包重传）
----------------------------------
  # 本地 8.1 包：car-play-real-8.1-qca-user.zip（carplay-d 61bdc3d1…）
  # 停服务 → scp 8.1 的 carplay-d 到 stage → 复制到 $B/carplay-d 与 $B/exec/carplay-d
  # → sha256sum 校验 61bdc3d1… → bash "$B/start.sh"
  # 或回到原厂：停服务 + 卸载 exec 挂载（见 v8.1 完整包回退一节）

注意
----
  · 8.2 包内 web/webapp.json 是 allowInDrive=false，不要覆盖车上文件。
  · 只改 $B/carplay-d 与 $E/carplay-d 两个位置，其余脚本/网页/防火墙不动。
  · 网页仍显示 8.1，以 --version 或 /api/status 的 version 为准。
  · 麦克风/定位/原车声道默认关闭，在右上「日志」里打开。
CarPlay 8.2 QCA    原车音乐暂停与音频路由
接收端版本 1.0.2+qca.8.2    适用环境 2026.26.200.11 INFOZ

从 8.1 更新

1. 驻车后关闭 CarPlay 页面，沿用原安装目录的 stop.sh 停接收端。先备份当前运行的 carplay-d。
2. 只替换实际执行的那个 carplay-d。原有 /var/car-menu/carplay-v5 布局通常用 exec/carplay-d，请以当前 start.sh 的 BIN 为准，保留原属主和可执行权限。
3. 沿用原 start.sh 启动，重新打开 CarPlay。脚本、WebApp、bt-type、网络、配对、身份文件、偏好和原车库均无需修改。无需重启 QtCar。
4. 网页仍显示 8.1。请以接收端 --version 或 /api/status 的 version 为准，应为 1.0.2+qca.8.2。
5. 要回退时，停接收端，换回备份的 carplay-d，按原方式启动。

测试方法

打开右上角“日志”并开启“原车声道”，然后在 iPhone 的 CarPlay 里播放音乐。8.1 网页仍默认走网页音频，重新打开页面后请确认开关。仅配对、打开界面、静音数据、导航提示或 Siri 本身不触发音乐暂停。

先让 QQ 音乐或蓝牙音乐播放，再从 CarPlay 开始播放一首歌。若原车报告该音乐正在播放，接收端会尝试一次原车暂停操作，等播放状态确认后再接入。请观察是否真的停了原车音乐、CarPlay 是否出声。用同一部 iPhone 同时作蓝牙音乐源时，车机暂停指令可能也传到手机，需实测。没有切换蓝牙栈，也不会主动断开设备。

播放过程中手动切回音乐源，接收端在下次检查时让出路由，同一段连续播放不会反复暂停别的 App。若要重新请求，可暂停 CarPlay 音乐超过 2 秒后再播放。原车通话优先。退出时不会自动恢复之前的音乐，避免误播。

查看状态

在原来的 SSH 窗口执行以下只读命令。
nsenter --net=/var/run/netns/chromium curl -fsS --max-time 3 http://127.0.0.1:49530/api/status | jq '{version,phase,audio,cabin}'
grep -a 'CarPlay media route' /var/log/carplay/current | tail -n 15

cabin.media_route 的含义
  idle               当前无本机持有的播放请求
  pausing            已发一次暂停，等原车确认
  owned              自己申请的 mediaserver 已启用，输出目标为车内
  shared             复用已有的车内 mediaserver 路由
  music_active       原车音乐仍在播放，或用户已经切回了音乐应用
  call / busy        通话或其他优先通道占用，暂不接管
  focus_unavailable  无法确认原车媒体状态，暂不暂停
  unavailable        无法确认音频路由，请同时看 cabin.audio 是否为 fallback
  release_failed     释放时无法核对归属或未收到确认，请保留日志

owned 和 shared 仅证明路由快照符合条件。实际出声还取决于手机是否在发非静音音频、车内音量、静音和原厂混音器。若仍无声，请在原车声道打开且音乐正在播放时保留上述两行输出。不要提供配对身份或网络密码。

包内资料

CHANGES.txt 为改动逻辑和参考。tests/RESULTS.txt 为验证范围。source/cars-build.tar.gz 为完整接收端源码快照，source/files 单列变更文件，source/v8.2-vs-v8.1.diff 为源码差异。SHA256SUMS 可供校验。包中不含固件、模拟器、证书或个人配对文件。

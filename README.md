# S7X 烘焙节奏模拟器

## V2.5.1 下载

[自动适配](https://nelsonluk1634-alt.github.io/s7x-roast-studio/) · [手机版](https://nelsonluk1634-alt.github.io/s7x-roast-studio/mobile/) · [电脑版](https://nelsonluk1634-alt.github.io/s7x-roast-studio/desktop/)

网页版曲线保存在当前浏览器中。换设备前可导出 JSON。以下为离线下载。

| 版本 | 入口 | 使用方法 |
| --- | --- | --- |
| [电脑版](desktop/) | [下载 S7X-Desktop.html](https://github.com/nelsonluk1634-alt/s7x-roast-studio/raw/refs/heads/main/desktop/S7X-Desktop.html) | 在电脑浏览器直接打开下载后的文件 |
| [移动版](mobile/) | [下载 S7X-Mobile-Mac.zip](https://github.com/nelsonluk1634-alt/s7x-roast-studio/raw/refs/heads/main/mobile/S7X-Mobile-Mac.zip) | 在 Mac 完整解压，[用终端启动 phone.py](mobile/README.md)，同一 Wi-Fi 下手机扫码 |
| 移动版单文件 | [下载 S7X-Mobile.html](https://github.com/nelsonluk1634-alt/s7x-roast-studio/raw/refs/heads/main/mobile/S7X-Mobile.html) | 独立触控布局。iPhone 文件预览不支持交互时请使用上一行的扫码方式 |

GitHub Pages 从 main 分支的 docs 目录发布。

手机版和电脑版共用 V2.5 的模拟算法。Git 备份里不含浏览器中保存的个人曲线。跨设备迁移请使用曲线库导出和导入 JSON。

## 原始 Git 备份中的版本

| 标签 | 分支 | 内容 |
| --- | --- | --- |
| v1.0.0 | main | 开发动态 RoR 前的本地原版，提交 88a5f04 |
| v2.0.0 | feature/dynamic-ror | 动态与平均切换、逐秒游标、分段曲率 |
| v2.1.0 | feature/ror-points | 豆表实线、投豆参考虚线、30 秒动态 RoR、每段最多五个控制点 |
| v2.2.0 | feature/smooth-ror | 跨区间平滑 RoR，支持预览旧版曲线的平滑效果 |
| v2.3.0 | feature/negative-c | 六段滑条默认到 05:00，C 段可选负 RoR |
| v2.4.0 | fix/smooth-editing | 时长连续调整、加点保持原走势、控制点二维拖动及时间微调 |
| v2.5.0 | feature/mobile-studio | 手机和平板布局、曲率全屏编辑、手机读数栏 |
| v2.5.1 | release/split-clients | 独立电脑与移动入口、Mac 扫码包 |

## 从备份恢复

下载根目录的 S7X-Roast-Studio.bundle 文件，在其所在目录打开终端，用 Git 恢复到一个新目录。

```sh
git clone S7X-Roast-Studio.bundle S7X
cd S7X
git tag --list
```

如只需取出旧版，在仓库根目录执行以下命令。先确认输出文件名没有被占用。

```sh
git show v1.0.0:studio/dist/S7X-Roast-Studio.html > S7X-Roast-Studio-v1.html
```

如果希望基于旧版继续开发，可以在工作区干净时从标签新建分支。第二条命令可切回动态版分支。

```sh
git switch -c restore-v24 v2.4.0
git switch feature/mobile-studio
```

V2.5.1 起正式入口位于 desktop 和 mobile 目录。studio/dist 下的自适应版本用于兼容性测试。开发时，在 studio 目录运行 `node build.cjs` 和 `python3 package-mobile.py` 重建，再用 `node checks.cjs` 和 `node test/editions.cjs` 校验。额外的界面测试依赖 jsdom 和 @napi-rs/canvas。

## 2.5 移动界面

- 手机竖屏在底部点「编辑曲率」。横屏点 RoR 旁的区间曲率按钮，左侧看图，右侧调节。选点后，左右改时间，上下改 RoR，微调用 ±1s 和 ±0.1。点「应用曲率」才提交。
- 在主图上拖动可在图表外查看时间、豆表温度和最近 30 秒的 RoR。点右侧关闭按钮回到总时间。模拟算法与 V2.4 相同。
- 可选的 Mac 局域网启动包使用 macOS 的 Python 3。在可信的同一 Wi-Fi 下[通过终端运行解压目录中的 phone.py](mobile/README.md)，手机扫码访问显示的网址。关闭终端或按 Control + C 后停止。手机浏览器的记录由网址的主机和端口区分，更换网络前建议导出 JSON。二维码只在本机生成。
- 在 studio 中执行 `node test/touch.cjs` 检查移动读数、控制点触摸、编辑中旋转与撤销，执行 `python3 -B test/lan.py` 模拟局域网请求。启动包中的 qrencoder.py 来自 ReportLab，许可条款见 mobile/QR-LICENSE。

## 2.4 动态 RoR 与控制点

- 在「曲率」中选择区间，点按图表或选择「添加一点」。新增点落在当前曲线上。左右拖动改变时间，上下拖动改变 RoR，斜拖同时调整。时间指投豆后的累计时间。
- 用 ±1s 按钮或左右方向键移动 1 秒，用 ±0.1 按钮或上下方向键微调 RoR。按住 Shift 时，左右每次 5 秒，上下每次 0.01 °C / 30 秒。使用键盘前先聚焦曲线图。
- 控制点不能越过相邻点或区间边界。水平移动时尽量保持读数。如果无法同时保留温度端点、其他控制点和升温限制，会限制幅度或保留原位置。控制点过近而读数差距过大时，局部仍可能较陡。
- 动态 RoR 仍取过去 30 秒的模拟豆表温差。新版对区间平均值接近的情形做了连续处理。控制点通过同一条平滑的温度修正曲线拟合，修正量及其一、二阶导数在区间两端回到零。点间走势会随算法更新，精确复现旧版时请使用对应版本的 HTML 和原始曲线记录。
- 在 studio 目录中执行 `node test/continuity.cjs` 可复查 6 个区间的 1,626 个时长设置。执行 `node test/move.cjs` 可检查二维拖点、加点、保存和撤销。

## 2.3 时间与 C 段负 RoR

- 各段时长滑条默认到 05:00。锁定总时长时仍受自动补时区间限制。可直接输入更长的时间。
- 电脑端在下豆温度旁勾选「允许 C 段负 RoR」，手机端可在「烘焙参数」中勾选。区间设置和 C 段曲率面板也提供此选项。No-Crack 模式下 C 段停用。
- 勾选后，下豆温度可低于或等于一爆温度。即使下豆温度高于一爆，也可以用 C 段控制点模拟短暂降温。控制点改变升温过程，区间平均仍取决于该段温差和时长。
- 动态值始终为最近 30 秒的豆表温差。刚进入 C 段时，数值仍会受到 B2 末段的影响。若要关闭负值选项，先让下豆温度高于 FC。关闭后暂停负值模式下的控制点调整，重新勾选即可恢复。

## 2.2 全程平滑

新建或重置模拟时，程序根据所有温度节点和时长共同拟合豆表走势。动态 RoR 始终取最近 30 秒的豆表温差，没有额外滤波。若各段平均 RoR 逐段下降，默认模拟会保持下降。后段要求更高的平均升温率，或手动调整了控制点时，曲线可能出现回升。极端时间组合下优先保留时长、温度和升温方向。

使用旧版基线的记录沿用旧版基线。在「曲率」里点「预览全程平滑」，再点「应用曲率」即可改变当前副本。时间和温度保持不变。已有控制点会沿用相对调整量，平滑后具体读数可能变化。需要对照时请另存为新名称，旧记录会保留。

## 2.1 起的操作

- 在「区间设置」中输入起始豆表温度。手机也可在「烘焙参数」里修改。A0 默认使用 173°C 示例炉的起始豆表读数 64.4°C，模拟走势按示例炉前 108 秒的豆表节点缩放。单独修改投豆设定温度只会改变投豆点和连接 TP 的参考虚线。
- 动态 RoR 从投豆第 30 秒开始，取当前模拟豆表温度减去 30 秒前的温度。若 TP 早于第 30 秒，仍等到第 30 秒才显示。每段平均 RoR 按豆表温差乘以 30 除以时长秒数计算，A0 同样使用豆表温差。
- 点击 RoR 旁的「曲率」，选择区间，轻点图表指定时间，或用「添加一点」在空隙中增加控制点。上下拖点、滑条和 ±0.1 按钮共用同一个动态值。灰色虚线保留本次编辑前的曲线。点击「应用曲率」生效，一次撤销可恢复整次编辑。
- 时间滑条独立调整时长。控制点随区间相对位置移动，并保留相对该段温差的调整量。变化过大时自动限制调整幅度，维持豆表温度递增。投豆后不足 30 秒或段内整秒位置不足时，部分点会暂停使用。固定区间端点不计入 5 个点。短区间也可能没有可用位置。
- 30 秒窗口可以跨段。上一段末尾的升温分布会影响下一段开头读数。模型模拟的是温度走势，不预测热风或卤素灯的具体响应。
- 导入 2.0 时沿用原曲率作为基线。「本段恢复默认」同时清除本段的旧曲率与控制点。

## 回退到 2.5

从 bundle 恢复后，在仓库根目录运行以下命令，输出到尚不存在的文件名。

```sh
git show v2.5.0:studio/dist/S7X-Roast-Studio.html > S7X-Roast-Studio-v2.5.html
```

# 山西现代双语学校 · 高三级部漫游

[打开在线漫游](https://sunny-campus-senior3-8q2m.supplepaper1.chatgpt.site)　·　[正门](docs/entrance-4k.webp)　[班旗](docs/wave-4k.webp)　[中庭](docs/court-4k.webp)　[西廊](docs/hall-4k.webp)

![校前广场与两翼班旗](docs/plaza-4k.webp)

## 作者想说

本项目建模仅为留念母校。小学、初中、高中分部的建模工作亦在推进之中，惟现有素材匮乏，成品效果尚有缺憾。

若大家存有双语照片影像素材，可以抖音私信于我，让我们一同打造这款双语校园GTA游戏。

最后，希望无论你身在何处、从事何种事业，日后重游此间，都能从中拾起属于少年时代的温热回忆。

## 漫游校园

从正门出发，沿回廊走进教室。想从一张图开始，可以先打开「4K 图集」，选好画面后点「到这里漫游」。图集包含 13 张 3840 × 2160 的渲染图，实时漫游会根据设备调整画质。

| 正门两侧的班旗 | 草坪上的云石拼图 | 午后的西廊 |
|:--:|:--:|:--:|
| ![红底金字的班旗](docs/breeze-4k.webp) | ![大理石拼接的中国地图](docs/map-4k.webp) | ![磨光石地面上的窗影](docs/hall-4k.webp) |

## 操作

| 功能 | 键盘或鼠标 |
| --- | --- |
| 行走、奔跑、跳跃 | WASD 移动，按住 Shift 加速，空格起跳 |
| 环视 | 移动鼠标、拖动画面或使用方向键 |
| 互动 | E 交互，E 和 O 分别向内、向外开门 |
| 飞行 | V 切换，空格上升，Q 下降 |
| 天气与拍照 | N 切换晴雪，P 拍照 |
| 地点、倒计时、实景 | M 选择地点，T 修改倒计时，R 查看教室后排实景 |

手机上用左侧摇杆移动，拖动画面转向，点右下角「跳跃」起跳。面对班旗时点提示即可查看口号并切换班级。

## 本地运行

在项目根目录执行以下命令，然后打开 [本地预览](http://127.0.0.1:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

网页使用本地 Three.js 和分块模型。请通过 HTTP 打开多文件版，以便浏览器读取模型。需要离线查看时，用下方脚本生成单文件版，双击 `build/index.html` 即可。

## 开发与检查

`docs/` 包含全部静态网页文件。修改交互可查看 `game.js`、`play.js`，修改天气可查看 `winter.js`。场景加载和导航位于 `scene.js` 与 `walk.js`。更新资源时保留相对路径和文件名大小写。

使用 Python 3.9 及以上版本和 Node.js 18 及以上版本即可执行以下命令，无需安装前端依赖。

```sh
node tests/check.cjs
python3 tools/offline.py
node tests/check.cjs --offline
```

第二条命令也会生成 `build/senior3-campus-offline.zip`。测试覆盖模型分块、门、楼梯、班旗、跑跳和雪地脚印，加上 `--offline` 还会检查离线资源和图集跳转。

## 部署

将本目录内容提交到 GitHub 仓库，在 **Settings → Pages** 选 **Deploy from a branch**，选择包含这些文件的分支和 **/docs**，保存即可。也可直接把 `docs/` 的内容部署到静态服务器。详见 [GitHub Pages 发布源说明](https://docs.github.com/zh/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)。

## 素材与范围

本项目根据校园照片与视频进行艺术重建，部分空间、比例和陈设为估算。入口两侧共 22 面班旗，口号为本项目拟写。光荣榜使用占位姓名。教室后排实景使用一张空教室照片估算深度，侧移时可能看到遮挡空隙。

本项目使用 [Three.js 及其 MIT 许可](docs/Three-LICENSE.txt)。庭院拼石的造型参考了 [阿里云 DataV 省级数据](https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json)，按景观图案简化。照片、建筑模型和其他素材各自保留原有权利。

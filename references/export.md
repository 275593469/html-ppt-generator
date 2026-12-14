# 预览与导出

主演示只依赖 Node.js 构建，播放只需现代浏览器。下面的脚本使用 Chrome 渲染**本技能生成的可信 HTML**。导出是可选步骤。环境变量 S 指向本技能目录。

```bash
node "$S/scripts/export.cjs" "output/连播.html" exports --png --pdf --pptx
node "$S/scripts/export.cjs" "output/04 极简发布会风.html" exports --gif
```

- 按需组合参数。PNG 逐页保存 1920×1080 的定格画面，可用于逐页审阅。图片型 PPTX 每页是一张全幅 PNG。PDF 走浏览器打印布局，保留文字，省略 Canvas 动态层。两种静态文件均无转场和交互。检查导出页数、空白页和图文位置。
- GIF 从清晰封面开始，按时间定位网页动画和 Canvas，隐藏控制条，压缩停留时间，最后接回封面。原例每套约 16 秒。需四张动图时分别导出四个文件。长演示优先为用户选的段落单独构建短版。处理公众号文章时，用相对路径插入对应段落，逐张检查实际动效、大小及手机排版，遵守当前项目的归档和发布约定。
- 默认 GIF 为 720×405、10 fps。文件过大可加 `GIF_WIDTH=640` 重跑。宽度范围 320–1920 且是 16 的倍数。GIF 最多 256 色，暗场和渐变需复核。已生成文件默认保留，`--replace` 允许覆盖同名导出物。

## 环境和排查

导出需要 Chrome、playwright-core，PPTX 另需 pptxgenjs。先使用已安装依赖。脚本从用户缓存目录和脚本的模块搜索路径解析模块。缺少时可安装到独立缓存。

```bash
npm install --prefix "$HOME/.cache/html-ppt-generator" --no-audit --no-fund --ignore-scripts playwright-core pptxgenjs
```

默认调用 Chrome 的 chrome 通道，其他 Chromium 可用 `CHROME_PATH` 传浏览器可执行文件。GIF 需要支持 palettegen、paletteuse 的 FFmpeg。可选 Gifsicle 做压缩。程序依次使用环境变量 `FFMPEG`、`GIFSICLE` 指定的路径、用户缓存下的 `bin/ffmpeg`、`bin/gifsicle` 或系统 PATH。不要把本机二进制文件放进技能包。

若浏览器或导出依赖暂时不可用，先生成并验证 HTML，再说明具体未验证的项目。手动 PDF 可在 Chrome 打印中开启背景图形、关闭页眉页脚、选择无边距。

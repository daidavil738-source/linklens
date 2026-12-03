# LinkLens · 社交媒体链接解析

纯静态中文网页，无需构建或第三方依赖。支持批量提取分享链接、平台识别、账号与作品 ID 提取、复制和 JSON 导出，支持 TXT 导入。

支持抖音、快手、小红书、Bilibili、微博、YouTube、TikTok、Instagram、X / Twitter、Facebook。

## 使用

直接打开 `index.html`，或运行 `python -m http.server 8080` 后访问 localhost:8080。剪贴板复制需要 HTTPS 或 localhost。

## GitHub Pages

将文件放在仓库根目录，推送 main 分支，在仓库 Settings → Pages 中选择 Deploy from a branch、main、/(root) 并保存。

## 范围

解析 URL 中已有的信息，不请求平台 API，不下载媒体，不展开短链接。短链接显示跳转提示；未知平台仅整理 URL。不会删除小红书 xsec_token 等访问参数。链接中不含的信息不会推测补全。社交平台改变链接格式后，规则可能需要更新。

输入不上传或持久化。点击“访问原链接”后由对应网站处理访问。

## 校验

安装 Node.js 后运行 `node parser.test.cjs`。

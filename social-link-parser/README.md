# LinkLens · Vercel 作品解析版

## 上传和部署

把本目录中的文件与 api 文件夹一起放到 GitHub 仓库根目录。若仓库中使用子目录，在 Vercel 的 Root Directory 选择该目录。

Vercel 使用 Other 预设，无需 Build Command；Output Directory 使用项目根目录。不要只上传 index.html，也不要将 api 文件夹当作普通静态资源单独部署。

在 Vercel 项目 Settings → Environment Variables 添加：

- 名称：RAPIDAPI_KEY
- 值：你自己的 RapidAPI 密钥
- 环境：Production；如需预览测试，也勾选 Preview

保存后重新部署（Redeploy）。环境变量不要使用 NEXT_PUBLIC_ 或 VITE_ 前缀，不要放进网页、vercel.json 或 GitHub。此前在聊天中贴出的密钥建议在 RapidAPI 轮换，再配置新值。

## 请求链路

用户粘贴分享链接 → 页面 POST /api/parse → Vercel 后端带 x-rapidapi-key 请求固定 RapidAPI /fetch 接口 → 页面展示作品。

后端使用 URLSearchParams 对分享链接编码，发送 GET 请求和 x-rapidapi-host、x-rapidapi-key 头，与提供的 curl 对应。用户无需输入 API 密钥。

页面展示所提供的 53 个平台名称（快手重复项合并）；后端不再局限于最初的 5 个平台，而是将有效的公开网站链接交给固定 RapidAPI 接口解析，实际支持情况以供应商返回为准。页面支持视频、图片、音频、封面和标题，兼容常见 data/result、medias、videos、images 返回字段。完整 JSON 收在“查看接口数据”里，支持导出。

## 验证与限制

运行 node parser.test.cjs 和 node integration.test.mjs。测试使用模拟响应，不会产生 RapidAPI 消费。尚未使用真实订阅调用接口；如果供应商的返回字段不同，需要根据真实 JSON 适配 media.js。

普通静态 HTTP 服务和 GitHub Pages 不会执行 Vercel api 后端。联调请在 Vercel 预览部署中进行。

源站防盗链、媒体有效期或浏览器格式支持可能影响预览。“打开 / 下载”打开供应商提供的媒体链接，是否下载取决于媒体服务器响应。

公开站点的解析调用会消耗你自己的接口额度。当前有平台域名限制、单批最多 10 条和跨站浏览器请求检查，但这些不等同于服务端身份验证或额度限制；面向大量用户时，应在 Vercel 或网关增加限流/验证。

## 直接链接下载版

解析结果保留视频、音频、图片预览。下载按钮直接使用接口提供的原始媒体地址，并设置 download 属性，不调用下载后端、不弹出站内预览、不主动打开新窗口。跨域资源是否下载由浏览器与源站响应头决定，download 属性不能强制跨域下载；若浏览器忽略该属性，仍可能导航至媒体地址。需要强制保存时再添加后端处理。

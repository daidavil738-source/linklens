# 每个 IP 每天三次：部署步骤

## 规则

每个 IP 每天最多成功调用解析接口 3 次，北京时间（UTC+8）00:00 重置。批量中的每条链接各算一次。上游失败、超时、无效输入不计次。并发请求先占位，成功后提交，失败后退还，意外中断的临时占位 90 秒后释放。

Redis 是共享持久化计数；刷新、更换浏览器、Vercel 多实例和重新部署不会清除当天额度。数据库里用 HMAC 哈希保存 IP 标识，不存明文 IP。同一 IP 共用额度，换 IP 可获得另一份额度，IPv6 地址变化同样可能获得新额度，因此这不是实名用户识别。

## 必须配置

1. 创建 Upstash Redis 数据库，可以从 Vercel Marketplace 集成 Upstash，或在 Upstash 控制台创建。
2. 找到数据库的 REST URL 和 REST Token（需有写入权限）。
3. Vercel 项目 Settings 的环境变量中添加以下三个变量：
   - UPSTASH_REDIS_REST_URL：数据库 REST URL
   - UPSTASH_REDIS_REST_TOKEN：数据库 REST Token
   - IP_HASH_SALT：自行设置至少 32 位的随机字符串，长期保持不变
4. 原来的 RAPIDAPI_KEY 保留。以上变量全部只放后端环境变量，不上传 GitHub。
5. 上传更新包，保持 api 和 lib 文件夹结构。勾选 Production，需要预览环境时也勾选 Preview，然后 Redeploy。

如果集成自动创建的变量名称不一致，请将其 REST URL/Token 分别复制到上述确切变量名。IP_HASH_SALT 仍需自行添加。

未配置 Redis 或存储故障时返回 503，不会无限放行。只支持直接通过 Vercel 入口获取 IP；如果前面另外套了代理/CDN，可能读到代理出口 IP，部署后需核对。不要直接信任浏览器提交的 IP。

## 验证

node integration.test.mjs

模拟测试覆盖并发、IP 隔离、失败退款、Redis 故障、北京时间日期边界；尚未连接真实 Redis/Vercel 验证。上线后用同一 IP 成功解析三次，第四次应出现额度用尽；隔天自动恢复。不要把测试用的请求头当作线上信任来源。

## 配置文档

Vercel 请求头：https://vercel.com/docs/headers/request-headers
Upstash REST API：https://upstash.com/docs/redis/features/restapi

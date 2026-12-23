# Python + JavaScript 部署

[English](README.md) · [部署总览](../README.zh-CN.md)

新项目按 [Windows 部署手册](../windows.zh-CN.md)操作，第一步设 `$variant = 'js'`。构建目录为 `frontend-javascript`，生产入口为 [Compose](docker-compose.prod.yml) 和 [Nginx](../../frontend-javascript/nginx.conf)。首次准备会生成与 [Compose 示例](.env.prod.example) 对应的私有配置。Web 默认在 `http://127.0.0.1:18081/login`，通过同源 `/api/v1` 连接 Python。

[开发栈](docker-compose.dev.yml)自带开发 MySQL，按[源码开发](../README.zh-CN.md#源码开发栈)启动。不要用于生产初始化。旧版 JS 生产配置需先核对路径、网络和端口，不能直接覆盖现有部署。

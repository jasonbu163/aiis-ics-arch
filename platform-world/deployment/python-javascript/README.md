# Python + JavaScript deployment

[中文](README.zh-CN.md) · [Deployment index](../README.md)

For a new site follow the [Windows guide](../windows.md) with `$variant = 'js'` in step 1. Build in `frontend-javascript` and use production [Compose](docker-compose.prod.yml) and [Nginx](../../frontend-javascript/nginx.conf). Preparation generates the private settings described in the [Compose example](.env.prod.example). Web defaults to `http://127.0.0.1:18081/login` and reaches Python through same-origin `/api/v1`.

The [development stack](docker-compose.dev.yml) includes development MySQL. Use the [source development guide](../README.md#source-development-stack) and keep it separate from production initialization. Check paths, networks and ports before replacing any legacy JS deployment.

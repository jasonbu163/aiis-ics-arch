# ============================================================================
# AIIS ICS Architecture backend image.
# ============================================================================

# 基础镜像固定到当前验证过的 Python 3.11 slim manifest，避免浮动 build source。
ARG PW_SOURCE=cn
ARG PW_LIBRARY=
FROM ghcr.m.daocloud.io/astral-sh/uv:0.7.8@sha256:0178a92d156b6f6dbe60e3b52b33b421021f46d634aa9f81f42b91445bb81cdf AS uv-cn
FROM ghcr.io/astral-sh/uv:0.7.8@sha256:0178a92d156b6f6dbe60e3b52b33b421021f46d634aa9f81f42b91445bb81cdf AS uv-official
FROM uv-${PW_SOURCE} AS uv

FROM ${PW_LIBRARY}python:3.11-slim@sha256:db3ff2e1800a8581e2c48a27c3995339d47bdf046da21c7627accd3d51053a93

# 设置工作目录
ARG PW_SOURCE
WORKDIR /app

# 设置环境变量
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    UV_PYTHON=/usr/local/bin/python3 \
    UV_LINK_MODE=copy

# 固定基础镜像提供时区数据，运行依赖仅使用锁定的二进制包。
RUN test -f /usr/share/zoneinfo/Asia/Shanghai

# 安装固定版本 uv；不使用浮动标签，保持依赖解析工具可复现。
COPY --from=uv /uv /uvx /bin/

# 复制依赖文件
COPY pyproject.toml uv.lock ./

# 安装 Python 依赖
# 仅替换构建副本的地址，保留所有锁定版本与哈希。
ARG PW_PYTHON_SOURCE
ARG PW_UV_CONCURRENCY
ARG PW_UV_TIMEOUT_SECONDS
RUN if [ "${PW_PYTHON_SOURCE:-$PW_SOURCE}" = official ]; then \
      sed -i -e 's|https://mirrors.aliyun.com/pypi/simple/|https://pypi.org/simple/|g' \
             -e 's|https://mirrors.aliyun.com/pypi/packages/|https://files.pythonhosted.org/packages/|g' pyproject.toml uv.lock; \
    else test "${PW_PYTHON_SOURCE:-$PW_SOURCE}" = cn; fi && \
    if [ -n "$PW_UV_CONCURRENCY" ]; then export UV_CONCURRENT_DOWNLOADS="$PW_UV_CONCURRENCY"; fi && \
    if [ -n "$PW_UV_TIMEOUT_SECONDS" ]; then export UV_HTTP_TIMEOUT="$PW_UV_TIMEOUT_SECONDS"; fi && \
    uv sync --frozen --no-dev --no-install-project --no-build

ENV PATH="/app/.venv/bin:$PATH"

# 只复制生产运行入口、业务源码、迁移与明确配置资源。
COPY alembic ./alembic
COPY app ./app
COPY common ./common
COPY config ./config
COPY core ./core
COPY database ./database
COPY projection ./projection
COPY scripts/maintenance ./scripts/maintenance
COPY alembic.ini main.py settings.py ./

# 创建日志目录
RUN mkdir -p logs data

# 暴露端口
EXPOSE 8000

# 健康检查
HEALTHCHECK --interval=10s --timeout=5s --start-period=10s --retries=12 \
    CMD python -c "import httpx; response = httpx.get('http://127.0.0.1:8000/health', timeout=3); response.raise_for_status()" || exit 1

# 生产入口；host、port 与 worker 数从 /app/.env 读取，reload 永久关闭。
CMD ["python", "main.py"]

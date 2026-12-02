"""按后端源码位置解析新旧布局，供合同验证和私有文件守卫使用。"""

from pathlib import Path


def repository_root(backend: Path) -> Path:
    """PW 新布局跳过工程容器层，历史源码及容器沿用原父目录边界。"""
    backend = backend.resolve()
    parent = backend.parent
    if backend.name == "backend-python" and parent.name == "platform-world":
        return parent.parent
    return parent


def frontend_root(backend: Path) -> Path:
    """同级正式前端用现名，独立历史夹具继续使用冻结目录名。"""
    backend = backend.resolve()
    name = "frontend-javascript" if backend.parent != repository_root(backend) else "frontend-js"
    return backend.parent / name

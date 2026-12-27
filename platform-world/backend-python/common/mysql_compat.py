"""共享库使用的 utf8mb4_0900_bin 从 MySQL 8.0.17 起提供。"""
import re


def mysql_supported(version: str) -> bool:
    match = re.fullmatch(r"8\.(\d+)\.(\d+)(?:[-+].*)?", str(version))
    return bool(match and "mariadb" not in str(version).lower()
                and (int(match[1]), int(match[2])) >= (0, 17))


def mysql_bootstrap_supported(version: str) -> bool:
    """完整链使用 8.0.29 新增的 CREATE TRIGGER IF NOT EXISTS。"""
    return mysql_supported(version) and tuple(map(int, re.match(r"8\.(\d+)\.(\d+)", version).groups())) >= (0, 29)

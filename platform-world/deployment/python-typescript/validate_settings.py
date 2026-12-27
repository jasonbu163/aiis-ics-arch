"""仅加载后端 Settings，禁止启动应用或打印验证异常中的配置值。"""
import json
import os
import re
import sys


def validate(payload):
    from pydantic import ValidationError

    # /app/.env 与 settings.py 为只读挂载。先检查原文件，再检查 Compose 生效的覆盖项。
    os.environ.clear()
    try:
        from settings import Settings, settings
        effective = Settings(**payload["overrides"])
    except ValidationError as exc:
        errors = exc.errors(include_input=False, include_context=False, include_url=False)
        field = str(errors[0]["loc"][0])
        reason = errors[0]["type"]
        if re.fullmatch("[A-Z0-9_]+", field) and re.fullmatch("[a-z_]+", reason):
            return field+" "+reason
        return "settings invalid"

    for config in (settings, effective):
        if config.API_V1_PREFIX != "/api/v1":
            return "API_V1_PREFIX invalid"
        if not (config.MYSQL_HOST == "mysql" and config.MYSQL_PORT == 3306 and config.MYSQL_USER == "pwapp"
                and config.MYSQL_DATABASE == payload["database"] and config.MYSQL_PASSWORD == payload["password"]
                and config.MYSQL_ENABLED and config.DATABASE_TYPE == config.PRIMARY_DATABASE == "mysql"
                and not config.MYSQL_ROOT_USER and not config.MYSQL_ROOT_PASSWORD and not config.TESTING):
            return "database invalid"
        if not (config.APP_NAME.strip() and config.APP_VERSION.strip() and config.TZ == "Asia/Shanghai"
                and config.JWT_ALGORITHM == "HS256" and re.fullmatch("[a-f0-9]{64}", config.JWT_SECRET_KEY)
                and config.ACCESS_TOKEN_EXPIRE_MINUTES > 0 and config.REFRESH_TOKEN_EXPIRE_DAYS > 0
                and config.API_PERMISSION_MODE == "actions" and not config.ADMIN_BOOTSTRAP_ENABLED
                and not config.SUPERVISOR_BOOTSTRAP_ENABLED and not config.OPERATOR_BOOTSTRAP_ENABLED):
            return "settings invalid"
    return "ok"


if __name__ == "__main__":
    if sys.argv[1:] != ["--settings"]:
        print("Internal Settings check: --settings with isolated stdin and mounts")
    else:
        try:
            print(validate(json.load(sys.stdin)))
        except Exception:
            print("settings invalid")

"""排班部署采用开关。"""
from pydantic_settings import BaseSettings, SettingsConfigDict

from settings import resolve_env_file


class SchedulingSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=resolve_env_file(), case_sensitive=True, extra="ignore")

    SCHEDULING_ADOPTED: bool = False


scheduling_settings = SchedulingSettings()

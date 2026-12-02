"""跨表计复用的能耗采样组目录。"""
from sqlalchemy import BigInteger, Boolean, Column, String, text
from sqlalchemy.dialects.mysql import VARCHAR

from database import Base


class EnergySamplingGroup(Base):
    __tablename__ = "energy_sampling_groups"

    group_key = Column(VARCHAR(64, charset="utf8mb4", collation="utf8mb4_bin"), primary_key=True)
    name_zh = Column(String(128), nullable=False)
    name_en = Column(String(128), nullable=False)
    sort_order = Column(BigInteger(), nullable=False, server_default=text("0"))
    enabled = Column(Boolean(), nullable=False, server_default=text("1"))

    __table_args__ = {"mysql_engine": "InnoDB", "mysql_charset": "utf8mb4"}

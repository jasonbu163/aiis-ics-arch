"""维保停机类型与已发布的旧停机错误形状。"""

# 旧中文来源仍按原停机字典语义归一化。
STOP_TYPE_ALIASES = {
    "计划停机": "scheduled", "换卷时间": "coilChange", "换卷": "coilChange", "换辊": "coilChange",
    "设备故障": "equipment", "原料不足": "material", "待料": "material",
    "质量问题": "qualityIssue", "quality_issue": "qualityIssue", "其他": "other",
}


def normalize_downtime_reason(value):
    return STOP_TYPE_ALIASES.get(value, value)


class LegacyStopError(Exception):
    def __init__(self, code, key):
        super().__init__(key)
        self.code = code
        self.key = key

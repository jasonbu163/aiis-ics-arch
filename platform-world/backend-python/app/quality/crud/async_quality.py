"""
文件路径: /backend/app/quality/crud/async_quality.py
功能描述: 质量模块异步 CRUD
主要功能:
    - 查询 SPC 测量点
"""
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.quality.models.quality import QualitySPCMeasurement


class AsyncQualityCRUD:
    """质量模块 SQL 执行层。"""

    async def list_spc_measurements(
        self,
        db: AsyncSession,
        item: str,
        grade: str | None = None,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> list[QualitySPCMeasurement]:
        query = select(QualitySPCMeasurement).where(QualitySPCMeasurement.item == item)

        if grade:
            query = query.where(QualitySPCMeasurement.grade == grade)
        if start_date:
            query = query.where(QualitySPCMeasurement.measured_at >= start_date)
        if end_date:
            # 上海本地 DATETIME 的日期上界包含整天，保留原有时间戳上界语义。
            try:
                next_day = date.fromisoformat(end_date) + timedelta(days=1)
            except (ValueError, OverflowError):
                query = query.where(QualitySPCMeasurement.measured_at <= end_date)
            else:
                query = query.where(QualitySPCMeasurement.measured_at < next_day)

        result = await db.execute(query.order_by(QualitySPCMeasurement.measured_at))
        return list(result.scalars().all())


quality_crud = AsyncQualityCRUD()

"""能源来源登记的历史身份查询异常须回滚，避免依赖正常退出时误提交。"""
from datetime import datetime
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, Mock, patch

from sqlalchemy.exc import DBAPIError
from sqlalchemy.ext.asyncio import AsyncSession

from app.equipment_observation.services import energy_write_sources


class EnergyWriteSourceRollbackTests(IsolatedAsyncioTestCase):
    async def test_history_query_failure_rolls_back_and_propagates(self):
        db = Mock(spec=AsyncSession)
        failure = DBAPIError(None, None, RuntimeError("history unavailable"))
        db.execute.side_effect = failure
        clock = AsyncMock(return_value=datetime(2026, 12, 23, 8))
        with patch.object(energy_write_sources, "current_clock", clock):
            with self.assertRaises(DBAPIError) as caught:
                await energy_write_sources.create(db, "fixture-source", None, True)
        self.assertIs(caught.exception, failure)
        db.flush.assert_awaited_once_with()
        db.execute.assert_awaited_once()
        db.rollback.assert_awaited_once_with()
        db.commit.assert_not_called()
        self.assertEqual([call[0] for call in db.method_calls], ["add", "flush", "execute", "rollback"])

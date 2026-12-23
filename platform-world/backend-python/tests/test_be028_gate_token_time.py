"""门禁协议按刷新后的 UTC 到期时间返回，独立于宿主时区。"""
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, Mock

from app.control_agent.schemas.authorization import ControlAgentGateTokenCreate
from app.control_agent.services.async_authorization import ControlAgentAuthorizationService


class GateTokenTimeTests(IsolatedAsyncioTestCase):
    async def test_refreshed_protocol_expiry(self):
        actor = SimpleNamespace(id=1, username="issuer", role="admin")
        request = ControlAgentGateTokenCreate(subjectUserId=1, subjectUsername="issuer")
        result = Mock()
        result.scalar_one_or_none.return_value = actor
        for stored in (
            datetime(2027, 1, 1),
            datetime(2027, 1, 1, tzinfo=timezone.utc),
            datetime(2027, 1, 1, 8, tzinfo=timezone(timedelta(hours=8))),
        ):
            with self.subTest(stored=stored):
                async def refresh(row):
                    row.id = 2
                    row.expires_at = stored

                db = SimpleNamespace(add=Mock(), execute=AsyncMock(return_value=result),
                                     commit=AsyncMock(), refresh=refresh)
                issued = await ControlAgentAuthorizationService().issue_gate_token(db, request, actor)
                self.assertEqual(issued.model_dump(mode="json", by_alias=True)["expiresAt"],
                                 "2027-01-01T00:00:00Z")

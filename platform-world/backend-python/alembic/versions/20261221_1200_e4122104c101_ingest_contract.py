"""采集历史写入合同。只允许已核实目标和停写窗口的在线操作。"""
from alembic import context, op
from sqlalchemy import inspect, text
from sqlalchemy.orm import Session

revision = 'e4122104c101'
down_revision = 'c716ab3d90ef'
branch_labels = None
depends_on = None

HISTORY = 'acq_plc_facts_history'


def _preflight(expected_revision, *, before_extension):
    if context.is_offline_mode():
        raise RuntimeError('ingest contract requires online preflight')
    target = context.config.attributes.get('plc_facts_maintenance', {})
    if target.get('writes_paused') is not True or not target.get('database') or not target.get('server_uuid'):
        raise RuntimeError('missing explicit maintenance target or paused writes')

    from app.plc_facts.crud.sync_v2_maintenance import _LAYOUT, check_layout, check_target

    conn = op.get_bind()
    with Session(bind=conn, join_transaction_mode='rollback_only') as db:
        check_target(db, {'schema': target['database'], 'serverUuid': target['server_uuid']})
        if db.scalars(text('SELECT version_num FROM alembic_version FOR UPDATE')).all() != [expected_revision]:
            raise RuntimeError('unexpected acquisition maintenance revision')
        check_layout(db, before_extension=before_extension)
    inspector = inspect(conn)
    for table in _LAYOUT.values():
        indexes = inspector.get_indexes(table.name)
        for index in table.indexes:
            if not any(item['name'] == index.name and item['column_names'] == index.columns.keys()
                       and not item.get('dialect_options', {}).get('mysql_length') for item in indexes):
                raise RuntimeError(f'incompatible acquisition index: {index.name}')
    previous = context.script.get_revision('a1c307f8d2e4').module
    previous._require_triggers(conn, HISTORY)
    return conn


def upgrade():
    conn = _preflight(down_revision, before_extension=True)
    if any(column['name'] == 'ingest_contract' for column in inspect(conn).get_columns(HISTORY)):
        _preflight(down_revision, before_extension=False)
        raise RuntimeError('extension already present at predecessor; inspect interrupted DDL, do not stamp')
    op.execute('ALTER TABLE acq_plc_facts_history ADD COLUMN ingest_contract '
               'VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin NULL DEFAULT NULL')
    _preflight(down_revision, before_extension=False)


def downgrade():
    conn = _preflight(revision, before_extension=False)
    if conn.scalar(text('SELECT 1 FROM acq_plc_facts_history WHERE ingest_contract IS NOT NULL LIMIT 1')):
        raise RuntimeError('recorded ingest contracts prohibit downgrade')
    op.drop_column(HISTORY, 'ingest_contract')

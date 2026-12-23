# Field Flow Python development guide

[简体中文](DEVELOPMENT_GUIDE.zh-CN.md) · [README](README.md) · [Code index](CODE_INDEX.md)

## Trace one iteration

Use this standalone Python project to prototype a typed S7 INT flow. `__main__.py` delegates to `cli.py`. `config.py` validates the YAML v1 file. `Runtime._flow` owns the loop and chooses an async `once` function. Start with the [three examples](examples/README.md).

| Configuration | Business rule | What to observe |
| --- | --- | --- |
| [loopback.yaml](config/loopback.yaml) | `demo01` calls GET, `parse_input`, then `Execution.apply` for an intent. | A valid idle response creates no intent. |
| [basic02.yaml](config/basic02.yaml) | `plc_guard_get_int` awaits `owner.read` on the target before GET. | Nonnegative values skip GET. A failed read must not substitute zero. |
| [basic03.yaml](config/basic03.yaml) | `get_value_guard_int` checks the parsed value. | 1 and 100 pass, 0 and 101 return `guard_false`. |

## Bring a DB requirement into a prototype

Use DS/DAA point exports as review material. Python accepts its own YAML v1. It has no loader for `.db`, `.udt`, `aiis.plc_points`, `ff.plc` or `aiis.flow`. Verify `target.plc_id`, `db_number`, `db_size_bytes`, `byte_offset` and `type: INT` against the reviewed non-optimized DB. One target occupies two bytes. A DB containing 778 leaves does not create 778 flows. Flag unsupported types and required HTTP response transformations before designing a test.

## Implement a new condition

1. Reuse the relevant `once` signature in `src/field_flow/app/`. Keep `parse_input` ahead of business filtering. It checks command identity, time and INT range. Never send an arbitrary GET response straight to the driver.
2. Add a distinct kind only for distinct behavior. Update the allowlist in `config.py`, explicit imports and dispatch in `runtime.py`, then add a matching YAML example. A method needing `owner` must receive it explicitly. See the [teaching01 exercise](USER_GUIDE.md) for the wiring in an isolated copy.
3. Keep scheduling outside `once`. Route accepted intents through `Execution.apply` and the existing per-PLC queue. Preserve the command ID and unknown outcome across restarts. An S7 acknowledgement does not prove PLC program acceptance.

## Verify the change

From this directory with CPython 3.11 and locked dependencies, run `uv run --locked --python 3.11 --no-python-downloads python -m pytest tests/unit`. For a new guard, add assertions to [the example tests](tests/test_basic_examples.py) on GET, reads, writes and state changes. Follow the example guide with private synthetic state and local fixtures. Dry run still contacts the fixture. Exercise stale, duplicate and conflicting commands separately from valid guard rejection.

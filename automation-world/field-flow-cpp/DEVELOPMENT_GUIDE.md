# Field Flow C++ development guide

[简体中文](DEVELOPMENT_GUIDE.zh-CN.md) · [README](README.md) · [Code index](CODE_INDEX.md)

**Planning only.** This directory contains documentation. There is no C++ entry point, dependency lock, build command, driver, configuration loader or test suite. No DB import or S7 capability has been demonstrated here.

## Evaluate a future task

1. Identify the requested operation, PLC type, address source and expected evidence. A TIA DB/UDT describes a layout. A DS/DAA `aiis.plc_points` file is a point catalog. An FFS `aiis.flow` file describes a graph. Rust and C# use distinct subsets of `ff.plc`. None implies a C++ reader.
2. Use the [reference index](CODE_INDEX.md) to compare parsing, command identity, bounded device queues and recovery after uncertain writes. Record which semantics the proposed task actually requires. Keep language, build and driver choices open until scoped.
3. When implementation exists, replace the planning entries with local source, locked build steps, fixtures and tested platform limits. Keep sibling test results attributed to their own projects.

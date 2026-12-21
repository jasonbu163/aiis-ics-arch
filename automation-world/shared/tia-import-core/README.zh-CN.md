# AIIS TIA 导入核心

[English](README.md)

`aiis-tia-import-core` 0.1.0为publish=false、edition2021、仅标准库本地crate。原始基线为[DAA-006 r3](../../data-acquisition-agent/plans/DAA-006-point-naming-and-import-reuse/spec.md)；DAA以`../../shared/tia-import-core`真实path依赖消费。不建workspace，不依赖registry/runtime/serde或I/O。

[src/lib.rs](src/lib.rs)公开`scan_sources(&[SourceInput], ImportProfile)`，保留调用方UTF-8/BOM/CRLF原字节、安全分界及块级定位诊断；`expand_db(catalog, DeclarationRef, closure)`逐DB使用显式闭包；`layout_standard(ExpandedDb, LayoutProfile)`输出理论byte/bit/长度；`plan_names(NameBatch)`对完整namespace同时命名；`validate_manual_name`与`type_suffix`复用固定规则。低层parser DTO/函数仅用于DAA原来源适配，不构成来源证明或持久化API。

增量API `resolve_udt_dependencies(catalog, db, choices)`复用已扫描AST，自动补全唯一的直接/嵌套UDT依赖；同名定义保留显式来源选择，缺失/循环返回字段路径和类型诊断。它只生成计划，不分配ID或改写来源；原`expand_db`与命名/布局合同不变。早期 v1 流程中，DS 扫描和预览使用该计划，DAA 显式选择依赖。新草稿见下方第二版导入与布局。

旧版 profile 为`tia-subset-v1`、`siemens-step7-v20-standard-word-v1`、`tia-point-name-v1`，命名黄金版本v1。见[fixture](fixtures/README.zh-CN.md)、[DTO](src/model.rs)、[命名](src/naming.rs)和[独立消费者测试](tests/contract.rs)。

旧版支持命名DATA_BLOCK/TYPE、有界STRUCT/UDT闭包、负/非零下界的一维标量/STRUCT/UDT数组、注释、VERSION、NON_RETAIN/RETAIN和既有布尔S7_SetPoint属性；展开≤8层/4096叶、数组≤1024。UTF-8/源预算明确。初值/BEGIN跳过，不导入或执行。未知语法/类型/属性、声明歧义、缺失/循环UDT、嵌套/多维数组与超限拒绝。STRING[1..254]可导入但整DB拒推；布局要求明确非优化完整结构，oracle不代表真实PLC地址。

命名基于结构化Field/Index、固定suffix、1–100 ASCII字节、全namespace flatten冲突及一次地址兜底，pending无名称。ConfirmedAddress由消费者负责证明确认和DB边界；一个batch必须代表一个PLC，包含停用/legacy/manual保留项。核心不分配ID、不确认或保存地址。

DAA保留raw hash/proof、不可变版本闭包、稳定ID、保守重导、SQL/CAS、receipt、激活及历史。DS自行适配instance/region/identity，校验内存边界，实现初值、大端编码、内存、权限和生命周期；消费固定清单/ref，不fork期望。本crate不实现DS、不关闭阶段B；DAA–DS协议联调及C另批。

基线HEAD=`0af5b91177f3bca63f9f3c2bef9f14004ea49944`，交付为dirty工作树增量，不是发布/ref。原parser SHA、完整文件hash、锁差异、命令raw与限制归[DAA-006 tasks](../../data-acquisition-agent/plans/DAA-006-point-naming-and-import-reuse/tasks.md)；消费者固定完整清单或后续真实ref，不能仅引用“最新DAA”。

```bash
CARGO_TARGET_DIR=.local/ARCH-PLC-003/core cargo test --manifest-path automation-world/shared/tia-import-core/Cargo.toml --locked
```

## 第二版导入与布局

在 DS、DAA 或 FFS 中，若 .db 已提供所需 TYPE，单选即可。否则同选所需 .udt。每个 DATA_BLOCK 生成一个草稿候选，TYPE 只解析依赖。块号可后补。每个 DB 独立计算理论长度，含尾部填充，须对照实际标准非优化布局核对偏移。单个数组最多 1024 项，深度最多 8 层，展开最多 4096 叶。保留旧版布局语义。导入规则 v2 不改变 aiis.plc_points v1 交换格式、采集容量或运行时读写能力。

新草稿显式选用 `tia-subset-v2` 与 `siemens-step7-v20-standard-word-v2`。允许通过 UDT 或 STRUCT 再包含一维数组，展开前检查乘积、深度、节点与文本预算。未标容量的 STRING 解析为 STRING[254]，`expand_db` 的叶子以 `default_string_capacity` 标记默认来源。保留直接多维限制。理论地址与偶数长度由 `layout_standard` 给出。遇到 STRING 或嵌套数组时 `requires_layout_review` 返回 true，消费端必须阻止自动确认，保留人工核对入口。见[合成预期](fixtures/README.zh-CN.md)。

DS 可选调用 `preview_initials`。按类型默认、字段声明、明确路径赋值取值，仅支持简单标量，字符串限可打印 ASCII 且不含转义。重复、表达式、未知路径或越界令整批预览失败，结构可独立展开。未编号草稿保留身份，补号后再调用原有命名 API。

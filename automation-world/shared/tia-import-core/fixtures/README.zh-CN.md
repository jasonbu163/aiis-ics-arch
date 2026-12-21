# TIA fixtures v1

手写公开names.db/names.udt和算法前独立冻结的expected-v1.json定义命名fixture v1，合成DB映射Names28=28、Names60=60、Names47=47。每个expected-v1 case为独立namespace，flatten碰撞batch另列。无客户源或实际端点。daa005-layout-oracle.json逐字镜像原DAA-005 oracle，SHA-256 `2f2f6fe79eea60b48357b72f8a4f352016da4c8d95220ba2e06005133c24e633`；原文件仍是单一布局规则版本，镜像不得独立修改/重排。消费者用自己的既有JSON reader，核心测试仅std；交付全hash归DAA-006 tasks。

## Synthetic778

[源文件](synthetic778.db) 与[预编制清单](synthetic778.tsv) 按路径、类型、字节、位、宽度对照。实现前按固定地址序列编制。下标 −2 至 7 的单元基址为 454 × (下标 + 2)。三个 BOOL 从位 0 开始，计数、读数、默认 256 字节串分别从相对字节 2、98、198 开始。尾部状态、INT、REAL 和两串起始地址分别为 4540、4542、4544、4548、4556。末端为 4564。位打包和填充依据见 v1 oracle，另参见 [STRING 结构](https://docs.tia.siemens.cloud/r/en-us/v20/data-types/character-strings/character-strings/structure-of-a-string-tag) 和[默认容量](https://docs.tia.siemens.cloud/r/en-us/v20/declaring-the-block-interface/declare-block-interface-in-the-textual-view/declaration-of-string-and-wstring)。仍缺少独立 TIA 编译地址样本。

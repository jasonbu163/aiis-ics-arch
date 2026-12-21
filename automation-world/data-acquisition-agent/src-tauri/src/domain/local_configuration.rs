//! 本地配置v1：稳定身份、完整结构、唯一启用与跨DB采集组准入；不依赖设备或SQL。
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
pub(crate) type LocalResult<T> = Result<T, String>;
pub(crate) const UPLOAD_DECIMAL_PLACES: std::ops::RangeInclusive<u8> = 1..=6;
pub(crate) fn id() -> String {
    uuid::Uuid::new_v4().to_string()
}
pub(crate) fn valid_id(s: &str) -> bool {
    uuid::Uuid::parse_str(s)
        .map(|v| v.get_version_num() == 4)
        .unwrap_or(false)
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Configuration {
    pub schema_version: u32,
    pub plcs: Vec<Plc>,
    pub dbs: Vec<Db>,
    pub points: Vec<Point>,
    #[serde(default, skip_serializing_if = "BTreeSet::is_empty")]
    pub manual_point_ids: BTreeSet<String>,
    pub groups: Vec<Group>,
    pub sources: Vec<SourceDocument>,
    pub storage: StoragePolicy,
    #[serde(
        default,
        skip_serializing_if = "BTreeMap::is_empty",
        deserialize_with = "display_name_map"
    )]
    pub point_display_names: BTreeMap<String, PointDisplayNames>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub catalog_bindings: Vec<super::plc_catalog::CatalogBinding>,
    #[serde(
        default,
        skip_serializing_if = "BTreeMap::is_empty",
        deserialize_with = "legacy_name_map"
    )]
    pub point_legacy_display_names: BTreeMap<String, String>,
    // 上报精度随配置版本保留，Point 和本地采集值保持原有结构。
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub point_upload_decimal_places: BTreeMap<String, u8>,
    // 随激活上下文冻结。旧上下文缺少此字段时按原数值文本构造 POST。
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub real_upload_format: Option<RealUploadFormat>,
}
impl Default for Configuration {
    fn default() -> Self {
        Self {
            schema_version: 1,
            plcs: vec![],
            dbs: vec![],
            points: vec![],
            manual_point_ids: BTreeSet::new(),
            groups: vec![],
            sources: vec![],
            storage: StoragePolicy::default(),
            point_display_names: BTreeMap::new(),
            catalog_bindings: vec![],
            point_legacy_display_names: BTreeMap::new(),
            point_upload_decimal_places: BTreeMap::new(),
            real_upload_format: None,
        }
    }
}
#[derive(Clone, Copy, Debug, Eq, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub(crate) enum RealUploadFormat {
    F32,
}
/// 显示名属于配置而非 Point/PointFact；语言、空格及 Unicode 原样保存。
#[derive(Clone, Debug, Default, Serialize, Deserialize, PartialEq)]
#[serde(deny_unknown_fields)]
pub(crate) struct PointDisplayNames {
    #[serde(rename = "zh-CN", deserialize_with = "display_name")]
    pub zh_cn: String,
    #[serde(rename = "en-US", deserialize_with = "display_name")]
    pub en_us: String,
}
impl PointDisplayNames {
    pub fn empty(&self) -> bool {
        self.zh_cn.is_empty() && self.en_us.is_empty()
    }
    pub fn valid(&self) -> bool {
        self.zh_cn.len() <= 256 && self.en_us.len() <= 256
    }
}
fn display_name<'de, D: serde::Deserializer<'de>>(d: D) -> Result<String, D::Error> {
    let value = String::deserialize(d)?;
    if value.len() > 256 {
        return Err(serde::de::Error::custom("point_display_name_limits"));
    }
    Ok(value)
}
fn display_name_map<'de, D: serde::Deserializer<'de>>(
    d: D,
) -> Result<BTreeMap<String, PointDisplayNames>, D::Error> {
    struct Names;
    impl<'de> serde::de::Visitor<'de> for Names {
        type Value = BTreeMap<String, PointDisplayNames>;
        fn expecting(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
            f.write_str("a map of unique point IDs to display names")
        }
        fn visit_map<A: serde::de::MapAccess<'de>>(
            self,
            mut map: A,
        ) -> Result<Self::Value, A::Error> {
            let mut names = BTreeMap::new();
            while let Some((key, value)) = map.next_entry()? {
                if names.insert(key, value).is_some() {
                    return Err(serde::de::Error::custom("duplicate point display name ID"));
                }
            }
            Ok(names)
        }
    }
    d.deserialize_map(Names)
}
fn legacy_name_map<'de, D: serde::Deserializer<'de>>(
    d: D,
) -> Result<BTreeMap<String, String>, D::Error> {
    struct Names;
    impl<'de> serde::de::Visitor<'de> for Names {
        type Value = BTreeMap<String, String>;
        fn expecting(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
            f.write_str("a map of unique point IDs to unlabelled display names")
        }
        fn visit_map<A: serde::de::MapAccess<'de>>(
            self,
            mut map: A,
        ) -> Result<Self::Value, A::Error> {
            let mut names = BTreeMap::new();
            while let Some((key, value)) = map.next_entry::<String, String>()? {
                if value.len() > 256 || names.insert(key, value).is_some() {
                    return Err(serde::de::Error::custom("invalid legacy display name"));
                }
            }
            Ok(names)
        }
    }
    d.deserialize_map(Names)
}
pub(crate) fn validate_point_settings(c: &Configuration) -> LocalResult<()> {
    let mut definitions = BTreeMap::new();
    for point in &c.points {
        definitions
            .entry(point.id.as_str())
            .or_insert((0usize, point.data_type.as_str()))
            .0 += 1;
    }
    let unique =
        |id: &str| valid_id(id) && definitions.get(id).is_some_and(|(count, _)| *count == 1);
    for (id, names) in &c.point_display_names {
        if !unique(id) || !names.valid() {
            return Err("point_display_names_invalid".into());
        }
    }
    for (id, value) in &c.point_legacy_display_names {
        if !unique(id) || value.len() > 256 {
            return Err("point_display_names_invalid".into());
        }
    }
    for (id, places) in &c.point_upload_decimal_places {
        if !valid_id(id)
            || !matches!(definitions.get(id.as_str()), Some(&(1, "REAL" | "LREAL")))
            || !UPLOAD_DECIMAL_PLACES.contains(places)
        {
            return Err("point_upload_decimal_places_invalid".into());
        }
    }
    Ok(())
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Plc {
    pub id: String,
    pub name: String,
    pub enabled: bool,
    pub host: String,
    pub port: u16,
    pub rack: u8,
    pub slot: u8,
    pub connect_timeout_ms: u32,
    pub io_timeout_ms: u32,
    pub deadline_ms: u32,
}
impl Plc {
    pub fn endpoint(&self) -> String {
        format!("{}:{}:{}/{}", self.host, self.port, self.rack, self.slot)
    }
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct StoragePolicy {
    pub quota_bytes: u64,
    pub retention_days: u32,
}
impl Default for StoragePolicy {
    fn default() -> Self {
        Self {
            quota_bytes: 1024 * 1024 * 1024,
            retention_days: 7,
        }
    }
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct SourceDocument {
    pub id: String,
    pub name: String,
    pub content: String,
    pub sha256: String,
    pub plc_id: String,
    pub db_number: Option<u16>,
    pub diagnostics: Vec<Issue>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub lineage_id: Option<String>,
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct FieldNode {
    pub name: String,
    pub path: String,
    pub data_type: String,
    pub line: usize,
    pub comment: String,
    pub lower: Option<i32>,
    pub upper: Option<i32>,
    pub children: Vec<FieldNode>,
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Db {
    pub id: String,
    pub plc_id: String,
    pub source_id: String,
    pub name: String,
    #[serde(
        serialize_with = "serialize_number",
        deserialize_with = "deserialize_number"
    )]
    pub number: u16,
    pub length: u32,
    pub complete: bool,
    pub flat: bool,
    pub tree: Vec<FieldNode>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub import_binding: Option<super::source_import::ImportBinding>,
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Address {
    pub offset: u32,
    pub bit: Option<u8>,
    pub confirmed: bool,
    pub origin: String,
    pub reason: String,
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Point {
    pub id: String,
    pub plc_id: String,
    pub db_id: String,
    pub source_path: String,
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub name_mode: Option<super::point_naming::NameMode>,
    pub data_type: String,
    pub comment: String,
    pub enabled: bool,
    pub group_id: Option<String>,
    pub address: Option<Address>,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct ManualPointRow {
    pub name: String,
    pub data_type: String,
    pub byte_offset: u32,
    pub bit_offset: Option<u8>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ManualPointError {
    pub error_code: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub row: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub required_length: Option<u64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conflict_row: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conflict_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conflict_first_byte: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conflict_last_byte: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conflict_bit: Option<u32>,
}

impl ManualPointError {
    pub fn at(code: &str, row: usize) -> Self {
        Self {
            row: Some(row),
            ..code.into()
        }
    }
}
impl From<String> for ManualPointError {
    fn from(error_code: String) -> Self {
        Self {
            error_code,
            row: None,
            required_length: None,
            conflict_row: None,
            conflict_name: None,
            conflict_first_byte: None,
            conflict_last_byte: None,
            conflict_bit: None,
        }
    }
}
impl From<&str> for ManualPointError {
    fn from(code: &str) -> Self {
        code.to_owned().into()
    }
}

// 运行时仍使用正 u16。草稿和 IPC 的空值只编码为 null，拒绝显式数字 0。
pub(crate) fn serialize_number<S: serde::Serializer>(n: &u16, s: S) -> Result<S::Ok, S::Error> {
    std::num::NonZeroU16::new(*n).serialize(s)
}
fn deserialize_number<'de, D: serde::Deserializer<'de>>(d: D) -> Result<u16, D::Error> {
    Ok(Option::<std::num::NonZeroU16>::deserialize(d)?.map_or(0, |n| n.get()))
}
impl Db {
    pub fn automatic_length(&self) -> bool {
        self.v2()
            && self
                .import_binding
                .as_ref()
                .is_some_and(|b| b.reserved_length.is_none())
    }
    pub fn v2(&self) -> bool {
        self.import_binding
            .as_ref()
            .is_some_and(|b| b.v2_types.is_some())
    }
}
pub(crate) fn manual_point_path(id: &str) -> String {
    format!("__manual_{id}")
}

pub(crate) fn manual_point_width(t: &str) -> Option<u32> {
    let width = acquisition_width(t)?;
    if t.starts_with("STRING[") && t != format!("STRING[{}]", width - 2) {
        return None;
    }
    Some(width)
}

pub(crate) fn validate_manual_point(c: &Configuration, db: &Db, p: &Point) -> LocalResult<()> {
    if !db.complete
        || p.db_id != db.id
        || p.plc_id != db.plc_id
        || !c.plcs.iter().any(|plc| plc.id == db.plc_id)
        || c.catalog_bindings.iter().any(|b| b.local_db_id == db.id)
        || manual_point_width(&p.data_type).is_none()
        || !valid_id(&p.id)
        || c.points.iter().filter(|other| other.id == p.id).count() != 1
        || p.source_path != manual_point_path(&p.id)
        || p.name_mode != Some(super::point_naming::NameMode::Manual)
        || c.points.iter().any(|other| {
            other.db_id == db.id && other.id != p.id && other.source_path == p.source_path
        })
    {
        return Err("manual_point_origin_invalid".into());
    }
    aiis_tia_import_core::validate_manual_name(&p.name).map_err(|_| "point_name_invalid")?;
    if c.points
        .iter()
        .any(|other| other.id != p.id && other.plc_id == p.plc_id && other.name == p.name)
    {
        return Err("point_name_conflict".into());
    }
    let address = p
        .address
        .as_ref()
        .filter(|a| {
            a.confirmed
                && a.origin == "manual"
                && !a.reason.trim().is_empty()
                && if p.data_type == "BOOL" {
                    a.bit.is_some_and(|bit| bit <= 7)
                } else {
                    a.bit.is_none()
                }
        })
        .ok_or("address_invalid")?;
    if !address
        .offset
        .checked_add(manual_point_width(&p.data_type).ok_or("manual_point_type")?)
        .is_some_and(|end| end <= db.length && end <= 65536)
    {
        return Err("manual_point_range".into());
    }
    Ok(())
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Group {
    #[serde(
        default,
        skip_serializing_if = "Option::is_none",
        deserialize_with = "contract_field"
    )]
    pub upload_contract: Option<String>,
    pub id: String,
    pub plc_id: String,
    pub name: String,
    pub enabled: bool,
    pub interval_ms: u64,
}
fn contract_field<'de, D: serde::Deserializer<'de>>(d: D) -> Result<Option<String>, D::Error> {
    String::deserialize(d).map(Some)
}
impl Group {
    pub fn contract(&self) -> LocalResult<&'static str> {
        use super::sample_upload::{CONTRACT, CONTRACT_V3};
        match self.upload_contract.as_deref() {
            None => Ok(CONTRACT),
            Some(CONTRACT_V3) => Ok(CONTRACT_V3),
            _ => Err("upload_contract".into()),
        }
    }
}
#[derive(Clone, Debug, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Issue {
    pub code: String,
    pub path: String,
    pub line: usize,
    pub file: String,
}
pub(crate) fn issue(code: &str, path: &str) -> Issue {
    Issue {
        code: code.into(),
        path: path.into(),
        line: 0,
        file: String::new(),
    }
}
pub(crate) fn acquisition_width(t: &str) -> Option<u32> {
    if t == "LREAL" {
        Some(8)
    } else {
        width(t)
    }
}

/// 原 PLC JSON 目录和旧 YAML 导入的类型宽度。
pub(crate) fn width(t: &str) -> Option<u32> {
    match t {
        "BOOL" | "BYTE" | "USINT" | "CHAR" => Some(1),
        "INT" | "UINT" | "WORD" => Some(2),
        "DINT" | "UDINT" | "DWORD" | "REAL" => Some(4),
        _ => t
            .strip_prefix("STRING[")
            .and_then(|v| v.strip_suffix(']'))
            .and_then(|v| v.parse::<u32>().ok())
            .filter(|n| *n >= 1 && *n <= 254)
            .map(|n| n + 2),
    }
}
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Segment {
    pub db_number: u16,
    pub start: u32,
    pub size: u32,
}
pub(crate) fn segments(c: &Configuration, g: &Group) -> LocalResult<Vec<Segment>> {
    let mut intervals: BTreeMap<u16, Vec<(u32, u32)>> = BTreeMap::new();
    for p in c
        .points
        .iter()
        .filter(|p| p.enabled && p.group_id.as_deref() == Some(&g.id))
    {
        let a = p.address.as_ref().ok_or("address_required")?;
        let d = c.dbs.iter().find(|d| d.id == p.db_id).ok_or("db_missing")?;
        let end = a
            .offset
            .checked_add(acquisition_width(&p.data_type).ok_or("unsupported_type")?)
            .ok_or("address_invalid")?;
        if end > 65536 {
            return Err("address_invalid".into());
        }
        if d.number == 0 {
            return Err("db_number_required".into());
        }
        intervals.entry(d.number).or_default().push((a.offset, end));
    }
    let mut out = vec![];
    for (db, mut ranges) in intervals {
        ranges.sort();
        let mut merged: Vec<(u32, u32)> = vec![];
        for (s, e) in ranges {
            if let Some(last) = merged.last_mut() {
                if s <= last.1 {
                    last.1 = last.1.max(e);
                    continue;
                }
            }
            merged.push((s, e));
        }
        for (mut s, e) in merged {
            while s < e {
                let size = (e - s).min(200);
                out.push(Segment {
                    db_number: db,
                    start: s,
                    size,
                });
                s += size;
            }
        }
    }
    Ok(out)
}
pub(crate) fn leaf_matches(nodes: &[FieldNode], path: &str, typ: &str) -> bool {
    nodes.iter().any(|n| {
        if n.children.is_empty() {
            n.path == path && n.data_type == typ
        } else {
            leaf_matches(&n.children, path, typ)
        }
    })
}
pub(crate) fn validate(c: &Configuration) -> Vec<Issue> {
    validate_for_runtime(c, 3)
}
/// 旧 profile 保留原组限额；runtime4 按 DB 限额及完整轮资源预算检查。
pub(crate) fn validate_for_runtime(c: &Configuration, runtime_version: u32) -> Vec<Issue> {
    validate_configuration(c, runtime_version, true)
}

/// 旧激活版本按其原始 v2 规则恢复，新的请求估算仅在草稿和激活入口生效。
pub(crate) fn validate_stored(c: &Configuration, runtime_version: u32) -> Vec<Issue> {
    validate_configuration(c, runtime_version, false)
}

fn validate_configuration(
    c: &Configuration,
    runtime_version: u32,
    new_activation: bool,
) -> Vec<Issue> {
    let mut out = vec![];
    let mut err = |code: &str, path: &str| out.push(issue(code, path));
    let catalog_dbs = match super::plc_catalog::verify_bindings(c) {
        Ok(dbs) => dbs,
        Err(_) => {
            err("catalog_binding_invalid", "");
            BTreeSet::new()
        }
    };
    let mut manual_points = BTreeSet::new();
    for id in &c.manual_point_ids {
        let p = c.points.iter().find(|p| &p.id == id);
        let db = p.and_then(|p| c.dbs.iter().find(|d| d.id == p.db_id));
        let result = match (p, db) {
            (Some(p), Some(db)) if runtime_version == 4 => validate_manual_point(c, db, p),
            _ if runtime_version != 4 => Err("manual_point_runtime".into()),
            _ => Err("manual_point_origin_invalid".into()),
        };
        match result {
            Ok(()) => {
                manual_points.insert(id);
            }
            Err(code) => err(&code, id),
        }
    }
    if c.schema_version != 1
        || c.plcs.len() > 4
        || c.storage.quota_bytes < 128 * 1024 * 1024
        || c.storage.quota_bytes > 64 * 1024 * 1024 * 1024
        || !(1..=30).contains(&c.storage.retention_days)
    {
        err("configuration_limits", "");
    }
    let mut ids = BTreeSet::new();
    let mut endpoints = BTreeSet::new();
    for p in &c.plcs {
        if !valid_id(&p.id) || !ids.insert(p.id.clone()) {
            err("duplicate_or_invalid_id", &p.id)
        }
        if p.name.is_empty()
            || p.name.len() > 100
            || p.host.parse::<std::net::Ipv4Addr>().is_err()
            || p.port == 0
            || p.rack > 7
            || p.slot > 31
            || p.connect_timeout_ms != 1000
            || p.io_timeout_ms != 500
            || p.deadline_ms != 5000
        {
            err("plc_invalid", &p.id)
        }
        if !endpoints.insert(p.endpoint()) {
            err("duplicate_endpoint", &p.id)
        }
        if c.dbs.iter().filter(|d| d.plc_id == p.id).count() > 32
            || c.points.iter().filter(|d| d.plc_id == p.id).count() > 4096
            || c.groups.iter().filter(|d| d.plc_id == p.id).count() > 8
        {
            err("plc_limits", &p.id)
        }
    }
    for g in &c.groups {
        if !valid_id(&g.id)
            || !ids.insert(g.id.clone())
            || !c.plcs.iter().any(|p| p.id == g.plc_id)
            || !(100..=3_600_000).contains(&g.interval_ms)
            || g.name.len() > 100
        {
            err("group_invalid", &g.id)
        }
        let ps: Vec<_> = c
            .points
            .iter()
            .filter(|p| p.enabled && p.group_id.as_deref() == Some(&g.id))
            .collect();
        let v3 = runtime_version == 4 && g.contract() == Ok(super::sample_upload::CONTRACT_V3);
        if g.contract().is_err() || (runtime_version != 4 && g.upload_contract.is_some()) {
            err("upload_contract", &g.id);
        }
        if runtime_version != 4 && ps.len() > 256 {
            err("group_limits", &g.id)
        }
        if let Ok(s) = segments(c, g) {
            if s.len() > (if v3 { 40 } else { 32 }) || s.iter().map(|s| s.size).sum::<u32>() > 6400
            {
                err("read_budget", &g.id)
            }
        }
        // Conservative encoded upper bound includes duplicated point definitions, maximum ASCII values and manifest keys.
        let estimate = |p: &&Point| {
            serde_json::to_vec(p)
                .map(|b| {
                    b.len() * 2
                        + if p.data_type.starts_with("STRING[") {
                            254 * 6 + 1024
                        } else {
                            1024
                        }
                })
                .unwrap_or(usize::MAX / 16384)
        };
        let encoded = ps
            .iter()
            .map(estimate)
            .fold(8192usize, usize::saturating_add);
        if (runtime_version == 4 && encoded > 4 * 1024 * 1024)
            || (runtime_version != 4 && encoded > 512 * 1024)
        {
            err("encoding_budget", &g.id)
        }
        if runtime_version == 4 {
            let mut per_db: BTreeMap<&str, (usize, usize)> = BTreeMap::new();
            for p in &ps {
                let entry = per_db.entry(&p.db_id).or_insert((0, 8192));
                entry.0 += 1;
                entry.1 = entry.1.saturating_add(estimate(p));
            }
            for (db, (count, bytes)) in per_db {
                if v3 || new_activation {
                    // 六个 128 B 标识、序号及固定外壳。每点固定键、时间和质量留 144 B，
                    // 值与原因互斥，覆盖最长浮点十进制、128 B 原因全转义或 ASCII 字符串。
                    let wire = ps
                        .iter()
                        .filter(|p| p.db_id == db)
                        .try_fold(2048usize, |n, p| {
                            let fields =
                                serde_json::to_vec(&(&p.id, &p.name, &p.data_type)).ok()?;
                            let value = if p.data_type.starts_with("STRING[") {
                                254 * 6 + 2
                            } else {
                                128 * 6 + 2
                            };
                            n.checked_add(fields.len() + 144 + value)
                        });
                    let limit = if v3 {
                        super::sample_upload::BODY_LIMIT_V3
                    } else {
                        super::sample_upload::BODY_LIMIT
                    };
                    if bytes <= 2 * 1024 * 1024 && wire.is_none_or(|n| n > limit) {
                        err("encoding_budget", db);
                    }
                }
                if count > (if v3 { 1024 } else { 512 }) {
                    err("db_point_limits", db);
                }
                if bytes > 2 * 1024 * 1024 {
                    err("encoding_budget", db);
                }
            }
        }
    }

    if runtime_version == 4 {
        for db in &c.dbs {
            let groups: BTreeSet<_> = c
                .points
                .iter()
                .filter(|p| p.enabled && p.plc_id == db.plc_id && p.db_id == db.id)
                .map(|p| p.group_id.as_deref())
                .collect();
            if groups.len() > 1 {
                err("db_group_conflict", &db.id);
            }
        }
    }

    for src in &c.sources {
        if !valid_id(&src.id)
            || !ids.insert(src.id.clone())
            || !c.plcs.iter().any(|p| p.id == src.plc_id)
            || src.content.len() > 1024 * 1024
            || src
                .lineage_id
                .as_deref()
                .map(|l| !valid_id(l))
                .unwrap_or(false)
            || src.sha256 != super::local_sample::digest(&src.content)
        {
            err("source_invalid", &src.id)
        }
    }
    let mut dbnums = BTreeSet::new();
    for d in &c.dbs {
        if !valid_id(&d.id)
            || !ids.insert(d.id.clone())
            || !c.plcs.iter().any(|p| p.id == d.plc_id)
            || (d.number == 0 && !d.v2())
            || d.length == 0
            || d.length > 65536
            || !c.sources.iter().any(|s| {
                s.id == d.source_id
                    && s.plc_id == d.plc_id
                    && (catalog_dbs.contains(&d.id)
                        || d.import_binding
                            .as_ref()
                            .map(|b| {
                                b.lineage_id == s.lineage_id.as_deref().unwrap_or(&s.id)
                                    && b.block_key.kind == "DATA_BLOCK"
                                    && b.block_key.name == d.name
                                    && b.udt_source_ids.iter().all(|i| {
                                        c.sources.iter().any(|u| u.id == *i && u.plc_id == d.plc_id)
                                    })
                            })
                            .unwrap_or(false)
                        || s.db_number == Some(d.number)
                        || s.name.ends_with(".yaml")
                        || s.name.ends_with(".yml"))
            })
            || (d.number != 0 && !dbnums.insert((d.plc_id.clone(), d.number)))
        {
            err("db_invalid", &d.id)
        } else if d.number == 0 {
            err("db_number_required", &d.id)
        }
    }
    let mut occupied: BTreeMap<(String, u32, u8), String> = BTreeMap::new();
    for p in &c.points {
        if !valid_id(&p.id)
            || !ids.insert(p.id.clone())
            || p.name.len() > 100
            || p.comment.len() > 500
            || p.source_path.len() > 512
        {
            err("point_invalid", &p.id)
        }
        let db = c
            .dbs
            .iter()
            .find(|d| d.id == p.db_id && d.plc_id == p.plc_id);
        if db.is_none() {
            err("db_missing", &p.id)
        }
        if let Some(g) = &p.group_id {
            if !c.groups.iter().any(|x| x.id == *g && x.plc_id == p.plc_id) {
                err("cross_plc_group", &p.id)
            }
        }
        if p.enabled && p.group_id.is_none() {
            err("group_required", &p.id)
        }
        if let Some(mode) = &p.name_mode {
            use super::point_naming::NameMode;
            if *mode == NameMode::Pending {
                if !p.name.is_empty() {
                    err("point_name_invalid", &p.id)
                }
                if p.enabled {
                    err("point_name_pending", &p.id)
                }
            } else if aiis_tia_import_core::validate_manual_name(&p.name).is_err() {
                err("point_name_invalid", &p.id)
            }
            if !p.name.is_empty()
                && c.points.iter().any(|other| {
                    other.id != p.id && other.plc_id == p.plc_id && other.name == p.name
                })
            {
                err("point_name_conflict", &p.id)
            }
        }
        if !p.enabled
            && !(db.is_some_and(Db::v2) && p.address.as_ref().is_some_and(|a| a.confirmed))
        {
            continue;
        }
        let Some(w) = acquisition_width(&p.data_type) else {
            err("unsupported_type", &p.id);
            continue;
        };
        if runtime_version != 4 && p.data_type == "LREAL" {
            err("unsupported_type", &p.id);
        }
        if db.map(|d| !d.complete).unwrap_or(true) {
            err("incomplete_source", &p.id)
        }
        if !db
            .map(|d| {
                manual_points.contains(&p.id)
                    || catalog_dbs.contains(&d.id)
                    || (!c.manual_point_ids.contains(&p.id)
                        && leaf_matches(&d.tree, &p.source_path, &p.data_type))
            })
            .unwrap_or(false)
        {
            err("point_source_mismatch", &p.id)
        }
        let Some(a) = &p.address else {
            err("address_required", &p.id);
            continue;
        };
        if !a.confirmed
            || a.reason.trim().is_empty()
            || !(matches!(a.origin.as_str(), "manual" | "inferred")
                || (a.origin == "catalog" && catalog_dbs.contains(&p.db_id)))
            || a.offset
                .checked_add(w)
                .map(|e| e > 65536 || db.map(|d| e > d.length).unwrap_or(true))
                .unwrap_or(true)
            || (p.data_type == "BOOL" && a.bit.map(|b| b > 7).unwrap_or(true))
            || (p.data_type != "BOOL" && a.bit.is_some())
        {
            err("address_invalid", &p.id);
            continue;
        }
        for byte in a.offset..a.offset + w {
            for bit in 0..8 {
                if p.data_type == "BOOL" && a.bit != Some(bit) {
                    continue;
                }
                if occupied
                    .insert((p.db_id.clone(), byte, bit), p.id.clone())
                    .is_some()
                {
                    err("address_overlap", &p.id)
                }
            }
        }
    }
    out
}

//! FFS 本机 TIA 草稿。预览绑定输入摘要、草稿版本与工作区代次，确认目录不产生连接。
use super::*;
use crate::domain::ca_catalog::{Export, Origin, Plc};
use aiis_tia_import_core as core;
use std::path::Path;

#[derive(Deserialize)]
#[serde(tag = "action", rename_all = "snake_case", deny_unknown_fields)]
pub(crate) enum Request {
    List,
    Open { alias: String, pick: bool },
    Preview { token: String, edit: Edit },
    Commit { token: String, edit: Edit },
    Cancel { token: String },
}
#[derive(Clone, Default, Debug, Deserialize, Serialize, PartialEq)]
#[serde(default, deny_unknown_fields)]
pub(crate) struct Edit {
    selected: Vec<String>,
    choices: BTreeMap<String, Vec<String>>,
    targets: BTreeMap<String, String>,
    numbers: BTreeMap<String, Option<u16>>,
    reserves: BTreeMap<String, Option<u32>>,
    shrink: Vec<String>,
    changes: BTreeMap<String, Change>,
    confirm: bool,
}
#[derive(Clone, Debug, Deserialize, Serialize, PartialEq)]
#[serde(deny_unknown_fields)]
struct Change {
    byte: u32,
    bit: Option<u8>,
    description: String,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Draft {
    version: String,
    layout: String,
    plc_id: String,
    revision: String,
    blocks: Vec<Block>,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Block {
    source: String,
    digest: String,
    dependencies: Vec<String>,
    review: bool,
    theoretical: u32,
    minimum: u32,
    reserve: Option<u32>,
    number: Option<u16>,
    manual: BTreeSet<String>,
    db: DraftDb,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct DraftDb {
    id: String,
    name: String,
    size_bytes: u32,
    points: Vec<Point>,
}
pub(crate) struct Session {
    alias: String,
    files: Vec<PathBuf>,
    hashes: Vec<String>,
    revision: String,
    generation: u64,
    pending: Option<(Edit, Draft, Option<CatalogRecord>)>,
}
fn uuid() -> String {
    Uuid::new_v4().to_string()
}
fn key(r: &core::DeclarationRef) -> String {
    format!("{}:{}", r.input_id, r.declaration_index)
}
fn read_files(paths: &[PathBuf]) -> Result<(Vec<core::SourceInput>, Vec<String>), String> {
    if paths.len() > 128 {
        return Err("source_limits".into());
    }
    let mut inputs = vec![];
    let mut hashes = vec![];
    let mut total = 0;
    for (i, path) in paths.iter().enumerate() {
        if !path
            .extension()
            .and_then(|s| s.to_str())
            .is_some_and(|s| matches!(s.to_ascii_lowercase().as_str(), "udt" | "db"))
        {
            return Err("source_extension".into());
        }
        let bytes = ca_store::read_bytes(path, 1024 * 1024)?;
        total += bytes.len();
        if total > 4 * 1024 * 1024 {
            return Err("source_limits".into());
        }
        hashes.push(sha(&bytes));
        inputs.push(core::SourceInput {
            input_id: i.to_string(),
            name: path
                .file_name()
                .ok_or("file_path")?
                .to_string_lossy()
                .into_owned(),
            bytes,
        });
    }
    Ok((inputs, hashes))
}
fn draft(path: &Path) -> Result<Draft, String> {
    if !path.try_exists().map_err(|_| "store_read")? {
        return Ok(Draft {
            version: core::IMPORT_PROFILE_V2.into(),
            layout: core::LAYOUT_PROFILE_V2.into(),
            plc_id: uuid(),
            revision: String::new(),
            blocks: vec![],
        });
    }
    let d: Draft = serde_json::from_slice(&ca_store::read_bytes(
        path,
        32 * crate::domain::ca_flow::MAX_JSON,
    )?)
    .map_err(|_| "store_invalid")?;
    if d.version != core::IMPORT_PROFILE_V2 || d.layout != core::LAYOUT_PROFILE_V2 {
        return Err("tia_version".into());
    }
    Ok(d)
}
fn diagnostic(ds: Vec<core::Diagnostic>) -> String {
    ds.iter()
        .map(|d| format!("{}:{} {} · {}", d.file, d.line, d.path, d.code))
        .collect::<Vec<_>>()
        .join("\n")
}
fn expand(
    c: &core::SourceCatalog,
    r: &core::DeclarationRef,
    refs: &[core::DeclarationRef],
    hashes: &[String],
    old: Option<&Block>,
) -> Result<Block, String> {
    let expanded = core::expand_db(c, r, refs).map_err(diagnostic)?;
    let plan = core::layout_standard(
        &expanded,
        core::LayoutProfile::SiemensStep7V20StandardWordV2,
    )
    .map_err(diagnostic)?;
    let identity = |k: &core::DeclarationRef| {
        let (_, d) = c.declarations.iter().find(|(i, _)| i == k).unwrap();
        format!("{}:{}:{}", d.source.name, k.declaration_index, d.name)
    };
    let proof = |k: &core::DeclarationRef| {
        format!(
            "{}@{}",
            identity(k),
            hashes[k.input_id.parse::<usize>().unwrap()]
        )
    };
    let dependencies: Vec<_> = refs.iter().map(proof).collect();
    let digest = sha(&serde_json::to_vec(&(proof(r), &dependencies)).unwrap());
    let mut manual = BTreeSet::new();
    let mut points = vec![];
    for (leaf, addr) in expanded.leaves.iter().zip(plan.leaves) {
        let previous = old.and_then(|b| {
            b.db.points.iter().find(|p| {
                p.source_path.as_ref() == Some(&leaf.path) && p.data_type == leaf.data_type
            })
        });
        let mut point = previous.cloned().unwrap_or_else(|| Point {
            id: uuid(),
            name: String::new(),
            data_type: leaf.data_type.clone(),
            byte_offset: addr.byte,
            bit: addr.bit,
            source_enabled: true,
            display_name: None,
            display_names: None,
            description: Some(leaf.comment.clone()),
            source_path: Some(leaf.path.clone()),
        });
        if old.is_some_and(|b| b.manual.contains(&point.id)) {
            manual.insert(point.id.clone());
        } else {
            point.byte_offset = addr.byte;
            point.bit = addr.bit;
        }
        points.push(point);
    }
    let number = old.and_then(|b| b.number);
    Ok(Block {
        source: identity(r),
        digest,
        dependencies,
        review: core::requires_layout_review(&expanded.tree),
        theoretical: plan.length,
        minimum: 0,
        reserve: old.and_then(|b| b.reserve),
        number,
        manual,
        db: DraftDb {
            id: old.map(|b| b.db.id.clone()).unwrap_or_else(uuid),
            name: expanded.name,
            size_bytes: old.map_or(plan.length, |b| b.db.size_bytes.max(plan.length)),
            points,
        },
    })
}

fn resolve(d: &mut Draft, edit: &Edit) -> Result<(), String> {
    let mut numbers = BTreeSet::new();
    let mut entries = vec![];
    let mut count = 0;
    for b in &mut d.blocks {
        if let Some(n) = edit.numbers.get(&b.db.id) {
            b.number = *n;
        }
        if b.number.is_some_and(|n| n == 0 || !numbers.insert(n)) {
            return Err("tia_number".into());
        }
        if let Some(size) = edit.reserves.get(&b.db.id) {
            b.reserve = *size;
        }
        b.minimum = 0;
        let mut used = vec![0u8; 65536];
        for p in &mut b.db.points {
            count += 1;
            if let Some(change) = edit.changes.get(&p.id) {
                if change.description.len() > 500 {
                    return Err("catalog_point_invalid".into());
                }
                if p.byte_offset != change.byte || p.bit != change.bit {
                    b.manual.insert(p.id.clone());
                }
                p.byte_offset = change.byte;
                p.bit = change.bit;
                p.description = Some(change.description.clone());
            }
            let end = p
                .byte_offset
                .checked_add(core::width(&p.data_type).ok_or("unsupported_type")?)
                .filter(|v| *v <= 65536)
                .ok_or("catalog_offset_invalid")?;
            let mask = match (&*p.data_type, p.bit) {
                ("BOOL", Some(n)) if n < 8 => 1u8 << n,
                ("BOOL", _) | (_, Some(_)) => return Err("catalog_bit_invalid".into()),
                _ => 255,
            };
            for occupied in &mut used[p.byte_offset as usize..end as usize] {
                if *occupied & mask != 0 {
                    return Err(format!(
                        "catalog_overlap: {}",
                        p.source_path.as_deref().unwrap_or_default()
                    ));
                }
                *occupied |= mask;
            }
            b.minimum = b.minimum.max(end);
            p.name.clear();
            if let Some(number) = b.number {
                entries.push(core::NameEntry {
                    key: p.id.clone(),
                    db_number: number,
                    path: None,
                    data_type: p.data_type.clone(),
                    current_name: String::new(),
                    mutable: true,
                    address: Some(core::ConfirmedAddress {
                        byte: p.byte_offset,
                        bit: p.bit,
                    }),
                    manual_name: None,
                    address_only: true,
                });
            } else if edit.confirm {
                return Err("tia_number".into());
            }
        }
        let automatic = b.theoretical.max((b.minimum + 1) & !1);
        let size = b.reserve.unwrap_or(automatic);
        if size < automatic || size > 65536 {
            return Err("tia_capacity".into());
        }
        b.db.size_bytes = if edit.shrink.contains(&b.db.id) {
            size
        } else {
            if b.reserve.is_some() && size < b.db.size_bytes {
                return Err("tia_shrink".into());
            }
            size.max(b.db.size_bytes)
        };
    }
    if count > 4096 || d.blocks.len() > 32 {
        return Err("catalog_capacity".into());
    }
    let mut names = BTreeMap::new();
    for row in core::plan_names(&core::NameBatch {
        profile: core::NAME_PROFILE.into(),
        entries,
    })
    .map_err(diagnostic)?
    .rows
    {
        if let core::NameResolution::Resolved { name, .. } = row.resolution {
            names.insert(row.key, name);
        }
    }
    for p in d.blocks.iter_mut().flat_map(|b| &mut b.db.points) {
        if let Some(name) = names.remove(&p.id) {
            p.name = name
        }
    }
    Ok(())
}

fn publish(alias: &str, d: &Draft) -> Result<CatalogRecord, String> {
    let dbs = d
        .blocks
        .iter()
        .map(|b| {
            Ok(Db {
                id: b.db.id.clone(),
                name: b.db.name.clone(),
                number: b.number.ok_or("tia_number")?,
                size_bytes: b.db.size_bytes,
                source_enabled: None,
                points: b.db.points.clone(),
            })
        })
        .collect::<Result<Vec<_>, String>>()?;
    let hash = sha(&serde_json::to_vec(d).unwrap());
    let catalog = Catalog {
        format: "ffs.local_tia".into(),
        schema_version: 1,
        origin: Origin {
            kind: "field_flow_studio".into(),
            profile_id: d.plc_id.clone(),
            plc_id: d.plc_id.clone(),
        },
        export: Export {
            producer: "field_flow_studio".into(),
            profile_id: d.plc_id.clone(),
            config_state: "confirmed".into(),
            revision_id: d.revision.clone(),
            payload_sha256: hash.clone(),
            exported_at: crate::services::ca_node_test::stamp(),
        },
        plc: Plc {
            name: alias.into(),
            protocol: "s7".into(),
            connection: Connection {
                host: String::new(),
                port: 102,
                rack: 0,
                slot: 0,
                local_tsap: None,
                remote_tsap: None,
            },
        },
        dbs,
    };
    catalog.validate_blocks()?;
    Ok(CatalogRecord {
        id: alias.into(),
        catalog,
        file_sha256: hash,
        raw: String::new(),
        binding: None,
        point_aliases: BTreeMap::new(),
    })
}

impl Workspace {
    pub(super) fn tia_path(&self, alias: &str) -> PathBuf {
        self.path.with_file_name(format!(
            "tia-{}.json",
            alias
                .as_bytes()
                .iter()
                .map(|b| format!("{b:02x}"))
                .collect::<String>()
        ))
    }
    pub(crate) fn tia_list(&self) -> Result<Value, String> {
        let Some(dir) = self.path.parent() else {
            return Err("store_path_invalid".into());
        };
        if !dir.exists() {
            return Ok(json!([]));
        }
        let mut names = BTreeSet::new();
        for entry in std::fs::read_dir(dir).map_err(|_| "store_read")? {
            let name = entry.map_err(|_| "store_read")?.file_name();
            let Some(hex) = name
                .to_str()
                .and_then(|s| s.strip_prefix("tia-"))
                .and_then(|s| s.strip_suffix(".json"))
            else {
                continue;
            };
            if !hex.is_ascii() || hex.len() % 2 != 0 {
                continue;
            }
            if let Ok(bytes) = (0..hex.len())
                .step_by(2)
                .map(|i| u8::from_str_radix(&hex[i..i + 2], 16))
                .collect::<Result<Vec<_>, _>>()
            {
                if let Ok(alias) = String::from_utf8(bytes) {
                    if id(&alias) {
                        names.insert(alias);
                    }
                }
            }
        }
        Ok(json!(names))
    }
    pub(crate) fn tia_open(&self, alias: String, files: Vec<PathBuf>) -> Result<Value, String> {
        if !id(&alias) {
            return Err("catalog_identity_conflict".into());
        }
        let data = self.snapshot()?;
        let d = draft(&self.tia_path(&alias))?;
        if data.catalogs.iter().any(|r| {
            r.id == alias
                && (r.catalog.format != "ffs.local_tia" || r.catalog.origin.plc_id != d.plc_id)
        }) {
            return Err("catalog_identity_conflict".into());
        }
        let (inputs, hashes) = read_files(&files)?;
        let generation = data.generation;
        drop(data);
        let mut edit = Edit::default();
        if !inputs.is_empty() {
            let c = core::scan_sources(&inputs, core::ImportProfile::TiaSubsetV2)
                .map_err(diagnostic)?;
            edit.selected = c
                .declarations
                .iter()
                .filter(|(_, d)| d.db)
                .map(|(r, _)| key(r))
                .collect();
            if edit.selected.is_empty() {
                return Err("tia_no_db".into());
            }
        }
        let token = self.issue(Pending::Tia(Box::new(Session {
            alias,
            files,
            hashes,
            revision: d.revision,
            generation,
            pending: None,
        })))?;
        let result = self.tia_preview(&token, edit);
        if result.is_err() {
            let _ = self.tia_cancel(&token);
        }
        result
    }
    pub(crate) fn tia_cancel(&self, token: &str) -> Result<Value, String> {
        let mut tokens = self.tokens.lock().map_err(|_| "workspace_poisoned")?;
        if matches!(tokens.get(token), Some((_, Pending::Tia(_)))) {
            tokens.remove(token);
        }
        Ok(Value::Null)
    }
    pub(crate) fn tia_preview(&self, token: &str, edit: Edit) -> Result<Value, String> {
        let data = self.snapshot()?;
        let mut tokens = self.tokens.lock().map_err(|_| "workspace_poisoned")?;
        let Some((time, Pending::Tia(s))) = tokens.get_mut(token) else {
            return Err("preview_expired".into());
        };
        s.pending = None;
        if time.elapsed().as_secs() >= 300 || s.generation != data.generation {
            return Err("preview_stale".into());
        }
        let mut d = draft(&self.tia_path(&s.alias))?;
        let (inputs, hashes) = read_files(&s.files)?;
        if s.revision != d.revision || hashes != s.hashes {
            return Err("source_changed".into());
        }
        let previous = data.catalogs.iter().find(|r| r.id == s.alias);
        if previous.is_some_and(|p| {
            p.catalog.format != "ffs.local_tia" || p.catalog.origin.plc_id != d.plc_id
        }) {
            return Err("catalog_identity_conflict".into());
        }
        let before = json!(d.blocks);
        let mut rows = vec![];
        let mut blocked = false;
        if !inputs.is_empty() {
            let c = core::scan_sources(&inputs, core::ImportProfile::TiaSubsetV2)
                .map_err(diagnostic)?;
            let existing = d.blocks.clone();
            let mut selected_points = 0;
            let mut selected_count = 0;
            let mut used = BTreeSet::new();
            for (r, decl) in c.declarations.iter().filter(|(_, d)| d.db) {
                let k = key(r);
                let selected = edit.selected.contains(&k);
                let mut row = json!({"id":k,"name":decl.name,"file":decl.source.name,"line":decl.line,"status":"new","options":[]});
                let target = edit.targets.get(&k).filter(|t| !t.is_empty());
                let old = target.and_then(|id| existing.iter().find(|b| b.db.id == *id));
                let result = (|| -> Result<Block, String> {
                    if target.is_some() && old.is_none() {
                        return Err("preview_stale".into());
                    }
                    let choices = c
                        .declarations
                        .iter()
                        .filter(|(i, _)| {
                            edit.choices
                                .get(&k)
                                .is_some_and(|list| list.contains(&key(i)))
                        })
                        .map(|(i, _)| i.clone())
                        .collect::<Vec<_>>();
                    let deps =
                        core::resolve_udt_dependencies(&c, r, &choices).map_err(diagnostic)?;
                    if !deps.issues.is_empty() {
                        let mut options = BTreeMap::new();
                        for e in &deps.issues {
                            for i in &e.candidates {
                                let decl = &c.declarations.iter().find(|(j, _)| j == i).unwrap().1;
                                options.insert(
                                    key(i),
                                    format!("{} · {}:{}", decl.name, decl.source.name, decl.line),
                                );
                            }
                        }
                        row["options"] = json!(options);
                        return Err(diagnostic(
                            deps.issues.into_iter().map(|e| e.diagnostic).collect(),
                        ));
                    }
                    expand(&c, r, &deps.closure, &hashes, old)
                })();
                match result {
                    Err(e) => {
                        row["status"] = json!("blocked");
                        row["error"] = json!(e);
                        blocked |= selected;
                    }
                    Ok(b) => {
                        row["dependencies"] = json!(b.dependencies);
                        row["length"] = json!(b.theoretical);
                        row["count"] = json!(b.db.points.len());
                        row["review"] = json!(b.review);
                        row["number"] = json!(b.number);
                        let matches: Vec<_> = existing
                            .iter()
                            .filter(|a| a.source == b.source || a.db.name == b.db.name)
                            .collect();
                        let identical = matches.iter().any(|a| {
                            a.digest == b.digest && old.is_none_or(|o| o.db.id == a.db.id)
                        });
                        if selected && !identical {
                            selected_points += b.db.points.len();
                            selected_count += 1;
                            if selected_points > 4096 || selected_count > 32 {
                                row["status"] = json!("blocked");
                                row["error"] = json!("catalog_capacity");
                                blocked = true;
                                rows.push(row);
                                continue;
                            }
                        }
                        if identical {
                            row["status"] = json!("identical");
                        } else if old.is_none() && !matches.is_empty() {
                            row["status"] = json!("target");
                            blocked |= selected;
                        } else if selected {
                            if let Some(old) = old {
                                row["status"] = json!("update");
                                if !used.insert(&old.db.id) {
                                    blocked = true;
                                    row["status"] = json!("blocked");
                                }
                                *d.blocks.iter_mut().find(|x| x.db.id == old.db.id).unwrap() = b;
                            } else {
                                d.blocks.push(b)
                            }
                        }
                    }
                }
                if !selected {
                    row["status"] = json!("skip")
                }
                rows.push(row);
            }
        }
        if d.blocks.len() > 32 || d.blocks.iter().map(|b| b.db.points.len()).sum::<usize>() > 4096 {
            blocked = true;
        }
        let issue = resolve(&mut d, &edit).err();
        blocked |= issue.is_some() || d.blocks.is_empty();
        let changed = before != json!(d.blocks);
        if edit.confirm
            && (changed || previous.is_some_and(|p| p.catalog.export.revision_id == d.revision))
        {
            blocked = true;
        }
        if changed {
            d.revision = uuid();
        }
        let record = if edit.confirm && !blocked {
            Some(publish(&s.alias, &d)?)
        } else {
            None
        };
        let impact = data
            .flows
            .iter()
            .flat_map(|f| {
                f.document.flow.nodes.iter().filter_map(|n| {
                    let p = match &n.body {
                        NodeBody::Read(p) => (&p.plc_ref, &p.point_ref),
                        NodeBody::Write(p) => (&p.plc_ref, &p.point_ref),
                        _ => return None,
                    };
                    (p.0 == &s.alias).then(|| {
                        json!([f.document.flow.flow_id, f.document.flow.revision, n.id, p.1])
                    })
                })
            })
            .collect::<Vec<_>>();
        let response = json!({
            "published":previous.is_some_and(|p|p.catalog.export.revision_id==d.revision),
            "token":token,"edit":edit,"rows":rows,"before":before,"blocks":d.blocks,
            "blocked":blocked,"changed":changed,"error":issue,"impact":impact,
            "aliases":previous.map(|r|&r.point_aliases),
            "bound":previous.is_some_and(|r|r.binding.is_some()),
            "diff":previous.zip(record.as_ref()).map(|(a,b)|catalog_diff(&a.catalog,&b.catalog))
        });
        if !blocked && (changed || edit.confirm) {
            s.pending = Some((edit, d, record));
        }
        Ok(response)
    }
    pub(crate) fn tia_commit(&self, token: &str, edit: Edit) -> Result<Value, String> {
        let Pending::Tia(mut s) = self.consume(token)? else {
            return Err("preview_mismatch".into());
        };
        let (expected, d, record) = s.pending.take().ok_or("preview_stale")?;
        if expected != edit {
            return Err("preview_stale".into());
        }
        self.update(|data| {
            let path = self.tia_path(&s.alias);
            if s.generation != data.generation
                || draft(&path)?.revision != s.revision
                || read_files(&s.files)?.1 != s.hashes
            {
                return Err("preview_stale".into());
            }
            if let Some(record) = record {
                if let Some(old) = data.catalogs.iter_mut().find(|r| r.id == s.alias) {
                    if old.catalog.format != "ffs.local_tia"
                        || old.catalog.origin.plc_id != d.plc_id
                    {
                        return Err("catalog_identity_conflict".into());
                    }
                    *old = record;
                } else {
                    if data.catalogs.len() >= 32 {
                        return Err("catalog_capacity".into());
                    }
                    data.catalogs.push(record);
                }
                data.generation += 1;
            } else {
                ca_store::save(&path, &d)?;
            }
            Ok(json!({"id":s.alias}))
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    const SYNTHETIC: &[u8] =
        include_bytes!("../../../../../shared/tia-import-core/fixtures/synthetic778.db");
    struct Fixture(PathBuf);
    impl Fixture {
        fn new() -> Self {
            let root = std::env::temp_dir().join(uuid());
            fs::create_dir(&root).unwrap();
            Self(root)
        }
        fn open(&self) -> Workspace {
            Workspace::open(self.0.clone(), true).unwrap()
        }
        fn file(&self, name: &str, bytes: &[u8]) -> PathBuf {
            let path = self.0.join(name);
            fs::write(&path, bytes).unwrap();
            path
        }
    }
    impl Drop for Fixture {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }
    fn token(v: &Value) -> &str {
        v["token"].as_str().unwrap()
    }
    fn save(w: &Workspace, v: &Value) -> Result<Value, String> {
        w.tia_commit(token(v), serde_json::from_value(v["edit"].clone()).unwrap())
    }
    fn load(w: &Workspace) -> Value {
        w.tia_open("line".into(), vec![]).unwrap()
    }
    fn publish_draft(w: &Workspace) {
        let v = load(w);
        let p = w
            .tia_preview(
                token(&v),
                Edit {
                    confirm: true,
                    ..Edit::default()
                },
            )
            .unwrap();
        assert_eq!(p["blocked"], false);
        save(w, &p).unwrap();
    }
    #[test]
    fn transaction_and_renumber() {
        let f = Fixture::new();
        let w = f.open();
        let files=vec![f.file("A.db",b"DATA_BLOCK A { S7_Optimized_Access := 'FALSE' } VAR x:INT; END_VAR BEGIN END_DATA_BLOCK"),f.file("B.db",b"DATA_BLOCK B { S7_Optimized_Access := 'FALSE' } VAR y:BOOL; END_VAR BEGIN END_DATA_BLOCK")];
        let open = || w.tia_open("line".into(), files.clone()).unwrap();
        let v = open();
        w.tia_cancel(token(&v)).unwrap();
        assert!(save(&w, &v).is_err());
        assert_eq!(w.tia_list().unwrap(), json!([]));
        let a = open();
        let stale = open();
        save(&w, &a).unwrap();
        assert!(save(&w, &stale).is_err());
        let w = f.open();
        let v = load(&w);
        assert_eq!(w.tia_list().unwrap(), json!(["line"]));
        let blocks = &v["blocks"];
        assert_eq!(blocks.as_array().unwrap().len(), 2);
        assert!(blocks[0]["number"].is_null() && blocks[1]["number"].is_null());
        let id = |i: usize| blocks[i]["db"]["id"].as_str().unwrap().to_string();
        let mut edit = Edit::default();
        edit.numbers.insert(id(0), Some(2));
        edit.numbers.insert(id(1), Some(2));
        assert_eq!(
            w.tia_preview(token(&v), edit.clone()).unwrap()["blocked"],
            true
        );
        assert!(w.tia_commit(token(&v), edit.clone()).is_err());
        edit.numbers.insert(id(1), Some(3));
        let next = w.tia_preview(token(&load(&w)), edit.clone()).unwrap();
        save(&w, &next).unwrap();
        publish_draft(&w);
        let point = blocks[0]["db"]["points"][0]["id"].as_str().unwrap();
        w.bind(Binding::Point {
            id: "line".into(),
            point_id: point.into(),
            alias: "logical".into(),
        })
        .unwrap();
        edit.numbers.insert(id(0), Some(7));
        let next = w.tia_preview(token(&load(&w)), edit).unwrap();
        assert_eq!(next["blocks"][0]["db"]["points"][0]["id"], point);
        assert_eq!(next["blocks"][0]["db"]["points"][0]["name"], "DB7_B0_Int");
        save(&w, &next).unwrap();
        assert_eq!(w.snapshot().unwrap().catalogs[0].catalog.dbs[0].number, 2);
        publish_draft(&w);
        let w = f.open();
        let data = w.snapshot().unwrap();
        assert_eq!(data.catalogs[0].catalog.dbs[0].number, 7);
        assert!(data.catalogs[0].point("logical").is_none());
        assert!(data.catalogs[0].binding.is_none());
    }
    #[test]
    fn ambiguous_dependency_selection_and_unknown_version() {
        let f = Fixture::new();
        let w = f.open();
        let files=vec![
         f.file("a.db",b"DATA_BLOCK Main { S7_Optimized_Access := 'FALSE' } VAR v:Item; END_VAR BEGIN END_DATA_BLOCK"),
         f.file("types.udt",b"TYPE Item STRUCT n:INT; END_STRUCT; END_TYPE"),
         f.file("other.udt",b"TYPE Item STRUCT n:REAL; END_STRUCT; END_TYPE")];
        let p = w.tia_open("line".into(), files).unwrap();
        assert_eq!(p["blocked"], true);
        let mut edit: Edit = serde_json::from_value(p["edit"].clone()).unwrap();
        edit.choices.insert("0:0".into(), vec!["2:0".into()]);
        let result = w.tia_preview(token(&p), edit).unwrap();
        save(&w, &result).unwrap();
        let reopened = load(&f.open());
        assert_eq!(
            reopened["blocks"][0]["db"]["points"][0]["data_type"],
            "REAL"
        );
        assert!(reopened["blocks"][0]["dependencies"][0]
            .as_str()
            .unwrap()
            .contains("other.udt"));
        let path = w.tia_path("line");
        let mut unknown = draft(&path).unwrap();
        unknown.version = "future".into();
        ca_store::save(&path, &unknown).unwrap();
        assert_eq!(
            w.tia_open("line".into(), vec![]).unwrap_err(),
            "tia_version"
        );
        assert_eq!(
            fs::read(&path).unwrap(),
            serde_json::to_vec(&unknown).unwrap()
        );
    }

    #[test]
    fn complete_db_and_split_udt_reopen_with_identical_theoretical_addresses() {
        let f = Fixture::new();
        let w = f.open();
        let text = std::str::from_utf8(SYNTHETIC).unwrap();
        let (types, db) = text.split_at(text.find("DATA_BLOCK").unwrap());
        for (alias, files) in [
            ("inline", vec![f.file("all.db", SYNTHETIC)]),
            (
                "split",
                vec![
                    f.file("one.db", db.as_bytes()),
                    f.file("types.udt", types.as_bytes()),
                ],
            ),
        ] {
            let preview = w.tia_open(alias.into(), files).unwrap();
            assert_eq!(preview["rows"][0]["count"], 778);
            assert_eq!(preview["rows"][0]["length"], 4564);
            save(&w, &preview).unwrap();
            let reopened = f.open().tia_open(alias.into(), vec![]).unwrap();
            let b = &reopened["blocks"][0];
            assert_eq!(b["review"], true);
            assert!(b["number"].is_null());
            assert_eq!(b["dependencies"].as_array().unwrap().len(), 3);
            let points = b["db"]["points"].as_array().unwrap();
            assert_eq!(points.len(), 778);
            for (point, line) in points.iter().zip(
                include_str!("../../../../../shared/tia-import-core/fixtures/synthetic778.tsv")
                    .lines(),
            ) {
                let columns: Vec<_> = line.split('\t').collect();
                assert_eq!(point["source_path"], columns[0]);
                assert_eq!(point["data_type"], columns[1]);
                assert_eq!(point["byte_offset"], columns[2].parse::<u32>().unwrap());
                assert_eq!(point["bit"], json!(columns[3].parse::<u8>().ok()));
            }
        }
    }
    #[test]
    fn overflow_in_udt_does_not_block_unrelated_selection() {
        let f = Fixture::new();
        let w = f.open();
        let main=b"DATA_BLOCK A {S7_Optimized_Access := 'FALSE'} VAR x:ARRAY[0..256] OF Item; END_VAR BEGIN END_DATA_BLOCK
DATA_BLOCK B {S7_Optimized_Access := 'FALSE'} VAR ok:INT; END_VAR BEGIN END_DATA_BLOCK";
        let files = vec![
            f.file("main.db", main),
            f.file(
                "item.udt",
                b"TYPE Item\nSTRUCT\n y:STRING; END_STRUCT; END_TYPE",
            ),
        ];
        let p = w.tia_open("line".into(), files).unwrap();
        assert!(p["rows"][0]["error"]
            .as_str()
            .unwrap()
            .contains("item.udt:3 x[256].y · layout_overflow"));
        assert_eq!(p["blocked"], true);
        let mut edit: Edit = serde_json::from_value(p["edit"].clone()).unwrap();
        edit.selected.remove(0);
        let selected = w.tia_preview(token(&p), edit).unwrap();
        save(&w, &selected).unwrap();
        let reopened = load(&f.open());
        assert_eq!(reopened["blocks"].as_array().unwrap().len(), 1);
        assert_eq!(reopened["blocks"][0]["db"]["name"], "B");
    }

    #[test]
    fn changed_file_and_reimport() {
        let f = Fixture::new();
        let w = f.open();
        let path = f.file("unit.db", SYNTHETIC);
        let open = || w.tia_open("line".into(), vec![path.clone()]).unwrap();
        let v = open();
        assert_eq!(v["rows"][0]["count"], 778);
        fs::write(&path, b"").unwrap();
        assert!(save(&w, &v).is_err());
        fs::write(&path, SYNTHETIC).unwrap();
        save(&w, &open()).unwrap();
        let repeat = open();
        assert_eq!(repeat["rows"][0]["status"], "identical");
        assert_eq!(repeat["changed"], false);
        let old = load(&w);
        let source = std::str::from_utf8(SYNTHETIC)
            .unwrap()
            .replace("total : REAL;", "extra : INT;");
        fs::write(&path, source).unwrap();
        let preview = open();
        assert_eq!(preview["blocked"], true);
        let mut edit: Edit = serde_json::from_value(preview["edit"].clone()).unwrap();
        edit.targets.insert(
            edit.selected[0].clone(),
            old["blocks"][0]["db"]["id"].as_str().unwrap().into(),
        );
        let next = w.tia_preview(token(&preview), edit).unwrap();
        assert_eq!(next["blocked"], false);
        assert_eq!(
            next["blocks"][0]["db"]["points"][0]["id"],
            old["blocks"][0]["db"]["points"][0]["id"]
        );
        save(&w, &next).unwrap();
    }
    #[test]
    #[ignore = "requires DS synthetic export path in FFS_DS_EXCHANGE"]
    fn ds_exchange() {
        let f = Fixture::new();
        let w = f.open();
        let path = PathBuf::from(std::env::var_os("FFS_DS_EXCHANGE").unwrap());
        let bytes = fs::read(&path).unwrap();
        let p = w.preview_catalog(path, &bytes).unwrap();
        w.import_catalog(token(&p), "ds").unwrap();
        let a = w
            .tia_open("line".into(), vec![f.file("synthetic778.db", SYNTHETIC)])
            .unwrap();
        save(&w, &a).unwrap();
        let v = load(&w);
        let mut edit = Edit::default();
        edit.numbers.insert(
            v["blocks"][0]["db"]["id"].as_str().unwrap().into(),
            Some(71),
        );
        let next = w.tia_preview(token(&v), edit).unwrap();
        save(&w, &next).unwrap();
        publish_draft(&w);
        let w = f.open();
        let data = w.snapshot().unwrap();
        let original: Value = serde_json::from_slice(&bytes).unwrap();
        assert_eq!(original, json!(data.catalogs[0].catalog));
        let db = &data.catalogs[0].catalog.dbs[0];
        let local = &data.catalogs[1].catalog.dbs[0];
        assert_eq!((db.number, db.size_bytes, db.points.len()), (71, 4564, 778));
        assert_eq!(db.points.iter().filter(|p| p.source_enabled).count(), 77);
        assert_eq!(db.points.len(), local.points.len());
        for p in &db.points {
            let q = local
                .points
                .iter()
                .find(|q| q.source_path == p.source_path)
                .unwrap();
            assert_eq!(
                (&p.data_type, p.byte_offset, p.bit),
                (&q.data_type, q.byte_offset, q.bit)
            );
        }
    }
}

#[cfg(test)]
mod bounds_tests {
    use super::*;
    #[test]
    fn capacity_guards_and_manual_changes() {
        let bytes=b"DATA_BLOCK A {S7_Optimized_Access := 'FALSE'} VAR a:BOOL; b:INT; c:REAL; d:STRING[10]; END_VAR BEGIN END_DATA_BLOCK";
        let c = core::scan_sources(
            &[core::SourceInput {
                input_id: "0".into(),
                name: "a.db".into(),
                bytes: bytes.to_vec(),
            }],
            core::ImportProfile::TiaSubsetV2,
        )
        .unwrap();
        let b = expand(&c, &c.declarations[0].0, &[], &[sha(bytes)], None).unwrap();
        let id = b.db.id.clone();
        let point = b.db.points[2].id.clone();
        let mut d = Draft {
            plc_id: uuid(),
            revision: uuid(),
            version: core::IMPORT_PROFILE_V2.into(),
            layout: core::LAYOUT_PROFILE_V2.into(),
            blocks: vec![b],
        };
        let mut edit = Edit::default();
        resolve(&mut d, &edit).unwrap();
        assert_eq!(d.blocks[0].minimum, 20);
        edit.changes.insert(
            point.clone(),
            Change {
                byte: 100,
                bit: None,
                description: "manual".into(),
            },
        );
        let mut reserved = d.clone();
        edit.reserves.insert(id.clone(), Some(40));
        assert!(resolve(&mut reserved, &edit).is_err());
        edit.reserves.clear();
        resolve(&mut d, &edit).unwrap();
        assert_eq!(d.blocks[0].db.size_bytes, 104);
        edit.changes.get_mut(&point).unwrap().byte = 4;
        resolve(&mut d, &edit).unwrap();
        assert_eq!(d.blocks[0].minimum, 20);
        assert_eq!(d.blocks[0].db.size_bytes, 104);
        edit.shrink.push(id);
        resolve(&mut d, &edit).unwrap();
        assert_eq!(d.blocks[0].db.size_bytes, 20);
        edit.changes.get_mut(&point).unwrap().byte = 1;
        assert!(resolve(&mut d, &edit).is_err());
    }
}

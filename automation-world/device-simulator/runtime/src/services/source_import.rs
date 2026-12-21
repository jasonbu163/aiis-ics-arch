//! 原字节多文件扫描/自动UDT闭包与显式歧义选择/结构化身份继承；默认忽略初值，可选仅采用已校验的标量。
use super::configuration::{Configuration, Preview};
use crate::domain::{configuration::*, source::*};
use aiis_tia_import_core as core;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::{BTreeMap, BTreeSet};
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ImportFile {
    pub input_id: String,
    pub name: String,
    pub bytes: Vec<u8>,
    pub lineage_id: Option<String>,
}
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Declaration {
    pub input_id: String,
    pub declaration_index: usize,
}
impl Declaration {
    fn core(&self) -> core::DeclarationRef {
        core::DeclarationRef {
            input_id: self.input_id.clone(),
            declaration_index: self.declaration_index,
        }
    }
}
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct BindingIntent {
    pub db_id: Option<String>,
    pub number: Option<u16>,
    #[serde(default)]
    pub use_initials: bool,
    pub declaration: Declaration,
    #[serde(default)]
    pub udt_closure: Vec<Declaration>,
}
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct ImportIntent {
    pub expected_etag: String,
    pub instance_id: String,
    pub files: Vec<ImportFile>,
    pub bindings: Vec<BindingIntent>,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportPreview {
    pub declarations: Vec<Value>,
    pub preview: Option<Preview>,
    pub initializer_notice: bool,
}
fn issue(d: &core::Diagnostic) -> Value {
    json!({"code":d.code.split(':').next().unwrap_or("source_invalid"),"file":d.file,"line":d.line,"path":d.path,"typeName":"","candidates":[]})
}
fn diagnostic(errors: Vec<core::Diagnostic>) -> String {
    let Some(d) = errors.first() else {
        return "source_invalid".into();
    };
    if d.file.is_empty() || d.code == "optimized_access" {
        return d.code.clone();
    }
    let detail = issue(d);
    format!("{}:source={}", detail["code"].as_str().unwrap(), detail)
}
fn prepare(
    service: &Configuration,
    intent: &ImportIntent,
) -> Result<
    (
        crate::infrastructure::config_store::Snapshot,
        core::SourceCatalog,
    ),
    String,
> {
    let state = service.get()?;
    if state.etag != intent.expected_etag {
        return Err(format!("etag_conflict:{}", state.etag));
    }
    if !state
        .workspace
        .instances
        .iter()
        .any(|i| i.id == intent.instance_id)
    {
        return Err("instance_not_found".into());
    }
    if intent.files.iter().any(|f| {
        f.name.len() > 100
            || f.name.is_empty()
            || f.name.contains('/')
            || f.name.contains('\\')
            || !["db", "udt"]
                .iter()
                .any(|ext| f.name.to_lowercase().ends_with(&format!(".{ext}")))
    }) {
        return Err("source_filename".into());
    }
    let inputs = intent
        .files
        .iter()
        .map(|f| core::SourceInput {
            input_id: f.input_id.clone(),
            name: f.name.clone(),
            bytes: f.bytes.clone(),
        })
        .collect::<Vec<_>>();
    // 每一预览批次只扫描一次，声明索引只在本catalog内使用。
    let catalog =
        core::scan_sources(&inputs, core::ImportProfile::TiaSubsetV2).map_err(diagnostic)?;
    Ok((state, catalog))
}
fn declarations(catalog: &core::SourceCatalog, intent: &ImportIntent) -> Vec<Value> {
    let reference = |r: &core::DeclarationRef| json!({"inputId":r.input_id,"declarationIndex":r.declaration_index});
    catalog.declarations.iter().map(|(r,d)| {
        let choices = intent.bindings.iter().find(|b| b.declaration.core() == *r).map(|b| b.udt_closure.iter().map(Declaration::core).collect::<Vec<_>>()).unwrap_or_default();
        let plan = d.db.then(|| core::resolve_udt_dependencies(catalog, r, &choices));
        let (closure, dependencies) = match plan {
            Some(Ok(plan)) => {
                let mut problems=plan.issues.iter().map(|p|{
                    let mut item=issue(&p.diagnostic);
                    item["typeName"]=json!(p.type_name);
                    item["candidates"]=json!(p.candidates.iter().map(reference).collect::<Vec<_>>());
                    item
                }).collect::<Vec<_>>();
                if problems.is_empty(){
                    let check=core::expand_db(catalog,r,&plan.closure).and_then(|expanded|{
                        if expanded.standard {
                            core::layout_standard(&expanded,core::LayoutProfile::SiemensStep7V20StandardWordV2)?;
                        }
                        Ok(())
                    });
                    if let Err(errors)=check {problems.extend(errors.iter().map(issue));}
                }
                (plan.closure.iter().map(reference).collect::<Vec<_>>(), problems)
            }
            Some(Err(problems)) => (vec![], problems.iter().map(issue).collect()),
            None => (vec![], vec![]),
        };
        json!({"inputId":r.input_id,"declarationIndex":r.declaration_index,"name":d.name,"db":d.db,"issues":d.issues.iter().map(|e|e.code.clone()).collect::<Vec<_>>(),"udtClosure":closure,"dependencyIssues":dependencies})
    }).collect()
}
/// 扫描或重选歧义来源只生成依赖计划，不建立导入票据或持久化配置。
pub fn analyze(service: &Configuration, intent: ImportIntent) -> Result<ImportPreview, String> {
    let _import = service.begin_import();
    let (_, catalog) = prepare(service, &intent)?;
    Ok(ImportPreview {
        declarations: declarations(&catalog, &intent),
        preview: None,
        initializer_notice: !intent.bindings.iter().any(|b| b.use_initials),
    })
}
pub fn preview(service: &Configuration, mut intent: ImportIntent) -> Result<ImportPreview, String> {
    let _import = service.begin_import();
    let (mut state, catalog) = prepare(service, &intent)?;
    let declarations = declarations(&catalog, &intent);
    if intent.bindings.is_empty() {
        return Ok(ImportPreview {
            declarations,
            preview: None,
            initializer_notice: true,
        });
    }
    if intent.bindings.len() > 32 {
        return Err("db_capacity".into());
    }
    for binding in &mut intent.bindings {
        let plan = core::resolve_udt_dependencies(
            &catalog,
            &binding.declaration.core(),
            &binding
                .udt_closure
                .iter()
                .map(Declaration::core)
                .collect::<Vec<_>>(),
        )
        .map_err(diagnostic)?;
        if let Some(problem) = plan.issues.first() {
            return Err(diagnostic(vec![problem.diagnostic.clone()]));
        }
        binding.udt_closure = plan
            .closure
            .into_iter()
            .map(|r| Declaration {
                input_id: r.input_id,
                declaration_index: r.declaration_index,
            })
            .collect();
    }
    state.workspace.schema_version = 2;
    let mut versions = BTreeMap::new();
    for file in &intent.files {
        let hash = hash_bytes(&file.bytes);
        let lineage = match &file.lineage_id {
            Some(id) => {
                if uuid::Uuid::parse_str(id).is_err()
                    || !state
                        .workspace
                        .source_versions
                        .iter()
                        .any(|s| s.lineage_id == *id)
                {
                    return Err("source_lineage_selection".into());
                }
                id.clone()
            }
            None => {
                let mut matches = state.workspace.source_versions.iter().filter(|v| {
                    v.blob_sha256 == hash
                        && v.logical_name == file.name
                        && v.import_profile == core::IMPORT_PROFILE_V2
                });
                match (matches.next(), matches.next()) {
                    (Some(v), None) => v.lineage_id.clone(),
                    _ => uuid(),
                }
            }
        };
        let version = state
            .workspace
            .source_versions
            .iter()
            .find(|s| {
                s.import_profile == core::IMPORT_PROFILE_V2
                    && s.lineage_id == lineage
                    && s.blob_sha256 == hash
                    && s.logical_name == file.name
            })
            .cloned()
            .unwrap_or_else(|| SourceVersion {
                version_id: uuid(),
                lineage_id: lineage,
                blob_sha256: hash,
                logical_name: file.name.clone(),
                import_profile: core::IMPORT_PROFILE_V2.into(),
                bytes: file.bytes.clone(),
            });
        versions.insert(file.input_id.clone(), version);
    }
    let i = state
        .workspace
        .instances
        .iter_mut()
        .find(|i| i.id == intent.instance_id)
        .unwrap();
    let mut selected = BTreeSet::new();
    let mut changes = vec![];
    let mut changed = BTreeSet::new();
    for binding in &intent.bindings {
        if binding.number == Some(0) {
            return Err("db_parameters".into());
        }
        let expanded = core::expand_db(
            &catalog,
            &binding.declaration.core(),
            &binding
                .udt_closure
                .iter()
                .map(Declaration::core)
                .collect::<Vec<_>>(),
        )
        .map_err(diagnostic)?;
        let reference = |r: &Declaration| -> Result<BoundDeclaration, String> {
            Ok(BoundDeclaration {
                version_id: versions
                    .get(&r.input_id)
                    .ok_or("source_mapping_invalid")?
                    .version_id
                    .clone(),
                declaration_index: r.declaration_index,
            })
        };
        let plan = if expanded.standard {
            Some(
                core::layout_standard(
                    &expanded,
                    core::LayoutProfile::SiemensStep7V20StandardWordV2,
                )
                .map_err(diagnostic)?,
            )
        } else {
            None
        };
        let theoretical = plan.as_ref().map_or(0, |p| p.length);
        let source = SourceBinding {
            theoretical_length: plan.as_ref().map(|p| p.length),
            default_strings: expanded
                .leaves
                .iter()
                .filter(|v| v.default_string_capacity)
                .map(|v| v.path.clone())
                .collect(),
            declaration: reference(&binding.declaration)?,
            udt_closure: binding
                .udt_closure
                .iter()
                .map(reference)
                .collect::<Result<_, _>>()?,
            standard: expanded.standard,
            tree: expanded.tree.iter().map(FieldNode::from).collect(),
            structure_sha256: digest(
                &expanded
                    .tree
                    .iter()
                    .map(FieldNode::from)
                    .collect::<Vec<_>>(),
            ),
        };
        let old = match &binding.db_id {
            Some(id) => Some(
                i.dbs
                    .iter()
                    .find(|d| d.id == *id)
                    .cloned()
                    .ok_or("db_not_found")?,
            ),
            None => None,
        };
        let auto_length = old.as_ref().is_none_or(|db| db.auto_length);
        let mut length = old.as_ref().map_or(0, |db| db.length);
        if auto_length {
            length = length.max(theoretical);
        } else if theoretical > length {
            return Err("address_invalid".into());
        }
        let initials = if binding.use_initials {
            core::preview_initials(
                &catalog,
                &binding.declaration.core(),
                &binding
                    .udt_closure
                    .iter()
                    .map(Declaration::core)
                    .collect::<Vec<_>>(),
            )
            .map_err(diagnostic)?
        } else {
            vec![]
        };
        if old.is_none() && i.dbs.iter().any(|d| d.binding.as_ref() == Some(&source)) {
            changes.push(json!({"result":"unchanged","path":expanded.name}));
            continue;
        }
        let id = old.as_ref().map(|d| d.id.clone()).unwrap_or_else(uuid);
        if old.as_ref().is_some_and(|d| d.number != binding.number) {
            changed.insert(id.clone());
        }
        if !selected.insert(id.clone()) {
            return Err("db_selection_duplicate".into());
        }
        if !binding.use_initials
            && old
                .as_ref()
                .is_some_and(|d| d.number == binding.number && d.binding.as_ref() == Some(&source))
        {
            changes.push(json!({"dbId":id,"result":"unchanged"}));
            continue;
        }
        changes.push(json!({"dbId":id,"result":if old.is_some(){"updated_db"}else{"added_db"},"dbNumberBefore":old.as_ref().map(|d|d.number),"dbNumberAfter":binding.number,"nameBefore":old.as_ref().map(|d|d.name.clone()),"nameAfter":expanded.name,"lengthBefore":old.as_ref().map(|d|d.length),"lengthAfter":length,"minimum":theoretical,"review":core::requires_layout_review(&expanded.tree),"pointCount":expanded.leaves.len()}));
        let mut points = vec![];
        for (index, leaf) in expanded.leaves.iter().enumerate() {
            let segments = leaf
                .segments
                .iter()
                .map(PathSegment::from)
                .collect::<Vec<_>>();
            let previous = old
                .as_ref()
                .and_then(|d| d.points.iter().find(|p| p.segments == segments));
            let mut point = previous.cloned().unwrap_or_else(|| PointConfig {
                manual_name: false,
                id: uuid(),
                name: String::new(),
                display_name: leaf.comment.clone(),
                display_names: None,
                description: None,
                data_type: leaf.data_type.clone(),
                enabled: true,
                source_path: leaf.path.clone(),
                segments: segments.clone(),
                byte: None,
                bit: None,
                manual_reason: String::new(),
                manual: false,
                policy: Default::default(),
                confirmations: Default::default(),
            });
            // 理论地址只进入草稿。人工确认、人工编辑及历史布局均不由新版重算。
            let protected = point.manual
                || !point.manual_reason.is_empty()
                || previous.is_some()
                    && old.as_ref().is_some_and(|d| {
                        d.address_confirmation
                            .as_ref()
                            .is_some_and(|c| c.method == "manual")
                            || d.binding
                                .as_ref()
                                .is_none_or(|b| b.theoretical_length.is_none())
                                && point.byte.is_some()
                    });
            if point.data_type != leaf.data_type {
                if protected {
                    return Err("manual_layout_preserved".into());
                }
                point.confirmations = Default::default();
                point.byte = None;
                point.bit = None;
            } else if !protected {
                let address = plan
                    .as_ref()
                    .map(|layout| {
                        layout
                            .leaves
                            .get(index)
                            .filter(|v| v.path == leaf.path)
                            .ok_or("structure_incomplete")
                    })
                    .transpose()?;
                point.byte = address.map(|a| a.byte);
                point.bit = address.and_then(|a| a.bit);
            }
            point.data_type = leaf.data_type.clone();
            point.source_path = leaf.path.clone();
            point.segments = segments;
            let mut origin = None;
            if binding.use_initials {
                let initial = initials
                    .iter()
                    .find(|v| v.path == leaf.path)
                    .ok_or("source_invalid")?;
                let value = if point.data_type.starts_with("STRING[") || point.data_type == "CHAR" {
                    json!(initial.value)
                } else {
                    serde_json::from_str(&initial.value).map_err(|_| "value_type")?
                };
                crate::domain::typed_value::encode(&point.data_type, &value)?;
                if point.policy.initial.is_none() {
                    point.policy.initial = Some(value);
                    origin = Some(initial.origin);
                    point.confirmations = Default::default();
                } else {
                    origin = Some("preserved");
                }
            }
            changes.push(json!({"dbId":id,"initial":point.policy.initial,"origin":origin,"pointId":point.id,"path":point.source_path,"result":if previous.is_some(){"retained_identity"}else{"added"},"typeChanged":previous.is_some_and(|p|p.data_type!=point.data_type),"typeBefore":previous.map(|p|p.data_type.clone()),"typeAfter":point.data_type,"byteBefore":previous.and_then(|p|p.byte),"bitBefore":previous.and_then(|p|p.bit),"byteAfter":point.byte,"bitAfter":point.bit}));
            points.push(point);
        }
        if let Some(old) = &old {
            for deleted in old
                .points
                .iter()
                .filter(|p| !points.iter().any(|n| n.id == p.id))
            {
                changes.push(json!({"dbId":id,"pointId":deleted.id,"path":deleted.source_path,"result":"deleted"}));
            }
        }
        let mut db = DbConfig {
            id: id.clone(),
            name: expanded.name,
            number: binding.number,
            length,
            auto_length,
            enabled: old.as_ref().is_none_or(|d| d.enabled),
            manual: false,
            binding: Some(source),
            points,
            policy: old.as_ref().map(|d| d.policy.clone()).unwrap_or_default(),
            regions: old.as_ref().map(|d| d.regions.clone()).unwrap_or_default(),
            address_confirmation: None,
        };
        let minimum = super::configuration::minimum_length(&db)?;
        if db.auto_length {
            db.length = db.length.max(minimum.next_multiple_of(2));
        } else if minimum > db.length {
            return Err("address_invalid".into());
        }
        if let Some(at) = i.dbs.iter().position(|d| d.id == id) {
            i.dbs[at] = db
        } else {
            i.dbs.push(db)
        }
        i.names_confirmation = None;
    }
    super::naming::renumber(i, &changed)?;
    let used: BTreeSet<_> = i
        .dbs
        .iter()
        .filter_map(|d| d.binding.as_ref())
        .flat_map(|b| std::iter::once(&b.declaration).chain(&b.udt_closure))
        .map(|r| r.version_id.clone())
        .collect();
    for version in versions
        .into_values()
        .filter(|v| used.contains(&v.version_id))
    {
        if !state
            .workspace
            .source_versions
            .iter()
            .any(|v| v.version_id == version.version_id)
        {
            state.workspace.source_versions.push(version)
        }
    }
    let result = service.preview(
        "import",
        &intent.expected_etag,
        state.workspace,
        json!({"changes":changes,"initializersImported":intent.bindings.iter().any(|b|b.use_initials)}),
    )?;
    Ok(ImportPreview {
        declarations,
        preview: Some(result),
        initializer_notice: !intent.bindings.iter().any(|b| b.use_initials),
    })
}

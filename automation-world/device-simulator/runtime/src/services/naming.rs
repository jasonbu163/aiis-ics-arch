//! 单instance完整NameBatch，保留所有未选/停用/manual名字，禁止逐DB独立命名。
use super::configuration::{Configuration, Preview};
use crate::domain::layout;
use aiis_tia_import_core::{NameBatch, NameResolution, NameRow};
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::collections::BTreeSet;
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct NamesIntent {
    pub expected_etag: String,
    pub instance_id: String,
    pub point_ids: Vec<String>,
    #[serde(default)]
    pub address_only: bool,
}
pub fn preview(service: &Configuration, intent: NamesIntent) -> Result<Preview, String> {
    let mut state = service.get()?;
    if state.etag != intent.expected_etag {
        return Err(format!("etag_conflict:{}", state.etag));
    }
    let i = state
        .workspace
        .instances
        .iter_mut()
        .find(|i| i.id == intent.instance_id)
        .ok_or("instance_not_found")?;
    let selected: BTreeSet<_> = intent.point_ids.iter().collect();
    if selected.len() != intent.point_ids.len() {
        return Err("point_selection".into());
    }
    if i.catalog.is_some() {
        let points = i.dbs.iter().flat_map(|db| &db.points).collect::<Vec<_>>();
        if selected.is_empty()
            || selected
                .iter()
                .any(|id| !points.iter().any(|p| &p.id == *id))
        {
            return Err("point_selection".into());
        }
        let rows = points
            .iter()
            .map(|p| json!({"pointId":p.id,"name":p.name,"mode":"catalog"}))
            .collect::<Vec<_>>();
        i.names_confirmation = Some(layout::names_signature(i));
        return service.preview(
            "names",
            &intent.expected_etag,
            state.workspace,
            json!({"rows":rows,"enabledPending":false}),
        );
    }
    if i.dbs.iter().any(|d| d.number.is_none()) {
        return Err("db_pending".into());
    }
    let plan = plan_rows(i, &selected, intent.address_only)?;
    let mut rows = vec![];
    let mut enabled_pending = false;
    for row in plan {
        let p = i
            .dbs
            .iter_mut()
            .flat_map(|d| &mut d.points)
            .find(|p| p.id == row.key)
            .unwrap();
        match row.resolution {
            NameResolution::Resolved { name, mode } => {
                p.name = name.clone();
                rows.push(json!({"pointId":p.id,"name":name,"mode":mode,"reason":row.reason}));
            }
            NameResolution::Pending => {
                enabled_pending |= p.enabled;
                rows.push(json!({"pointId":p.id,"pending":true,"reason":row.reason}));
            }
        }
    }
    i.names_confirmation = (!enabled_pending).then(|| layout::names_signature(i));
    service.preview(
        "names",
        &intent.expected_etag,
        state.workspace,
        json!({"rows":rows,"enabledPending":enabled_pending}),
    )
}

pub(super) fn confirmed(db: &crate::domain::configuration::DbConfig) -> bool {
    db.address_confirmation.as_ref().is_some_and(|c| {
        c.layout_sha256 == layout::layout_signature(db)
            && c.structure_sha256 == layout::structure_signature(db)
    })
}

// 只补当前 DB 的空名。冲突仍按整个实例判定，保留已有名称和其它 DB。
pub(super) fn fill_missing(
    instance: &mut crate::domain::configuration::InstanceConfig,
    db_id: &str,
) -> Result<serde_json::Value, String> {
    let db = instance
        .dbs
        .iter()
        .find(|d| d.id == db_id)
        .ok_or("db_not_found")?;
    let selected = db
        .points
        .iter()
        .filter(|p| p.name.is_empty() && !p.manual && !p.manual_name)
        .map(|p| &p.id)
        .collect();
    let mut changes = std::collections::BTreeMap::new();
    for row in plan_rows(instance, &selected, false)? {
        let NameResolution::Resolved { name, mode } = row.resolution else {
            return Err("point_name_invalid_or_duplicate".into());
        };
        changes.insert(row.key, (name, mode));
    }
    let mut modes = serde_json::Map::new();
    let mut names = BTreeSet::new();
    let mut complete = true;
    for db in &mut instance.dbs {
        complete &= confirmed(db) && db.number.is_some();
        for p in &mut db.points {
            if let Some((name, mode)) = changes.remove(&p.id) {
                p.name = name;
                modes.insert(p.id.clone(), json!(mode));
            }
            if p.name.is_empty() && db.id != db_id {
                complete = false;
            } else if aiis_tia_import_core::validate_manual_name(&p.name).is_err()
                || !names.insert(&p.name)
            {
                return Err("point_name_invalid_or_duplicate".into());
            }
        }
    }
    instance.names_confirmation = complete.then(|| layout::names_signature(instance));
    Ok(serde_json::Value::Object(modes))
}

fn plan_rows(
    i: &crate::domain::configuration::InstanceConfig,
    selected: &BTreeSet<&String>,
    address_only: bool,
) -> Result<Vec<NameRow>, String> {
    let (lreal_entries, entries): (Vec<_>, Vec<_>) = i
        .dbs
        .iter()
        .filter(|d| d.number.is_some())
        .flat_map(|d| {
            let valid = confirmed(d);
            d.points
                .iter()
                .map(move |p| aiis_tia_import_core::NameEntry {
                    key: p.id.clone(),
                    db_number: d.number.unwrap(),
                    path: (!p.segments.is_empty()).then(|| {
                        p.segments
                            .iter()
                            .map(aiis_tia_import_core::PathSegment::from)
                            .collect()
                    }),
                    data_type: p.data_type.clone(),
                    current_name: p.name.clone(),
                    mutable: selected.contains(&p.id),
                    address: if valid {
                        p.byte
                            .map(|byte| aiis_tia_import_core::ConfirmedAddress { byte, bit: p.bit })
                    } else {
                        None
                    },
                    manual_name: (p.manual || p.manual_name).then(|| p.name.clone()),
                    address_only: address_only,
                })
        })
        .partition(|entry| entry.data_type == "LREAL");
    if entries
        .iter()
        .chain(&lreal_entries)
        .filter(|e| e.mutable)
        .count()
        != selected.len()
    {
        return Err("point_selection".into());
    }
    let batch = NameBatch {
        profile: aiis_tia_import_core::NAME_PROFILE.into(),
        entries,
    };
    let mut plan = aiis_tia_import_core::plan_names(&batch).map_err(|e| {
        e.first()
            .map(|e| e.code.clone())
            .unwrap_or("point_name_invalid".into())
    })?;
    if !lreal_entries.is_empty() {
        // DS 手工 LREAL 与共享导入类型共用实例名称空间。
        let mut names: BTreeSet<_> = batch
            .entries
            .iter()
            .filter(|e| !e.mutable)
            .map(|e| e.current_name.clone())
            .chain(plan.rows.iter().filter_map(|row| match &row.resolution {
                NameResolution::Resolved { name, .. } => Some(name.clone()),
                NameResolution::Pending => None,
            }))
            .collect();
        for entry in lreal_entries {
            let name = entry.manual_name.ok_or("unsupported_type")?;
            aiis_tia_import_core::validate_manual_name(&name)?;
            if !names.insert(name.clone()) {
                return Err("point_name_conflict".into());
            }
            if entry.mutable {
                plan.rows.push(NameRow {
                    key: entry.key,
                    resolution: NameResolution::Resolved {
                        name,
                        mode: "manual".into(),
                    },
                    reason: "manual".into(),
                });
            }
        }
    }
    Ok(plan.rows)
}

/// 重新计算改号块的自动名。地址兜底依赖重新确认，不能沿用旧号。
pub(super) fn renumber(
    i: &mut crate::domain::configuration::InstanceConfig,
    changed: &BTreeSet<String>,
) -> Result<(), String> {
    if changed.is_empty() {
        return Ok(());
    }
    let selected = i
        .dbs
        .iter()
        .filter(|d| changed.contains(&d.id) && d.number.is_some())
        .flat_map(|d| &d.points)
        .filter(|p| !p.manual && !p.manual_name)
        .map(|p| &p.id)
        .collect();
    let rows = plan_rows(i, &selected, false)?;
    for d in i.dbs.iter_mut().filter(|d| changed.contains(&d.id)) {
        for p in d.points.iter_mut().filter(|p| !p.manual && !p.manual_name) {
            p.name = match rows.iter().find(|r| r.key == p.id).map(|r| &r.resolution) {
                Some(NameResolution::Resolved { name, .. }) => name.clone(),
                _ => String::new(),
            };
        }
    }
    let mut names = BTreeSet::new();
    if i.dbs
        .iter()
        .flat_map(|d| &d.points)
        .any(|p| !p.name.is_empty() && !names.insert(&p.name))
    {
        return Err("point_name_conflict".into());
    }
    i.names_confirmation = None;
    Ok(())
}

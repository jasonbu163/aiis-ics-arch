//! Siemens V20标准非优化完整嵌套布局；先行oracle逐叶校核，显式确认且人工地址受保护。
use crate::domain::local_configuration::*;
use serde::Serialize;
use std::collections::BTreeSet;
pub(crate) const PROFILE: &str = "siemens-step7-v20-standard-word-v1";
#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct OffsetChange {
    pub point_id: String,
    pub old: Option<Address>,
    pub proposed: Address,
    pub protected_manual: bool,
    pub manual_conflict: bool,
    pub db_length: u32,
    pub profile: String,
    pub layout_digest: String,
    pub proposed_name: Option<String>,
    pub proposed_name_mode: Option<crate::domain::point_naming::NameMode>,
}
#[cfg(test)]
fn layout(
    nodes: &[FieldNode],
    cursor: &mut u32,
    out: &mut Vec<(String, u32, Option<u8>)>,
    depth: usize,
) -> LocalResult<()> {
    aiis_tia_import_core::layout::layout_nodes(
        &super::tia_source::parser::tree_to_core(nodes),
        cursor,
        out,
        depth,
    )
}
pub(crate) fn standard_layout(d: &Db) -> LocalResult<aiis_tia_import_core::LayoutPlan> {
    let tree = super::tia_source::parser::tree_to_core(&d.tree);
    aiis_tia_import_core::layout_standard(
        &aiis_tia_import_core::ExpandedDb {
            name: d.name.clone(),
            leaves: aiis_tia_import_core::structured_leaves(&tree),
            tree,
            standard: true,
        },
        if d.v2() {
            aiis_tia_import_core::LayoutProfile::SiemensStep7V20StandardWordV2
        } else {
            aiis_tia_import_core::LayoutProfile::SiemensStep7V20StandardWordV1
        },
    )
    .map_err(|v| v[0].code.clone())
}

pub(crate) fn validate_manual_points(c: &Configuration, runtime_version: u32) -> LocalResult<()> {
    if !c.manual_point_ids.is_empty() && runtime_version != 4 {
        return Err("manual_point_runtime".into());
    }
    let mut db_ids = BTreeSet::new();
    for id in &c.manual_point_ids {
        let p = c
            .points
            .iter()
            .find(|p| &p.id == id)
            .ok_or("manual_point_origin_invalid")?;
        let db = c
            .dbs
            .iter()
            .find(|db| db.id == p.db_id)
            .ok_or("manual_point_origin_invalid")?;
        validate_manual_point(c, db, p)?;
        db_ids.insert(p.db_id.as_str());
    }
    for db in c.dbs.iter().filter(|d| db_ids.contains(d.id.as_str())) {
        super::tia_source::verify_db(c, db)?;
        let plan = standard_layout(db).ok();
        check_manual_occupancy(c, db, plan.as_ref(), false)?;
    }
    Ok(())
}

pub(crate) struct ManualOccupancyError {
    pub code: String,
    pub points: Option<[(String, std::ops::Range<u32>); 2]>,
}

impl From<String> for ManualOccupancyError {
    fn from(code: String) -> Self {
        Self { code, points: None }
    }
}

fn bit_span(start: u32, width: u32, bit: Option<u8>) -> std::ops::Range<u32> {
    match bit {
        Some(bit) => {
            let first = start * 8 + u32::from(bit);
            first..first + 1
        }
        None => start * 8..(start + width) * 8,
    }
}

pub(crate) fn check_manual_occupancy(
    c: &Configuration,
    db: &Db,
    plan: Option<&aiis_tia_import_core::LayoutPlan>,
    proposed: bool,
) -> LocalResult<()> {
    manual_occupancy(c, db, plan, proposed).map_err(|error| error.code)
}

// 已确认源地址优先，推算预览还要检查拟采用的源地址。
pub(crate) fn manual_occupancy(
    c: &Configuration,
    db: &Db,
    plan: Option<&aiis_tia_import_core::LayoutPlan>,
    proposed: bool,
) -> Result<(), ManualOccupancyError> {
    let points = || c.points.iter().filter(|p| p.db_id == db.id);
    let mut reserved = Vec::new();
    let collision = |first: &(std::ops::Range<u32>, &Point),
                     second: &(std::ops::Range<u32>, &Point)| {
        ManualOccupancyError {
            code: "manual_point_overlap".into(),
            points: Some([
                (first.1.id.clone(), first.0.clone()),
                (second.1.id.clone(), second.0.clone()),
            ]),
        }
    };
    for p in points().filter(|p| c.manual_point_ids.contains(&p.id)) {
        validate_manual_point(c, db, p)?;
        let address = p.address.as_ref().unwrap();
        let width = manual_point_width(&p.data_type).unwrap();
        reserved.push((bit_span(address.offset, width, address.bit), p));
    }
    if reserved.is_empty() {
        return Ok(());
    }
    reserved.sort_unstable_by_key(|(span, _)| span.start);
    for pair in reserved.windows(2) {
        if pair[0].0.end > pair[1].0.start {
            return Err(collision(&pair[0], &pair[1]));
        }
    }
    let inferred: std::collections::BTreeMap<_, _> = plan
        .into_iter()
        .flat_map(|plan| &plan.leaves)
        .map(|r| (r.path.as_str(), (r.byte, r.bit)))
        .collect();
    for p in points().filter(|p| !c.manual_point_ids.contains(&p.id)) {
        let width = acquisition_width(&p.data_type)
            .ok_or_else(|| "manual_point_layout_unknown".to_owned())?;
        let check = |start: u32, bit: Option<u8>| -> Result<(), ManualOccupancyError> {
            start
                .checked_add(width)
                .filter(|v| *v <= 65536)
                .ok_or_else(|| "manual_point_layout_unknown".to_owned())?;
            if (p.data_type == "BOOL" && !bit.is_some_and(|b| b <= 7))
                || (p.data_type != "BOOL" && bit.is_some())
            {
                return Err("manual_point_layout_unknown".to_owned().into());
            }
            let span = bit_span(start, width, bit);
            let index = reserved.partition_point(|(range, _)| range.end <= span.start);
            if let Some(manual) = reserved
                .get(index)
                .filter(|(range, _)| range.start < span.end)
            {
                return Err(collision(manual, &(span, p)));
            }
            Ok(())
        };
        let address = p
            .address
            .as_ref()
            .filter(|a| a.confirmed || (proposed && a.origin == "manual"));
        if let Some(a) = address {
            if !(matches!(a.origin.as_str(), "manual" | "inferred") && !a.reason.trim().is_empty())
            {
                return Err("manual_point_layout_unknown".to_owned().into());
            }
            check(a.offset, a.bit)?;
        }
        if proposed || address.is_none() {
            let (start, bit) = inferred
                .get(p.source_path.as_str())
                .ok_or_else(|| "manual_point_layout_unknown".to_owned())?;
            check(*start, *bit)?;
        }
    }
    Ok(())
}

pub(crate) fn preview(c: &Configuration, db_id: &str) -> LocalResult<Vec<OffsetChange>> {
    let d = c.dbs.iter().find(|d| d.id == db_id).ok_or("db_missing")?;
    super::tia_source::verify_db(c, d)?;
    if d.number == 0 {
        return Err("db_number_required".into());
    }
    if d.v2()
        && aiis_tia_import_core::requires_layout_review(&super::tia_source::parser::tree_to_core(
            &d.tree,
        ))
    {
        return Err("layout_review_required".into());
    }
    let profile = if d.v2() {
        aiis_tia_import_core::LAYOUT_PROFILE_V2
    } else {
        PROFILE
    };
    let plan = standard_layout(d)?;
    check_manual_occupancy(c, d, Some(&plan), true)?;
    let length = plan.length;
    let rows = plan.leaves.into_iter().map(|r| (r.path, r.byte, r.bit));
    if length == 0 || length > d.length || length > 65536 {
        return Err("layout_db_length".into());
    }
    let mut hash_sources = vec![d.source_id.clone()];
    if let Some(binding) = &d.import_binding {
        hash_sources.extend(binding.udt_source_ids.clone());
    }
    let hashes: Vec<_> = hash_sources
        .iter()
        .map(|id| {
            c.sources
                .iter()
                .find(|s| s.id == *id)
                .map(|s| s.sha256.clone())
                .ok_or("incomplete_source")
        })
        .collect::<Result<_, _>>()?;
    let layout_digest = crate::domain::local_sample::digest(&crate::domain::local_sample::encode(
        &(profile, d, hashes),
    )?);
    let mut changes = vec![];
    for (path, offset, bit) in rows {
        let p = c
            .points
            .iter()
            .find(|p| p.db_id == d.id && p.source_path == path)
            .ok_or("point_source_mismatch")?;
        let protected = p
            .address
            .as_ref()
            .map(|a| a.origin == "manual")
            .unwrap_or(false);
        let conflict = protected
            && p.address
                .as_ref()
                .map(|a| a.offset != offset || a.bit != bit)
                .unwrap_or(false);
        changes.push(OffsetChange {
            point_id: p.id.clone(),
            proposed_name: None,
            proposed_name_mode: None,
            old: p.address.clone(),
            proposed: Address {
                offset,
                bit,
                confirmed: false,
                origin: "inferred".into(),
                reason: profile.into(),
            },
            protected_manual: protected,
            manual_conflict: conflict,
            db_length: length,
            profile: profile.into(),
            layout_digest: layout_digest.clone(),
        });
    }
    let mut named = c.clone();
    let ids: BTreeSet<_> = changes
        .iter()
        .filter(|x| !x.protected_manual)
        .filter_map(|x| {
            let p = c.points.iter().find(|p| p.id == x.point_id)?;
            matches!(
                p.name_mode,
                Some(crate::domain::point_naming::NameMode::Pending)
                    | Some(crate::domain::point_naming::NameMode::AutoAddress)
            )
            .then_some(p.id.clone())
        })
        .collect();
    for row in &changes {
        if !row.protected_manual {
            let p = named
                .points
                .iter_mut()
                .find(|p| p.id == row.point_id)
                .unwrap();
            let mut a = row.proposed.clone();
            a.confirmed = true;
            p.address = Some(a)
        }
    }
    let proven = named
        .dbs
        .iter()
        .filter(|d| super::tia_source::verify_db(&named, d).is_ok())
        .map(|d| d.id.clone())
        .collect();
    crate::domain::point_naming::generated(&mut named, &ids, &proven, None, true)
        .map_err(|es| es[0].code.clone())?;
    for row in &mut changes {
        if ids.contains(&row.point_id) {
            let p = named.points.iter().find(|p| p.id == row.point_id).unwrap();
            row.proposed_name = Some(p.name.clone());
            row.proposed_name_mode = p.name_mode.clone();
        }
    }
    Ok(changes)
}
pub(crate) fn confirm(c: &mut Configuration, db_id: &str, ids: &[String]) -> LocalResult<()> {
    let changes = preview(c, db_id)?;
    let mut seen = BTreeSet::new();
    for id in ids {
        if !seen.insert(id) {
            return Err("offset_selection_invalid".into());
        }
        let change = changes
            .iter()
            .find(|x| &x.point_id == id)
            .ok_or("point_missing")?;
        if change.protected_manual {
            return Err("manual_address_protected".into());
        }
    }
    if ids.is_empty() {
        return Err("offset_selection_invalid".into());
    }
    let all = changes
        .iter()
        .all(|x| ids.contains(&x.point_id) && !x.protected_manual);
    let length = changes.first().map(|x| x.db_length);
    for mut x in changes {
        if ids.contains(&x.point_id) {
            x.proposed.confirmed = true;
            c.points
                .iter_mut()
                .find(|p| p.id == x.point_id)
                .ok_or("point_missing")?
                .address = Some(x.proposed);
        }
    }
    if all
        && !c.dbs.iter().any(|d| d.id == db_id && d.v2())
        && !c
            .points
            .iter()
            .any(|p| p.db_id == db_id && c.manual_point_ids.contains(&p.id))
    {
        if let Some(n) = length {
            c.dbs
                .iter_mut()
                .find(|d| d.id == db_id)
                .ok_or("db_missing")?
                .length = n;
        }
    }
    let selected = ids
        .iter()
        .filter(|id| {
            c.points.iter().any(|p| {
                p.id.as_str() == id.as_str()
                    && matches!(
                        p.name_mode,
                        Some(crate::domain::point_naming::NameMode::Pending)
                            | Some(crate::domain::point_naming::NameMode::AutoAddress)
                    )
            })
        })
        .cloned()
        .collect();
    let proven = c
        .dbs
        .iter()
        .filter(|d| super::tia_source::verify_db(c, d).is_ok())
        .map(|d| d.id.clone())
        .collect();
    crate::domain::point_naming::generated(c, &selected, &proven, None, true)
        .map_err(|es| es[0].code.clone())?;
    Ok(())
}
#[cfg(test)]
mod tests;

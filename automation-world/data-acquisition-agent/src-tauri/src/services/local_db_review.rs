//! 单 DB 人工核对和补名。确认时重新从已保存来源生成候选，不接收客户端点表。
use super::local_supervisor::LocalEngine;
use crate::{
    domain::{
        local_configuration::*,
        local_runtime::ConfigurationView,
        point_naming::{generated, NameMode},
    },
    infrastructure::{plc_layout, tia_source},
};
use serde::{Deserialize, Serialize};
use std::{
    collections::{BTreeMap, BTreeSet},
    time::Instant,
};

#[derive(Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
enum Action {
    Addresses,
    Names,
}

#[derive(Deserialize, PartialEq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Scope {
    expected_etag: String,
    plc_id: String,
    db_id: String,
    action: Action,
}
#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Confirmation {
    input: Scope,
    token: String,
    reviewed: bool,
    reason: String,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Row {
    point_id: String,
    offset: Option<u32>,
    bit: Option<u8>,
    confirm_address: bool,
    proposed_name: Option<String>,
    proposed_mode: Option<NameMode>,
}
#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Review {
    pub token: Option<String>,
    db_length: u32,
    rows: Vec<Row>,
    pub issues: Vec<Issue>,
}
pub(crate) struct CachedReview {
    input: Scope,
    token: String,
    created: Instant,
    candidate: Configuration,
}

fn plan(mut c: Configuration, scope: &Scope) -> LocalResult<(Configuration, Review)> {
    let db = c
        .dbs
        .iter()
        .find(|d| d.id == scope.db_id && d.plc_id == scope.plc_id)
        .ok_or("db_missing")?;
    if db.number == 0 {
        return Err("db_number_required".into());
    }
    if crate::domain::plc_catalog::verify_bindings(&c)?.contains(&db.id) {
        return Err("catalog_derived_conflict".into());
    }
    tia_source::verify_db(&c, db)?;
    let layout = plc_layout::standard_layout(db)?;
    if layout.length == 0 || layout.length > db.length || layout.length > 65536 {
        return Err("layout_db_length".into());
    }
    let addresses = scope.action == Action::Addresses;
    let mut issues = vec![];
    if let Err(error) = plc_layout::manual_occupancy(&c, db, Some(&layout), addresses) {
        if let Some(pair) = error.points {
            for (id, _) in pair {
                issues.push(issue(&error.code, &id));
            }
        } else {
            return Err(error.code);
        }
    }
    let mut leaves: BTreeMap<_, _> = layout.leaves.iter().map(|l| (l.path.as_str(), l)).collect();
    let mut names = BTreeSet::new();
    let mut rows = vec![];
    for p in c.points.iter_mut().filter(|p| p.db_id == scope.db_id) {
        let manual = c.manual_point_ids.contains(&p.id);
        let mut confirm_address = false;
        let mut offset = None;
        let mut bit = None;
        if !manual && addresses {
            let leaf = leaves
                .remove(p.source_path.as_str())
                .ok_or("point_source_mismatch")?;
            offset = Some(leaf.byte);
            bit = leaf.bit;
            if let Some(a) = p
                .address
                .as_ref()
                .filter(|a| a.confirmed || a.origin == "manual")
            {
                if a.offset != leaf.byte
                    || a.bit != bit
                    || (a.confirmed && a.reason.trim().is_empty())
                {
                    issues.push(issue("manual_address_protected", &p.id));
                }
            } else {
                confirm_address = true;
                p.address = Some(Address {
                    offset: leaf.byte,
                    bit,
                    confirmed: true,
                    origin: "manual".into(),
                    reason: "preview".into(), // 仅供命名推算，保存前逐项替换为人工依据。
                });
            }
        }
        if !manual
            && p.address.as_ref().is_some_and(|a| a.confirmed)
            && p.name_mode == Some(NameMode::Pending)
            && p.name.is_empty()
        {
            names.insert(p.id.clone());
        }
        rows.push(Row {
            point_id: p.id.clone(),
            offset,
            bit,
            confirm_address,
            proposed_name: None,
            proposed_mode: None,
        });
    }
    if addresses && !leaves.is_empty() {
        return Err("point_source_mismatch".into());
    }
    if !names.is_empty() {
        let proven = BTreeSet::from([scope.db_id.clone()]);
        if let Err(errors) = generated(&mut c, &names, &proven, None, true) {
            issues.extend(errors);
        }
        for (row, p) in rows
            .iter_mut()
            .zip(c.points.iter().filter(|p| p.db_id == scope.db_id))
        {
            if names.contains(&p.id) {
                if p.name.is_empty() {
                    issues.push(issue("point_name_pending", &p.id));
                } else {
                    row.proposed_name = Some(p.name.clone());
                    row.proposed_mode = p.name_mode.clone();
                }
            }
        }
    }
    let ids: BTreeSet<_> = rows.iter().map(|row| row.point_id.as_str()).collect();
    for error in validate_for_runtime(&c, 4) {
        if ids.contains(error.path.as_str())
            && matches!(
                error.code.as_str(),
                "address_overlap"
                    | "point_name_conflict"
                    | "point_name_invalid"
                    | "point_source_mismatch"
            )
            && !issues.contains(&error)
        {
            issues.push(error);
        }
    }
    let token = (issues.is_empty()
        && rows
            .iter()
            .any(|r| r.confirm_address || r.proposed_name.is_some()))
    .then(id);
    Ok((
        c,
        Review {
            token,
            db_length: layout.length,
            rows,
            issues,
        },
    ))
}
impl LocalEngine {
    pub fn preview_db_points(&self, input: Scope) -> LocalResult<Review> {
        self.invalidate_previews();
        let view = self.configuration()?;
        if view.etag != input.expected_etag {
            return Err("draft_conflict".into());
        }
        let (candidate, review) = plan(view.draft, &input)?;
        if let Some(token) = review.token.clone() {
            *self.db_review.lock().unwrap() = Some(CachedReview {
                input,
                token,
                created: Instant::now(),
                candidate,
            });
        }
        Ok(review)
    }
    pub fn confirm_db_points(&self, r: Confirmation) -> LocalResult<ConfigurationView> {
        let cached = self
            .db_review
            .lock()
            .unwrap()
            .take()
            .ok_or("name_preview_required")?;
        if cached.created.elapsed().as_secs() >= 300
            || cached.token != r.token
            || cached.input != r.input
        {
            return Err("name_preview_conflict".into());
        }
        let reason = r.reason.trim();
        if r.input.action == Action::Addresses
            && (!r.reviewed || reason.is_empty() || reason.chars().count() > 128)
        {
            return Err("db_review_required".into());
        }
        let view = self.configuration()?;
        if view.etag != r.input.expected_etag {
            return Err("draft_conflict".into());
        }
        let (mut next, review) = plan(view.draft, &r.input)?;
        if review.token.is_none() || next != cached.candidate {
            return Err("name_preview_conflict".into());
        }
        for (row, p) in review
            .rows
            .iter()
            .zip(next.points.iter_mut().filter(|p| p.db_id == r.input.db_id))
        {
            if row.confirm_address {
                p.address.as_mut().ok_or("address_invalid")?.reason = reason.into();
            }
        }
        self.save_candidate(next, r.input.expected_etag)
    }
}

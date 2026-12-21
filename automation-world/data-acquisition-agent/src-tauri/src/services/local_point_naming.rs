//! 技术名只读预览/原子确认：单份300秒候选，输入摘要/随机token/ETag重核；不写SQL。
use super::local_supervisor::LocalEngine;
use crate::domain::local_runtime::ConfigurationView;
use crate::domain::{local_configuration::*, point_naming::*};
use std::{collections::BTreeSet, time::Instant};
pub(crate) fn proven_dbs(c: &Configuration) -> BTreeSet<String> {
    c.dbs
        .iter()
        .filter(|d| crate::infrastructure::tia_source::verify_db(c, d).is_ok())
        .map(|d| d.id.clone())
        .collect()
}
fn candidate(
    c: &Configuration,
    r: &NameRequest,
) -> LocalResult<(Configuration, Vec<NameChange>, Vec<Issue>)> {
    let ids: BTreeSet<_> = r.point_ids.iter().cloned().collect();
    if ids.is_empty()
        || ids.len() != r.point_ids.len()
        || ids.len() > 4096
        || !matches!(r.intent.as_str(), "generate" | "edit")
        || !c.plcs.iter().any(|p| p.id == r.plc_id)
        || r.point_ids
            .iter()
            .any(|id| !c.points.iter().any(|p| p.id == *id && p.plc_id == r.plc_id))
        || (r.intent == "edit" && (ids.len() != 1 || r.patch.is_none()))
        || (r.intent == "generate" && r.patch.is_some())
    {
        return Err("point_name_selection".into());
    }
    let catalog_dbs = crate::domain::plc_catalog::verify_bindings(c)?;
    if r.intent == "generate"
        && c.points
            .iter()
            .any(|p| ids.contains(&p.id) && catalog_dbs.contains(&p.db_id))
    {
        return Err("catalog_derived_conflict".into());
    }
    let mut next = c.clone();
    let mut mutable = ids.clone();
    if r.intent == "generate" {
        mutable.retain(|id| !c.manual_point_ids.contains(id));
    }
    let mut manual = None;
    if let Some(patch) = &r.patch {
        let original = c.points.iter().find(|p| p.id == r.point_ids[0]).unwrap();
        let catalog = catalog_dbs.contains(&original.db_id);
        if catalog
            && (patch
                .name
                .as_ref()
                .map(|name| name != &original.name)
                .unwrap_or(false)
                || patch
                    .address
                    .as_ref()
                    .map(|address| address != &original.address)
                    .unwrap_or(false))
        {
            return Err("catalog_derived_conflict".into());
        }
        let p = next
            .points
            .iter_mut()
            .find(|p| p.id == r.point_ids[0])
            .unwrap();
        if let Some(comment) = &patch.comment {
            p.comment = comment.clone()
        }
        if let Some(enabled) = patch.enabled {
            p.enabled = enabled
        }
        if let Some(group) = &patch.group_id {
            p.group_id = group.clone()
        }
        if let Some(address) = &patch.address {
            p.address = address.clone();
            if let Some(db) = next.dbs.iter_mut().find(|d| d.id == p.db_id && d.v2()) {
                if let Some(a) = &p.address {
                    if a.confirmed && a.origin != "manual" && original.address.as_ref() != Some(a) {
                        return Err("manual_address_protected".into());
                    }
                    let end = a
                        .offset
                        .checked_add(acquisition_width(&p.data_type).ok_or("unsupported_type")?)
                        .filter(|end| *end <= 65536)
                        .ok_or("address_invalid")?;
                    if db.automatic_length() {
                        db.length = db.length.max(end);
                    } else if end > db.length {
                        return Err("layout_db_length".into());
                    }
                }
            }
        }
        let old = c.points.iter().find(|o| o.id == p.id).unwrap();
        if let Some(name) = patch.name.as_deref().filter(|n| *n != old.name) {
            manual = Some((p.id.clone(), name.to_string()))
        } else if catalog
            || matches!(old.name_mode, None | Some(NameMode::Manual))
            || ((patch.display_names.is_some() || patch.upload_decimal_places.is_some())
                && p.address == old.address)
        {
            // 点位设置未改变地址时保留技术名；旧请求和地址变动仍走原命名规则。
            mutable.clear()
        }
        if let Some(names) = &patch.display_names {
            if !names.valid() {
                return Err("point_display_names_invalid".into());
            }
            if names.empty() {
                next.point_display_names.remove(&r.point_ids[0]);
            } else {
                next.point_display_names
                    .insert(r.point_ids[0].clone(), names.clone());
            }
        }
        if let Some(places) = patch.upload_decimal_places {
            if let Some(places) = places {
                next.point_upload_decimal_places
                    .insert(p.id.clone(), places);
            } else {
                next.point_upload_decimal_places.remove(&p.id);
            }
        }
    }
    validate_point_settings(&next)?;
    let proven = proven_dbs(&next);
    let result = generated(
        &mut next,
        &mutable,
        &proven,
        manual
            .as_ref()
            .map(|(id, name)| (id.as_str(), name.as_str())),
        r.intent == "edit",
    );
    let (reasons, mut issues) = match result {
        Ok(rows) => (rows, vec![]),
        Err(es) => (vec![], es),
    };
    if issues.is_empty() {
        if let Err(code) = crate::infrastructure::plc_layout::validate_manual_points(&next, 4) {
            issues.push(issue(&code, &r.point_ids[0]));
        }
    }
    for p in next.points.iter().filter(|p| ids.contains(&p.id)) {
        if r.intent == "generate" && p.name_mode == Some(NameMode::Pending) {
            issues.push(issue("point_name_pending", &p.id))
        }
        if let Some(a) = &p.address {
            if a.confirmed
                && (a.reason.trim().is_empty()
                    || !(matches!(a.origin.as_str(), "manual" | "inferred")
                        || (a.origin == "catalog" && catalog_dbs.contains(&p.db_id)))
                    || a.offset
                        .checked_add(acquisition_width(&p.data_type).unwrap_or(65537))
                        .map(|v| {
                            v > 65536
                                || next
                                    .dbs
                                    .iter()
                                    .find(|d| d.id == p.db_id)
                                    .map(|d| v > d.length)
                                    .unwrap_or(true)
                        })
                        .unwrap_or(true)
                    || (p.data_type == "BOOL" && a.bit.map(|b| b > 7).unwrap_or(true))
                    || (p.data_type != "BOOL" && a.bit.is_some()))
            {
                issues.push(issue("address_invalid", &p.id))
            }
        }
    }
    issues.extend(validate(&next).into_iter().filter(|i| {
        (ids.contains(&i.path)
            || i.code == "address_overlap"
                && next.points.iter().any(|p| {
                    p.id == i.path
                        && next
                            .points
                            .iter()
                            .any(|q| ids.contains(&q.id) && q.db_id == p.db_id)
                }))
            && matches!(
                i.code.as_str(),
                "point_invalid"
                    | "point_name_invalid"
                    | "point_name_conflict"
                    | "cross_plc_group"
                    | "address_invalid"
                    | "address_overlap"
            )
    }));
    let rows = r
        .point_ids
        .iter()
        .map(|id| {
            let old = c.points.iter().find(|p| p.id == *id).unwrap();
            let new = next.points.iter().find(|p| p.id == *id).unwrap();
            change(
                old,
                new,
                reasons
                    .iter()
                    .find(|(key, _)| key == id)
                    .map(|(_, reason)| reason.as_str())
                    .unwrap_or("preserved"),
            )
        })
        .collect();
    Ok((next, rows, issues))
}
impl LocalEngine {
    pub fn preview_point_names(&self, r: NameRequest) -> LocalResult<NamePreview> {
        self.invalidate_previews();
        let current = self.configuration()?;
        if current.etag != r.expected_etag {
            return Err("draft_conflict".into());
        }
        let (next, rows, readiness) = candidate(&current.draft, &r)?;
        let hash = crate::domain::local_sample::digest(&crate::domain::local_sample::encode(&r)?);
        let token = id();
        let p = NamePreview {
            rows,
            can_confirm: readiness.is_empty(),
            unchanged: next == current.draft,
            readiness,
            input_digest: hash.clone(),
            preview_token: token.clone(),
            etag: current.etag,
        };
        *self.name_preview.lock().unwrap() = Some(CachedNames {
            input_digest: hash,
            token,
            candidate: next,
            preview: p.clone(),
            input: r,
            created: Instant::now(),
        });
        Ok(p)
    }
    pub fn confirm_point_names(&self, r: NameConfirmation) -> LocalResult<ConfigurationView> {
        let result = (|| {
            let cached = self
                .name_preview
                .lock()
                .unwrap()
                .take()
                .ok_or("name_preview_required")?;
            let hash = crate::domain::local_sample::digest(&crate::domain::local_sample::encode(
                &r.input,
            )?);
            if cached.created.elapsed().as_secs() >= 300
                || cached.token != r.preview_token
                || cached.input_digest != r.input_digest
                || hash != cached.input_digest
            {
                return Err("name_preview_conflict".into());
            }
            let current = self.configuration()?;
            if current.etag != r.input.expected_etag {
                return Err("draft_conflict".into());
            }
            if !cached.preview.can_confirm {
                return Err("point_name_blocked".into());
            }
            let (next, _, issues) = candidate(&current.draft, &cached.input)?;
            if !issues.is_empty() || next != cached.candidate {
                return Err("name_preview_conflict".into());
            }
            self.invalidate_previews();
            self.save_candidate(next, r.input.expected_etag)
        })();
        self.event(
            if result.is_ok() {
                "point_names_confirmed"
            } else {
                "point_names_rejected"
            },
            "configuration",
            if result.is_ok() {
                "committed"
            } else {
                result.as_ref().err().unwrap()
            },
        );
        result
    }
}

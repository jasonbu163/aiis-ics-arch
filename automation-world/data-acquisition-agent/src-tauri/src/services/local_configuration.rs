//! 本地配置用例：保存/导入两步确认与CAS；服务不构造SQL或从服务器任意路径读取。
use super::local_supervisor::LocalEngine;
use crate::{
    domain::{
        local_configuration::*,
        local_runtime::ConfigurationView,
        source_import::{Identification, ImportRequest},
    },
    infrastructure::{
        plc_layout,
        tia_source::{self, ImportPreview},
    },
};
impl LocalEngine {
    pub fn manual_point_available(&self) -> LocalResult<bool> {
        self.storage.call(true, |s| Ok(s.runtime_version()? == 4))
    }
    pub fn configuration(&self) -> LocalResult<ConfigurationView> {
        let view = self.storage.call(true, |s| s.configuration())?;
        Ok(self.with_runtime_state(view))
    }
    fn with_runtime_state(&self, mut view: ConfigurationView) -> ConfigurationView {
        view.loaded = self
            .loaded
            .lock()
            .unwrap()
            .as_ref()
            .map(|l| l.revision.clone());
        view.phase = if self.gate.lock().unwrap().closed {
            "activation_pending"
        } else {
            "loaded"
        }
        .into();
        view
    }
    pub fn save(&self, mut draft: Configuration, etag: String) -> LocalResult<ConfigurationView> {
        self.invalidate_previews();
        let previous = self.configuration()?;
        if previous.etag != etag {
            return Err("draft_conflict".into());
        }
        // 普通保存只能保留显示名，或清除随 PLC 明确删除的旧点映射。
        let mut allowed_names = previous.draft.point_display_names.clone();
        let mut allowed_manual = previous.draft.manual_point_ids.clone();
        for point in &previous.draft.points {
            if !draft.plcs.iter().any(|p| p.id == point.plc_id)
                && !draft.points.iter().any(|p| p.id == point.id)
            {
                allowed_names.remove(&point.id);
                draft.point_display_names.remove(&point.id);
                draft.point_legacy_display_names.remove(&point.id);
                draft.point_upload_decimal_places.remove(&point.id);
                allowed_manual.remove(&point.id);
                draft.manual_point_ids.remove(&point.id);
            }
        }
        draft.catalog_bindings.retain(|binding| {
            !previous.draft.dbs.iter().any(|db| {
                db.id == binding.local_db_id && !draft.plcs.iter().any(|plc| plc.id == db.plc_id)
            })
        });
        if draft.point_display_names != allowed_names {
            return Err("name_preview_required".into());
        }
        if draft.manual_point_ids != allowed_manual {
            return Err("manual_point_origin_invalid".into());
        }
        protect_derived(&previous.draft, &draft)?;
        for db in draft.dbs.iter_mut().filter(|d| d.v2()) {
            if previous
                .draft
                .dbs
                .iter()
                .any(|old| old.id == db.id && old.length != db.length)
            {
                if db.length > 65536 {
                    return Err("layout_db_length".into());
                }
                db.import_binding.as_mut().unwrap().reserved_length = Some(db.length);
            }
        }
        self.save_candidate(draft, etag)
    }

    pub fn add_manual_point(
        &self,
        db_id: String,
        name: String,
        data_type: String,
        byte_offset: u32,
        etag: String,
    ) -> LocalResult<ConfigurationView> {
        // Preserve the r1 validation order and the single-LREAL IPC contract.
        if self.configuration()?.etag != etag {
            return Err("draft_conflict".into());
        }
        if !self.manual_point_available()? {
            return Err("manual_point_runtime".into());
        }
        if data_type != "LREAL" {
            return Err("manual_point_type".into());
        }
        self.add_manual_points(
            db_id,
            vec![ManualPointRow {
                name,
                data_type,
                byte_offset,
                bit_offset: None,
            }],
            etag,
        )
        .map_err(|error| error.error_code)
    }

    pub fn add_manual_points(
        &self,
        db_id: String,
        rows: Vec<ManualPointRow>,
        etag: String,
    ) -> Result<ConfigurationView, ManualPointError> {
        let view = self.configuration()?;
        if view.etag != etag {
            return Err("draft_conflict".into());
        }
        if !self.manual_point_available()? {
            return Err("manual_point_runtime".into());
        }
        if rows.is_empty() {
            return Err("manual_point_empty".into());
        }
        let mut draft = view.draft;
        let db = draft
            .dbs
            .iter()
            .find(|db| db.id == db_id)
            .ok_or("db_missing")?;
        if draft
            .catalog_bindings
            .iter()
            .any(|binding| binding.local_db_id == db_id)
        {
            return Err("catalog_derived_conflict".into());
        }
        tia_source::verify_db(&draft, db)?;
        let plc_count = draft
            .points
            .iter()
            .filter(|point| point.plc_id == db.plc_id)
            .count();
        if rows.len() > 4096usize.saturating_sub(plc_count) {
            return Err("plc_limits".into());
        }
        let mut db = db.clone();
        let first = draft.points.len();
        for (index, row) in rows.into_iter().enumerate() {
            let row_number = index + 1;
            let width = manual_point_width(&row.data_type)
                .ok_or_else(|| ManualPointError::at("manual_point_type", row_number))?;
            if (row.data_type == "BOOL" && !row.bit_offset.is_some_and(|bit| bit <= 7))
                || (row.data_type != "BOOL" && row.bit_offset.is_some())
            {
                return Err(ManualPointError::at("address_invalid", row_number));
            }
            aiis_tia_import_core::validate_manual_name(&row.name)
                .map_err(|_| ManualPointError::at("point_name_invalid", row_number))?;
            let required = u64::from(row.byte_offset) + u64::from(width);
            if db.automatic_length() && required <= 65536 {
                db.length = db.length.max(required as u32);
            }
            if required > u64::from(db.length.min(65536)) {
                let mut error = ManualPointError::at("manual_point_range", row_number);
                error.required_length = Some(required);
                return Err(error);
            }
            if let Some((position, other)) = draft
                .points
                .iter()
                .enumerate()
                .find(|(_, point)| point.plc_id == db.plc_id && point.name == row.name)
            {
                let mut error = ManualPointError::at("point_name_conflict", row_number);
                error.conflict_name = Some(other.name.clone());
                error.conflict_row = (position >= first).then(|| position - first + 1);
                return Err(error);
            }
            let point_id = id();
            draft.points.push(Point {
                source_path: manual_point_path(&point_id),
                id: point_id.clone(),
                plc_id: db.plc_id.clone(),
                db_id: db_id.clone(),
                name: row.name,
                name_mode: Some(crate::domain::point_naming::NameMode::Manual),
                data_type: row.data_type,
                comment: String::new(),
                enabled: false,
                group_id: None,
                address: Some(Address {
                    offset: row.byte_offset,
                    bit: row.bit_offset,
                    confirmed: true,
                    origin: "manual".into(),
                    reason: "manual_point_creation".into(),
                }),
            });
            draft.manual_point_ids.insert(point_id);
        }
        draft.dbs.iter_mut().find(|d| d.id == db.id).unwrap().length = db.length;
        let plan = plc_layout::standard_layout(&db).ok();
        plc_layout::manual_occupancy(&draft, &db, plan.as_ref(), false).map_err(|error| {
            let mut result = ManualPointError::from(error.code);
            if let Some([(a, a_span), (b, b_span)]) = error.points {
                let position = |id| {
                    draft
                        .points
                        .iter()
                        .position(|point| point.id == id)
                        .unwrap()
                };
                let (a, b) = (position(a), position(b));
                let (row, other, span) = if a > b {
                    (a, b, b_span)
                } else {
                    (b, a, a_span)
                };
                result.row = (row >= first).then(|| row - first + 1);
                result.conflict_row = (other >= first).then(|| other - first + 1);
                result.conflict_name = Some(draft.points[other].name.clone());
                result.conflict_first_byte = Some(span.start / 8);
                result.conflict_last_byte = Some((span.end - 1) / 8);
                result.conflict_bit = (span.end - span.start == 1).then_some(span.start % 8);
            }
            result
        })?;
        let saved = self.save_candidate(draft, etag)?;
        self.invalidate_previews();
        Ok(saved)
    }

    pub(super) fn save_candidate(
        &self,
        mut draft: Configuration,
        etag: String,
    ) -> LocalResult<ConfigurationView> {
        let _mutation = self
            .configuration_mutation
            .lock()
            .map_err(|_| "configuration_busy")?;
        validate_point_settings(&draft)?;
        let previous = self.configuration()?;
        if previous.etag != etag {
            return Err("draft_conflict".into());
        }
        if !draft.manual_point_ids.is_empty() {
            plc_layout::validate_manual_points(
                &draft,
                self.storage.call(true, |s| s.runtime_version())?,
            )?;
        }
        protect_catalog_derived(&previous.draft, &draft)?;
        crate::domain::plc_catalog::verify_bindings(&draft)?;
        if draft.plcs.len() > 4
            || draft.points.len() > 16384
            || draft.dbs.len() > 128
            || draft.groups.len() > 32
            || draft.sources.len() > 128
        {
            return Err("configuration_limits".into());
        }
        for p in &mut draft.plcs {
            if p.id.is_empty() {
                p.id = id()
            }
            if let Ok(ip) = p.host.parse::<std::net::Ipv4Addr>() {
                p.host = ip.to_string()
            }
        }
        for d in &mut draft.dbs {
            if d.id.is_empty() {
                d.id = id()
            }
        }
        for p in &mut draft.points {
            if p.id.is_empty() {
                p.id = id()
            }
        }
        for g in &mut draft.groups {
            if g.id.is_empty() {
                g.id = id()
            }
        }
        let quota = draft.storage.quota_bytes;
        let cap = self.storage.call(true, move |s| s.capacity(quota))?;
        let encoded = crate::domain::local_sample::encode(&draft)?.len() as u64;
        if cap.config_bytes.saturating_mul(2) + encoded * 3 + 65536 > 64 * 1024 * 1024 {
            return Err("configuration_capacity".into());
        }
        let new_sources: std::collections::BTreeSet<_> = draft
            .catalog_bindings
            .iter()
            .filter(|b| {
                !previous
                    .draft
                    .catalog_bindings
                    .iter()
                    .any(|old| old.source_id == b.source_id)
            })
            .map(|b| b.source_id.clone())
            .collect();
        let loaded = self
            .loaded
            .lock()
            .unwrap()
            .as_ref()
            .map(|l| l.configuration.clone());
        let saved = self.storage.call(false, move |s| {
            for source_id in &new_sources {
                let source = draft
                    .sources
                    .iter()
                    .find(|s| &s.id == source_id)
                    .ok_or("catalog_source_invalid")?;
                s.ensure_catalog_new(source, &draft, loaded.as_ref())?;
            }
            s.save_draft(&draft, &etag)
        })?;
        self.event("draft_saved", "configuration", "committed");
        Ok(self.with_runtime_state(saved))
    }
    pub fn invalidate_previews(&self) {
        *self.import_preview.lock().unwrap() = None;
        *self.offset_preview.lock().unwrap() = None;
        *self.db_review.lock().unwrap() = None;
        *self.name_preview.lock().unwrap() = None;
        *self.catalog_preview.lock().unwrap() = None;
    }
    pub fn identify_sources(&self, r: &ImportRequest) -> LocalResult<Identification> {
        self.invalidate_previews();
        let view = self.configuration()?;
        if view.etag != r.expected_etag {
            return Err("draft_conflict".into());
        }
        tia_source::identify(&view.draft, r)
    }
    #[cfg(test)]
    pub fn import(
        &self,
        sources: Vec<SourceDocument>,
        etag: String,
        confirm: bool,
    ) -> LocalResult<ImportPreview> {
        self.import_selected(ImportRequest {
            sources,
            expected_etag: etag,
            confirm,
            stage: None,
            target_plc_id: None,
            mappings: vec![],
            preview_token: None,
            v2_type_sources: None,
            raw_proofs: vec![],
        })
    }
    pub fn import_selected(&self, r: ImportRequest) -> LocalResult<ImportPreview> {
        *self.db_review.lock().unwrap() = None;
        *self.name_preview.lock().unwrap() = None;
        let outcome = (|| -> LocalResult<ImportPreview> {
            if r.stage.is_none()
                && (!r.mappings.is_empty()
                    || r.target_plc_id.is_some()
                    || !r.raw_proofs.is_empty()
                    || r.preview_token.is_some())
            {
                return Err("invalid_request".into());
            }
            let stage = r
                .stage
                .as_deref()
                .unwrap_or(if r.confirm { "confirm" } else { "preview" });
            if !matches!(stage, "preview" | "confirm") || r.confirm != (stage == "confirm") {
                return Err("invalid_request".into());
            }
            let view = self.configuration()?;
            if view.etag != r.expected_etag {
                return Err("draft_conflict".into());
            }
            let mut input = r.clone();
            input.stage = None;
            input.confirm = false;
            input.preview_token = None;
            let hash =
                crate::domain::local_sample::digest(&crate::domain::local_sample::encode(&input)?);
            let mut preview = if r.confirm {
                let cached = self
                    .import_preview
                    .lock()
                    .unwrap()
                    .take()
                    .ok_or("import_preview_required")?;
                if cached.0 != r.expected_etag
                    || cached.1 != hash
                    || cached.3.elapsed() > std::time::Duration::from_secs(300)
                    || (r.stage.is_some() && cached.2.preview_token != r.preview_token)
                {
                    return Err("import_preview_conflict".into());
                }
                if !cached.2.can_confirm {
                    return Err("source_import_blocked".into());
                }
                cached.2
            } else {
                *self.import_preview.lock().unwrap() = None;
                let runtime_version = self.storage.call(true, |s| s.runtime_version())?;
                let mut p = if r.stage.is_some() {
                    tia_source::plan_for_runtime(&view.draft, &r, runtime_version)?
                } else {
                    tia_source::legacy_import_for_runtime(
                        &view.draft,
                        r.sources.clone(),
                        runtime_version,
                    )?
                };
                p.preview_token = Some(id());
                p.input_digest = hash.clone();
                p.etag = r.expected_etag.clone();
                *self.import_preview.lock().unwrap() = Some((
                    r.expected_etag.clone(),
                    hash,
                    p.clone(),
                    std::time::Instant::now(),
                ));
                p
            };
            if r.confirm {
                // Cached candidate is immutable and server-generated. SQL rechecks CAS/archives atomically.
                let saved = self.save_candidate(preview.configuration.clone(), r.expected_etag)?;
                preview.configuration = saved.draft;
                preview.etag = saved.etag;
                *self.offset_preview.lock().unwrap() = None;
                self.event(
                    "sources_imported",
                    "configuration",
                    if preview.unchanged {
                        "unchanged"
                    } else {
                        "committed"
                    },
                );
            }
            Ok(preview)
        })();
        if outcome.is_err() {
            let code = outcome
                .as_ref()
                .err()
                .unwrap()
                .split(':')
                .next()
                .unwrap_or("source_import_failed");
            let resource =
                serde_json::json!({"resource":"configuration","error_code":code}).to_string();
            self.event("source_import_rejected", &resource, "rejected");
        }
        outcome
    }
    pub fn offsets_at(
        &self,
        db: String,
        etag: Option<String>,
    ) -> LocalResult<Vec<plc_layout::OffsetChange>> {
        *self.db_review.lock().unwrap() = None;
        *self.name_preview.lock().unwrap() = None;
        *self.offset_preview.lock().unwrap() = None;
        let c = self.configuration()?;
        if etag.as_ref().map(|e| e != &c.etag).unwrap_or(false) {
            return Err("draft_conflict".into());
        }
        let changes = plc_layout::preview(&c.draft, &db)?;
        let digest = changes
            .first()
            .map(|x| x.layout_digest.clone())
            .ok_or("incomplete_source")?;
        *self.offset_preview.lock().unwrap() =
            Some((c.etag, db, digest, std::time::Instant::now()));
        Ok(changes)
    }
    pub fn confirm_offsets_at(
        &self,
        db: String,
        points: Vec<String>,
        etag: String,
        digest: Option<String>,
    ) -> LocalResult<ConfigurationView> {
        let result = (|| -> LocalResult<ConfigurationView> {
            let cached = self
                .offset_preview
                .lock()
                .unwrap()
                .take()
                .ok_or("offset_preview_required")?;
            let mut c = self.configuration()?;
            if c.etag != etag {
                return Err("draft_conflict".into());
            }
            if cached.0 != etag
                || cached.1 != db
                || cached.3.elapsed() > std::time::Duration::from_secs(300)
                || digest.as_ref().map(|d| d != &cached.2).unwrap_or(false)
            {
                return Err("offset_preview_conflict".into());
            }
            let check = plc_layout::preview(&c.draft, &db)?;
            if check.first().map(|v| v.layout_digest.as_str()) != Some(cached.2.as_str()) {
                return Err("offset_preview_conflict".into());
            }
            plc_layout::confirm(&mut c.draft, &db, &points)?;
            self.invalidate_previews();
            self.save_candidate(c.draft, etag)
        })();
        self.event(
            if result.is_ok() {
                "offsets_confirmed"
            } else {
                "offsets_rejected"
            },
            &db,
            if result.is_ok() {
                "committed"
            } else {
                result.as_ref().err().unwrap()
            },
        );
        result
    }
}

/// 已绑定的目录只允许编辑本地 comment、分组和启用；整台删除仍走既有草稿流程。
fn protect_catalog_derived(old: &Configuration, new: &Configuration) -> LocalResult<()> {
    for binding in &old.catalog_bindings {
        let db = old
            .dbs
            .iter()
            .find(|d| d.id == binding.local_db_id)
            .ok_or("catalog_binding_invalid")?;
        if !new.plcs.iter().any(|p| p.id == db.plc_id) {
            continue;
        }
        if !new.catalog_bindings.iter().any(|b| b == binding)
            || !new.dbs.iter().any(|d| d == db)
            || old.sources.iter().find(|s| s.id == binding.source_id)
                != new.sources.iter().find(|s| s.id == binding.source_id)
            || old
                .dbs
                .iter()
                .filter(|d| d.plc_id == db.plc_id)
                .map(|d| &d.id)
                .collect::<std::collections::BTreeSet<_>>()
                != new
                    .dbs
                    .iter()
                    .filter(|d| d.plc_id == db.plc_id)
                    .map(|d| &d.id)
                    .collect()
        {
            return Err("catalog_derived_conflict".into());
        }
        for original in old.points.iter().filter(|p| p.db_id == db.id) {
            let point = new
                .points
                .iter()
                .find(|p| p.id == original.id)
                .ok_or("catalog_derived_conflict")?;
            let mut allowed = original.clone();
            allowed.comment = point.comment.clone();
            allowed.enabled = point.enabled;
            allowed.group_id = point.group_id.clone();
            if *point != allowed
                || old.point_legacy_display_names.get(&point.id)
                    != new.point_legacy_display_names.get(&point.id)
            {
                return Err("catalog_derived_conflict".into());
            }
        }
    }
    Ok(())
}

// Only this service's parsed import preview can create or replace source-derived identity/structure.
// Public save edits user fields; it cannot turn an incomplete YAML or altered tree into proof.
fn protect_derived(old: &Configuration, new: &Configuration) -> LocalResult<()> {
    let kept = |plc: &str| new.plcs.iter().any(|p| p.id == plc);
    for src in &new.sources {
        if !old.sources.iter().any(|s| s == src) {
            return Err("source_import_required".into());
        }
    }
    for src in &old.sources {
        if kept(&src.plc_id) && !new.sources.iter().any(|s| s.id == src.id) {
            return Err("source_import_required".into());
        }
    }
    for db in &new.dbs {
        let original = old
            .dbs
            .iter()
            .find(|d| d.id == db.id)
            .ok_or("source_import_required")?;
        if db.v2() && db.length < original.length {
            return Err("layout_db_length".into());
        }
        let mut candidate = db.clone();
        candidate.length = original.length;
        if &candidate != original {
            return Err("source_derived_conflict".into());
        }
    }
    for db in &old.dbs {
        if kept(&db.plc_id) && !new.dbs.iter().any(|d| d.id == db.id) {
            return Err("source_import_required".into());
        }
    }
    for point in &new.points {
        let original = old
            .points
            .iter()
            .find(|p| p.id == point.id)
            .ok_or("source_import_required")?;
        if point.name_mode != original.name_mode || point.name != original.name {
            return Err("name_preview_required".into());
        }
        if point.address != original.address
            && new.dbs.iter().any(|db| db.id == point.db_id && db.v2())
        {
            return Err("name_preview_required".into());
        }
        if point.address != original.address
            && matches!(
                point.name_mode,
                Some(crate::domain::point_naming::NameMode::Pending)
                    | Some(crate::domain::point_naming::NameMode::AutoAddress)
            )
        {
            return Err("name_preview_required".into());
        }
        if point.plc_id != original.plc_id
            || point.db_id != original.db_id
            || point.source_path != original.source_path
            || point.data_type != original.data_type
        {
            return Err("source_derived_conflict".into());
        }
    }
    for point in &old.points {
        if kept(&point.plc_id) && !new.points.iter().any(|p| p.id == point.id) {
            return Err("source_import_required".into());
        }
    }
    Ok(())
}

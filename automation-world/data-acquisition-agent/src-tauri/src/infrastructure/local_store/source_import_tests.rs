//! DAA-005自有tmp真实SQLite/LocalEngine验证：CAS、原子回滚、旧JSON/历史保全及物理归档去重。
use super::*;
use crate::{
    config::local_bootstrap::Bootstrap,
    domain::{
        local_configuration::*, local_sample::*, source_import::*, yaml_migration::MigrationPaths,
    },
    infrastructure::{plc_layout, tia_source},
    services::local_supervisor::LocalEngine,
};
use rusqlite::OptionalExtension;
use serde_json::{json, Value};
use std::collections::BTreeMap;
const MULTI: &str = include_str!("../../../tests/fixtures/source-import-multi-db/multi.db");
const TYPES: &str = include_str!("../../../tests/fixtures/source-import-multi-db/types.udt");
pub(super) fn profile(label: &str) -> PathBuf {
    let p = std::env::temp_dir()
        .canonicalize()
        .unwrap()
        .join(format!("daa005-test-{label}-{}", id()));
    std::fs::create_dir_all(&p).unwrap();
    println!("{}", json!({"event":"daa005_test_profile","path":p}));
    p
}
fn plc(n: u8) -> Plc {
    Plc {
        id: id(),
        name: format!("Synthetic {n}"),
        enabled: false,
        host: format!("127.0.0.{n}"),
        port: 102,
        rack: 0,
        slot: 1,
        connect_timeout_ms: 1000,
        io_timeout_ms: 500,
        deadline_ms: 5000,
    }
}
pub(super) fn engine(p: &Path) -> Arc<LocalEngine> {
    LocalEngine::open(Bootstrap {
        mode: "local_sqlite".into(),
        profile: p.into(),
        read_allowed: false,
        validation: false,
        migration: None,
        ignored_keys: vec![],
        fixture: None,
    })
    .unwrap()
}
pub(super) fn req(c: &Configuration, etag: &str, docs: &[(&str, &str)]) -> ImportRequest {
    let sources: Vec<_> = docs
        .iter()
        .map(|(name, body)| SourceDocument {
            id: String::new(),
            name: (*name).into(),
            content: (*body).into(),
            sha256: digest(body),
            plc_id: c.plcs[0].id.clone(),
            db_number: None,
            diagnostics: vec![],
            lineage_id: None,
        })
        .collect();
    let mut r = ImportRequest {
        v2_type_sources: None,
        raw_proofs: sources
            .iter()
            .map(|s| RawProof {
                sha256: s.sha256.clone(),
                bytes: s.content.len(),
            })
            .collect(),
        sources,
        expected_etag: etag.into(),
        confirm: false,
        stage: Some("preview".into()),
        target_plc_id: Some(c.plcs[0].id.clone()),
        mappings: vec![],
        preview_token: None,
    };
    r.mappings = tia_source::identify(c, &r)
        .unwrap()
        .blocks
        .into_iter()
        .filter(|b| b.block_key.kind == "DATA_BLOCK")
        .enumerate()
        .map(|(n, b)| BlockMapping {
            source_index: b.source_index,
            block_key: b.block_key,
            selected: true,
            db_number: Some(b.suggested_db_number.unwrap_or(501 + n as u16)),
            target_id: b.target_id,
        })
        .collect();
    r
}
pub(super) fn confirm(e: &LocalEngine, mut r: ImportRequest) -> ImportPreview {
    let p = e.import_selected(r.clone()).unwrap();
    assert!(p.can_confirm, "{:?}", p.issues);
    r.confirm = true;
    r.stage = Some("confirm".into());
    r.preview_token = p.preview_token.clone();
    let result = e.import_selected(r).unwrap();
    assert_eq!(result.configuration, p.configuration);
    result
}
pub(super) fn dump(conn: &Connection, tables: &[&str]) -> Value {
    let mut result = serde_json::Map::new();
    for table in tables {
        let mut stmt = conn
            .prepare(&format!("SELECT * FROM {table} ORDER BY rowid"))
            .unwrap();
        let n = stmt.column_count();
        let rows = stmt
            .query_map([], |row| {
                Ok((0..n)
                    .map(|i| match row.get_ref(i).unwrap() {
                        rusqlite::types::ValueRef::Null => Value::Null,
                        rusqlite::types::ValueRef::Integer(v) => json!(v),
                        rusqlite::types::ValueRef::Real(v) => json!(v),
                        rusqlite::types::ValueRef::Text(v) | rusqlite::types::ValueRef::Blob(v) => {
                            json!(String::from_utf8_lossy(v))
                        }
                    })
                    .collect::<Vec<_>>())
            })
            .unwrap()
            .collect::<Result<Vec<_>, _>>()
            .unwrap();
        result.insert((*table).into(), json!(rows));
    }
    Value::Object(result)
}
pub(super) fn protected(s: &Stores) -> Value {
    json!({"config":dump(&s.config,&["schema_migrations","instance_metadata","configuration_revisions","active_selection","activation_intents"]),"runtime":dump(&s.runtime,&["schema_migrations","runtime_metadata","plc_sources","configuration_contexts","activation_journal","collection_cycles","samples","sample_delivery","sample_references"]),"receipt":s.config.query_row("SELECT content FROM source_documents WHERE substr(name,1,25)='__daa_yaml_migration_v1__'",[],|r|r.get::<_,String>(0)).optional().unwrap()})
}
#[test]
fn engine_identify_preview_cas_token_subset_and_reload() {
    let p = profile("engine");
    let e = engine(&p);
    let v = e.configuration().unwrap();
    let mut c = v.draft;
    c.plcs = vec![plc(1), plc(2)];
    let v = e.save(c, v.etag).unwrap();
    let mut r = req(
        &v.draft,
        &v.etag,
        &[("multi.db", MULTI), ("types.udt", TYPES)],
    );
    r.mappings[5].selected = false;
    let before = e
        .storage
        .call(true, |s| {
            Ok((
                dump(&s.config, &["configuration_draft", "source_documents"]),
                protected(s),
            ))
        })
        .unwrap();
    let mut identify = r.clone();
    identify.stage = Some("identify".into());
    assert_eq!(e.identify_sources(&identify).unwrap().db_count, 6);
    let preview = e.import_selected(r.clone()).unwrap();
    assert!(preview.can_confirm);
    assert_eq!(e.configuration().unwrap().etag, v.etag);
    let after = e
        .storage
        .call(true, |s| {
            Ok((
                dump(&s.config, &["configuration_draft", "source_documents"]),
                protected(s),
            ))
        })
        .unwrap();
    assert_eq!(before, after);
    let mut forged = r.clone();
    forged.confirm = true;
    forged.stage = Some("confirm".into());
    forged.preview_token = Some(id());
    assert!(e.import_selected(forged).is_err());
    assert_eq!(e.configuration().unwrap().etag, v.etag);
    let preview = e.import_selected(r.clone()).unwrap();
    let mut tampered = r.clone();
    tampered.confirm = true;
    tampered.stage = Some("confirm".into());
    tampered.preview_token = preview.preview_token;
    tampered.mappings[0].db_number = Some(600);
    assert!(e.import_selected(tampered).is_err());
    let old = e.import_selected(r.clone()).unwrap();
    e.import_preview.lock().unwrap().as_mut().unwrap().3 =
        std::time::Instant::now() - Duration::from_secs(301);
    let mut expired = r.clone();
    expired.confirm = true;
    expired.stage = Some("confirm".into());
    expired.preview_token = old.preview_token;
    assert!(e.import_selected(expired).is_err());
    let mut invalid = r.clone();
    invalid.mappings[1].db_number = invalid.mappings[0].db_number;
    let blocked = e.import_selected(invalid.clone()).unwrap();
    assert!(!blocked.can_confirm);
    invalid.confirm = true;
    invalid.stage = Some("confirm".into());
    invalid.preview_token = blocked.preview_token;
    assert!(e.import_selected(invalid).is_err());
    assert_eq!(e.configuration().unwrap().etag, v.etag);
    let cached = e.import_selected(r.clone()).unwrap();
    let mut downgraded = r.clone();
    downgraded.stage = None;
    downgraded.confirm = true;
    assert!(e.import_selected(downgraded).is_err());
    crate::commands::local_acquisition::dispatch(e.clone(), "daa_get_configuration", json!({}))
        .unwrap();
    let mut reloaded = r.clone();
    reloaded.confirm = true;
    reloaded.stage = Some("confirm".into());
    reloaded.preview_token = cached.preview_token;
    assert!(e.import_selected(reloaded).is_err());
    let committed = confirm(&e, r.clone());
    assert_eq!(committed.configuration.dbs.len(), 5);
    let v = e.configuration().unwrap();
    assert_eq!(v.draft, committed.configuration);
    assert!(v.active.is_none());
    assert!(!e.bootstrap.read_allowed);
    let mut repeat = req(
        &v.draft,
        &v.etag,
        &[("multi.db", MULTI), ("types.udt", TYPES)],
    );
    for m in &mut repeat.mappings {
        m.selected = m.block_key.name != "Zeta";
    }
    let unchanged = confirm(&e, repeat);
    assert!(unchanged.unchanged);
    assert_eq!(unchanged.etag, v.etag);
    r.expected_etag = String::from("stale");
    assert!(e.import_selected(r).is_err());
    e.shutdown();
    drop(e);
    let reopened = engine(&p);
    let again = reopened.configuration().unwrap();
    assert_eq!(again.etag, v.etag);
    assert_eq!(again.draft, v.draft);
    reopened.shutdown();
    std::fs::write(
        p.join("evidence.json"),
        serde_json::to_vec_pretty(
            &json!({"before":before,"after":after,"etag":v.etag,"configuration":v.draft}),
        )
        .unwrap(),
    )
    .unwrap();
}
#[test]
fn store_rollback_and_same_bytes_two_plcs_distinct_names() {
    let p = profile("archive");
    let mut s = Stores::open(&p.join("local-acquisition-v1")).unwrap();
    let mut c = Configuration::default();
    c.plcs = vec![plc(1), plc(2)];
    let etag = s.configuration().unwrap().etag;
    let v = s.save_draft(&c, &etag).unwrap();
    let r = req(&c, &v.etag, &[("multi.db", MULTI), ("types.udt", TYPES)]);
    let p1 = tia_source::plan(&c, &r).unwrap();
    assert!(p1.can_confirm);
    let before = dump(&s.config, &["configuration_draft", "source_documents"]);
    s.config.execute_batch("CREATE TEMP TRIGGER daa005_fail BEFORE INSERT ON source_documents WHEN NEW.name='types.udt' BEGIN SELECT RAISE(ABORT,'owned test rollback'); END;").unwrap();
    assert!(s.save_draft(&p1.configuration, &v.etag).is_err());
    assert_eq!(
        before,
        dump(&s.config, &["configuration_draft", "source_documents"])
    );
    s.config.execute_batch("DROP TRIGGER daa005_fail").unwrap();
    let v = s.save_draft(&p1.configuration, &v.etag).unwrap();
    let archive = dump(&s.config, &["source_documents"]);
    let mut swapped = v.draft.clone();
    swapped.plcs.swap(0, 1);
    let r = req(
        &swapped,
        &v.etag,
        &[("other-name.db", MULTI), ("other-types.udt", TYPES)],
    );
    let p2 = tia_source::plan(&v.draft, &r).unwrap();
    assert!(p2.can_confirm, "{:?}", p2.issues);
    assert_eq!(p2.configuration.dbs.len(), 12);
    assert_eq!(p2.configuration.sources.len(), 4);
    let v2 = s.save_draft(&p2.configuration, &v.etag).unwrap();
    assert_eq!(archive, dump(&s.config, &["source_documents"]));
    assert!(validate(&v2.draft).iter().all(|i| i.code != "db_invalid"));
    let mut forged = v2.draft.clone();
    forged.sources[0].content.push(' ');
    forged.sources[0].sha256 = digest(&forged.sources[0].content);
    assert!(s.save_draft(&forged, &v2.etag).is_err());
    let original = s
        .config
        .query_row("SELECT content FROM source_documents LIMIT 1", [], |r| {
            r.get::<_, String>(0)
        })
        .unwrap();
    s.config
        .execute(
            "UPDATE source_documents SET content='owned conflict' WHERE content=?1",
            [&original],
        )
        .unwrap();
    let mut changed = v2.draft.clone();
    changed.storage.retention_days = 8;
    assert!(s.save_draft(&changed, &v2.etag).is_err());
    assert_eq!(s.configuration().unwrap().etag, v2.etag);
    s.config
        .execute(
            "UPDATE source_documents SET content=?1 WHERE content='owned conflict'",
            [original],
        )
        .unwrap();
    assert_eq!(archive, dump(&s.config, &["source_documents"]));
    s.clean_exit().unwrap();
}
pub(super) fn old_seed(s: &mut Stores, p: &Path) -> Configuration {
    let points = p.join("empty-points.yaml");
    let policy = p.join("empty-policy.yaml");
    std::fs::write(&points, "# owned empty\n").unwrap();
    std::fs::write(&policy, "# owned empty\n").unwrap();
    let paths = MigrationPaths {
        points,
        policy,
        points_origin: "owned".into(),
        policy_origin: "owned".into(),
    };
    let migration = crate::services::local_yaml_migration::startup(s, Some(&paths));
    assert_eq!(migration.status, "skipped_empty");
    let mut c = Configuration::default();
    c.plcs = vec![plc(1), plc(2)];
    let text="DATA_BLOCK \"Old\" { S7_Optimized_Access := 'FALSE' } VAR value: WORD; END_VAR BEGIN END_DATA_BLOCK";
    let r = req(&c, "", &[("old.db", text)]);
    c = tia_source::plan(&c, &r).unwrap().configuration;
    c.dbs[0].import_binding = None;
    c.sources[0].lineage_id = None;
    c.sources[0].db_number = Some(501);
    c.groups.push(Group {
        upload_contract: None,
        id: id(),
        plc_id: c.plcs[0].id.clone(),
        name: "Seed only".into(),
        enabled: true,
        interval_ms: 500,
    });
    c.plcs[0].enabled = true;
    let xs = plc_layout::preview(&c, &c.dbs[0].id).unwrap();
    let db = c.dbs[0].id.clone();
    plc_layout::confirm(
        &mut c,
        &db,
        &xs.iter().map(|x| x.point_id.clone()).collect::<Vec<_>>(),
    )
    .unwrap();
    c.points[0].enabled = true;
    c.points[0].group_id = Some(c.groups[0].id.clone());
    c.points[0].name = "User value".into();
    c.points[0].name_mode = None;
    c.points[0].address.as_mut().unwrap().origin = "manual".into();
    c.points[0].address.as_mut().unwrap().reason = "Seed manual review".into();
    let v = s.configuration().unwrap();
    let v = s.save_draft(&c, &v.etag).unwrap();
    let (token, revision) = s.prepare_activation(&v.etag, None, false).unwrap();
    s.prepare_context(&token, &revision).unwrap();
    s.select_active(&token, &revision).unwrap();
    s.finish_activation(&token).unwrap();
    for round in 0..2 {
        let points = BTreeMap::from([(
            501,
            BTreeMap::from([(
                c.points[0].id.clone(),
                PointFact {
                    definition: c.points[0].clone(),
                    value: json!(round),
                    observed_at: now(),
                    quality: "good".into(),
                    reason: None,
                },
            )]),
        )]);
        let out = s
            .commit_cycle(CycleInput {
                plc_id: c.plcs[0].id.clone(),
                group_id: c.groups[0].id.clone(),
                revision: revision.clone(),
                started_at: now(),
                finished_at: now(),
                origin: "daa005-owned-seed".into(),
                points,
                reads: vec![],
            })
            .unwrap();
        if round == 1 {
            s.runtime.execute("UPDATE sample_delivery SET state='acknowledged' WHERE sample_id IN (SELECT id FROM samples WHERE cycle_id=?1)",[out["cycleId"].as_str().unwrap()]).unwrap();
            s.runtime.execute("INSERT INTO sample_references SELECT id,'daa005-owned-ref' FROM samples WHERE cycle_id=?1",[out["cycleId"].as_str().unwrap()]).unwrap();
        }
    }
    c
}
#[test]
fn old_v1_raw_decode_history_receipt_and_unselected_protected() {
    let mut s = super::delivery_tests::legacy(2);
    let p = s.dir.parent().unwrap().to_path_buf();
    let old = old_seed(&mut s, &p);
    let payload: String = s
        .config
        .query_row("SELECT payload FROM configuration_draft", [], |r| r.get(0))
        .unwrap();
    assert!(!payload.contains("importBinding"));
    assert!(!payload.contains("lineageId"));
    let v = s.configuration().unwrap();
    assert_eq!(
        payload,
        s.config
            .query_row("SELECT payload FROM configuration_draft", [], |r| r
                .get::<_, String>(0))
            .unwrap()
    );
    let before = protected(&s);
    let archives = dump(&s.config, &["source_documents"]);
    let schema = dump(&s.config, &["sqlite_master"]);
    // New DB import touches only draft/new sources and keeps all old source/point/active/history bytes.
    let r = req(
        &v.draft,
        &v.etag,
        &[("multi.db", MULTI), ("types.udt", TYPES)],
    );
    let mut r = r;
    for m in &mut r.mappings {
        m.db_number = m.db_number.map(|n| n + 1000);
    }
    let plan = tia_source::plan(&v.draft, &r).unwrap();
    assert!(plan.can_confirm);
    let v2 = s.save_draft(&plan.configuration, &v.etag).unwrap();
    assert_eq!(before, protected(&s));
    assert_eq!(schema, dump(&s.config, &["sqlite_master"]));
    assert!(v2.draft.points.contains(&old.points[0]));
    assert!(v2.draft.dbs.contains(&old.dbs[0]));
    assert!(v2.draft.sources.contains(&old.sources[0]));
    for conn in [&s.config, &s.runtime] {
        assert_eq!(
            conn.query_row("PRAGMA user_version", [], |r| r.get::<_, u32>(0))
                .unwrap(),
            2
        );
    }
    let before_engine = protected(&s);
    let etag = v2.etag.clone();
    s.clean_exit().unwrap();
    drop(s);
    let e = engine(&p);
    let v = e.configuration().unwrap();
    assert_eq!(v.etag, etag);
    let mut forged = v.draft.clone();
    forged.dbs[0].import_binding = Some(ImportBinding {
        block_key: BlockKey {
            kind: "DATA_BLOCK".into(),
            name: "Forged".into(),
        },
        lineage_id: id(),
        reserved_length: None,
        v2_types: None,
        udt_source_ids: vec![],
    });
    assert!(e.save(forged, v.etag.clone()).is_err());
    let got = e.storage.call(true, |s| Ok(protected(s))).unwrap();
    assert_eq!(before_engine, got);
    std::fs::write(p.join("protected-evidence.json"),serde_json::to_vec_pretty(&json!({"before":before,"after":got,"oldArchives":archives,"etag":etag,"schema":schema})).unwrap()).unwrap();
    e.shutdown();
}
#[test]
fn offset_preview_confirm_reload_cas_and_manual_guard() {
    let p = profile("offset-engine");
    let e = engine(&p);
    let mut v = e.configuration().unwrap();
    v.draft.plcs.push(plc(1));
    let v = e.save(v.draft, v.etag).unwrap();
    let layout = include_str!("../../../tests/fixtures/source-import-multi-db/layout.db");
    let r = req(&v.draft, &v.etag, &[("layout.db", layout)]);
    confirm(&e, r);
    let v = e.configuration().unwrap();
    let db = v
        .draft
        .dbs
        .iter()
        .find(|d| d.name == "Arrays")
        .unwrap()
        .id
        .clone();
    let before = v.clone();
    let xs = e.offsets_at(db.clone(), Some(v.etag.clone())).unwrap();
    assert_eq!(e.configuration().unwrap().draft, before.draft);
    let digest = xs[0].layout_digest.clone();
    let ids = xs.iter().map(|x| x.point_id.clone()).collect();
    let v = e
        .confirm_offsets_at(db.clone(), ids, v.etag, Some(digest))
        .unwrap();
    assert_eq!(v.draft.dbs.iter().find(|d| d.id == db).unwrap().length, 34);
    assert!(v.draft.points.iter().filter(|p| p.db_id == db).all(|p| p
        .address
        .as_ref()
        .unwrap()
        .confirmed));
    let xs = e.offsets_at(db.clone(), Some(v.etag.clone())).unwrap();
    let mut edit = v.draft.clone();
    let point = edit
        .points
        .iter_mut()
        .find(|p| p.id == xs[0].point_id)
        .unwrap();
    point.address = Some(Address {
        offset: 200,
        bit: None,
        confirmed: false,
        origin: "manual".into(),
        reason: "Keep manual".into(),
    });
    let saved = e.save(edit, v.etag).unwrap();
    assert!(e
        .confirm_offsets_at(
            db.clone(),
            vec![xs[0].point_id.clone()],
            saved.etag.clone(),
            Some(xs[0].layout_digest.clone())
        )
        .is_err());
    let xs = e.offsets_at(db.clone(), Some(saved.etag.clone())).unwrap();
    assert!(e
        .confirm_offsets_at(
            db.clone(),
            vec![xs[0].point_id.clone()],
            saved.etag.clone(),
            Some(xs[0].layout_digest.clone())
        )
        .is_err());
    assert_eq!(e.configuration().unwrap().draft, saved.draft);
    e.shutdown();
}

const MANUAL_DB: &str = include_str!("../../../tests/fixtures/source-import-minimal/minimal.db");
const MANUAL_UDT: &str = include_str!("../../../tests/fixtures/source-import-minimal/minimal.udt");

fn manual_source_import(
    view: &crate::domain::local_runtime::ConfigurationView,
    udt: &str,
) -> ImportRequest {
    let mut input = req(
        &view.draft,
        &view.etag,
        &[("minimal.db", MANUAL_DB), ("minimal.udt", udt)],
    );
    input.mappings[0].db_number = Some(21);
    input
}

pub(super) fn manual_source_db(
    e: &LocalEngine,
    udt: &str,
) -> crate::domain::local_runtime::ConfigurationView {
    let mut initial = e.configuration().unwrap();
    initial.draft.plcs.push(plc(1));
    let v = e.save(initial.draft, initial.etag).unwrap();
    confirm(e, manual_source_import(&v, udt));
    let v = e.configuration().unwrap();
    let db = v.draft.dbs[0].id.clone();
    let offsets = e.offsets_at(db.clone(), Some(v.etag.clone())).unwrap();
    e.confirm_offsets_at(
        db,
        offsets.iter().map(|row| row.point_id.clone()).collect(),
        v.etag,
        Some(offsets[0].layout_digest.clone()),
    )
    .unwrap()
}

#[test]
fn manual_point_compatible_import_preserves_archive_length_and_layout() {
    let root = profile("daa020-compatible");
    let e = engine(&root);
    let mut v = manual_source_db(&e, MANUAL_UDT);
    assert_eq!(v.draft.dbs[0].length, 8);
    assert!(!serde_json::to_value(&v.draft)
        .unwrap()
        .as_object()
        .unwrap()
        .contains_key("manualPointIds"));
    let db = v.draft.dbs[0].id.clone();
    v.draft.dbs[0].length = 16;
    let v = e.save(v.draft, v.etag).unwrap();
    let v = e
        .add_manual_point(db.clone(), "Lreal_Demo".into(), "LREAL".into(), 8, v.etag)
        .unwrap();
    let manual = v.draft.points.last().unwrap().clone();
    let old_ids: Vec<_> = v.draft.points.iter().map(|p| p.id.clone()).collect();
    let offsets = e.offsets_at(db.clone(), Some(v.etag.clone())).unwrap();
    assert_eq!(offsets.len(), 3);
    assert!(offsets
        .iter()
        .all(|row| row.point_id != manual.id && row.db_length == 8));
    let v = e
        .confirm_offsets_at(
            db.clone(),
            offsets.iter().map(|row| row.point_id.clone()).collect(),
            v.etag,
            Some(offsets[0].layout_digest.clone()),
        )
        .unwrap();
    assert_eq!(v.draft.dbs[0].length, 16);

    // Existing manual address confirmation remains an imported point, with its original identity.
    let mut draft = v.draft;
    let source_address = draft.points[0].address.as_mut().unwrap();
    source_address.origin = "manual".into();
    source_address.reason = "verified original BOOL address".into();
    let v = e.save(draft, v.etag).unwrap();
    let original = v.draft.points[0].clone();
    let archived = e
        .storage
        .call(true, |s| Ok(dump(&s.config, &["source_documents"])))
        .unwrap();
    let compatible = MANUAL_UDT.replace("count : Int;", "count : Int; // compatible comment");
    let input = manual_source_import(&v, &compatible);
    let result = confirm(&e, input);
    let c = result.configuration;
    assert_eq!(c.dbs[0].length, 16);
    assert_eq!(
        c.points.iter().map(|p| p.id.clone()).collect::<Vec<_>>(),
        old_ids
    );
    assert_eq!(c.points[0], original);
    assert_eq!(c.points.last().unwrap(), &manual);
    assert_eq!(c.manual_point_ids, [manual.id.clone()].into());
    assert!(tia_source::verify_db(&c, &c.dbs[0]).is_ok());
    assert!(c
        .sources
        .iter()
        .all(|source| digest(&source.content) == source.sha256));
    let after = e
        .storage
        .call(true, |s| Ok(dump(&s.config, &["source_documents"])))
        .unwrap();
    assert!(archived["source_documents"]
        .as_array()
        .unwrap()
        .iter()
        .all(|row| after["source_documents"].as_array().unwrap().contains(row)));

    for (updated, expected) in [
        (
            MANUAL_UDT.replace("END_STRUCT", " late : Bool;\nEND_STRUCT"),
            "manual_point_overlap",
        ),
        (
            MANUAL_UDT.replace(" count : Int;", ""),
            "leaf_removal_blocked",
        ),
    ] {
        let v = e.configuration().unwrap();
        let mut input = manual_source_import(&v, &updated);
        let plan = e.import_selected(input.clone()).unwrap();
        assert!(
            !plan.can_confirm && plan.issues.iter().any(|i| i.code == expected),
            "{:?}",
            plan.issues
        );
        assert_eq!(plan.configuration, v.draft);
        input.confirm = true;
        input.stage = Some("confirm".into());
        input.preview_token = plan.preview_token;
        assert_eq!(
            e.import_selected(input).err().as_deref(),
            Some("source_import_blocked")
        );
        assert_eq!(e.configuration().unwrap().etag, v.etag);
    }
    e.shutdown();
}

#[test]
fn manual_point_preview_rejects_proposed_addresses_even_when_current_addresses_are_disjoint() {
    let root = profile("daa020-layout-proposal");
    let e = engine(&root);
    let extended = MANUAL_UDT.replace("END_STRUCT", " late : Bool;\nEND_STRUCT");
    let mut v = manual_source_db(&e, &extended);
    v.draft.dbs[0].length = 18;
    let db_id = v.draft.dbs[0].id.clone();
    let late = v
        .draft
        .points
        .iter_mut()
        .find(|p| p.source_path == "payload.late")
        .unwrap();
    let late_id = late.id.clone();
    let addr = late.address.as_mut().unwrap();
    addr.offset = 16;
    addr.origin = "manual".into();
    addr.reason = "actual BOOL moved to byte 16".into();
    let mut v = e.save(v.draft, v.etag).unwrap();
    let before = v.etag.clone();
    let late = v.draft.points.iter_mut().find(|p| p.id == late_id).unwrap();
    late.address.as_mut().unwrap().confirmed = false;
    let unconfirmed = e.save(v.draft, v.etag).unwrap();
    assert_ne!(unconfirmed.etag, before);
    assert!(
        matches!(e.add_manual_point(db_id.clone(), "Lreal_Demo".into(), "LREAL".into(), 8, unconfirmed.etag.clone()), Err(code) if code == "manual_point_overlap")
    );
    let mut v = e.configuration().unwrap();
    v.draft
        .points
        .iter_mut()
        .find(|p| p.id == late_id)
        .unwrap()
        .address
        .as_mut()
        .unwrap()
        .confirmed = true;
    let v = e.save(v.draft, v.etag).unwrap();
    let saved = e
        .add_manual_point(
            db_id.clone(),
            "Lreal_Demo".into(),
            "LREAL".into(),
            8,
            v.etag,
        )
        .unwrap();
    assert!(
        matches!(e.offsets_at(db_id.clone(), Some(saved.etag.clone())), Err(code) if code == "manual_point_overlap")
    );
    assert!(e
        .confirm_offsets_at(db_id, vec![late_id], saved.etag.clone(), None)
        .is_err());
    assert_eq!(e.configuration().unwrap().etag, saved.etag);
    e.shutdown();
}

#[test]
fn manual_point_name_is_immutable_for_bulk_generation_and_required_in_draft_guard() {
    let root = profile("daa020-manual-name");
    let e = engine(&root);
    let mut v = manual_source_db(&e, MANUAL_UDT);
    let db = v.draft.dbs[0].id.clone();
    let plc_id = v.draft.plcs[0].id.clone();
    v.draft.dbs[0].length = 24;
    let v = e.save(v.draft, v.etag).unwrap();
    let v = e
        .add_manual_point(
            db.clone(),
            "DB21_payload_late_Bool".into(),
            "LREAL".into(),
            16,
            v.etag,
        )
        .unwrap();
    let manual = v.draft.points.last().unwrap().clone();
    let request = crate::domain::point_naming::NameRequest {
        expected_etag: v.etag.clone(),
        plc_id: plc_id.clone(),
        point_ids: vec![manual.id.clone()],
        intent: "generate".into(),
        patch: None,
    };
    let p = e.preview_point_names(request.clone()).unwrap();
    assert!(p.can_confirm && p.unchanged);
    assert_eq!(p.rows[0].proposed_name, manual.name);
    assert_eq!(p.rows[0].proposed_mode, manual.name_mode);
    let added_leaf = MANUAL_UDT.replace("END_STRUCT", " late : Bool;\nEND_STRUCT");
    let request = manual_source_import(&v, &added_leaf);
    let plan = e.import_selected(request).unwrap();
    assert!(
        !plan.can_confirm && plan.issues.iter().any(|i| i.code == "point_name_conflict"),
        "{:?}",
        plan.issues
    );
    let other_db = MANUAL_DB.replace("MinimalImport", "OtherImport");
    let mut input = req(
        &v.draft,
        &v.etag,
        &[("other.db", &other_db), ("minimal.udt", MANUAL_UDT)],
    );
    input.mappings[0].db_number = Some(22);
    confirm(&e, input);
    let v = e.configuration().unwrap();
    let other = v.draft.points.iter().find(|p| p.db_id != db).unwrap();
    assert!(!other.enabled);
    assert!(
        matches!(e.add_manual_point(db.clone(), other.name.clone(), "LREAL".into(), 8, v.etag.clone()), Err(code) if code == "point_name_conflict")
    );
    let mut forged = v.draft.clone();
    forged.manual_point_ids.remove(&manual.id);
    assert!(
        matches!(e.save(forged, v.etag.clone()), Err(code) if code == "manual_point_origin_invalid")
    );
    let mut short = v.draft.clone();
    short.dbs[0].length = 23;
    assert!(matches!(e.save(short, v.etag.clone()), Err(code) if code == "manual_point_range"));
    let mut deleted = v.draft.clone();
    deleted.plcs.clear();
    deleted.points.clear();
    deleted.dbs.clear();
    deleted.sources.clear();
    let deleted = e.save(deleted, v.etag).unwrap();
    assert!(deleted.draft.manual_point_ids.is_empty());
    e.shutdown();

    let mut old = super::delivery_tests::legacy(3);
    let root = old.dir.parent().unwrap().to_path_buf();
    old.clean_exit().unwrap();
    drop(old);
    let e = engine(&root);
    assert!(!e.manual_point_available().unwrap());
    let v = e.configuration().unwrap();
    assert!(v.draft.manual_point_ids.is_empty());
    assert!(
        matches!(e.add_manual_point(db, manual.name, "LREAL".into(), 8, v.etag), Err(code) if code == "manual_point_runtime")
    );
    e.shutdown();
}

#[test]
fn manual_batch_preserves_mixed_points_when_imported_layout_is_confirmed_again() {
    let root = profile("daa020-r2-mixed");
    let e = engine(&root);
    let mut v = manual_source_db(&e, MANUAL_UDT);
    let db_id = v.draft.dbs[0].id.clone();
    v.draft.dbs[0].length = 272;
    let v = e.save(v.draft, v.etag).unwrap();
    let row = |name: &str, data_type: &str, byte_offset, bit_offset| ManualPointRow {
        name: name.into(),
        data_type: data_type.into(),
        byte_offset,
        bit_offset,
    };
    let v = e
        .add_manual_points(
            db_id.clone(),
            vec![
                row("AdjacentBit", "BOOL", 0, Some(1)),
                row("ByteGap", "BYTE", 1, None),
                row("BoundaryText", "STRING[254]", 16, None),
            ],
            v.etag,
        )
        .unwrap();
    let mut expected = v.draft.points.clone();
    assert_eq!(v.draft.manual_point_ids.len(), 3);

    let error = e
        .add_manual_points(
            db_id.clone(),
            vec![
                row("AllowedBit", "BOOL", 0, Some(7)),
                row("OverlapsStringTail", "BOOL", 271, Some(1)),
            ],
            v.etag.clone(),
        )
        .err()
        .unwrap();
    assert_eq!(error.error_code, "manual_point_overlap");
    assert_eq!(error.row, Some(2));
    assert_eq!(error.conflict_name.as_deref(), Some("BoundaryText"));
    assert_eq!(e.configuration().unwrap().draft, v.draft);

    let compatible = MANUAL_UDT.replace("count : Int;", "count : Int; // r2 same structure");
    let result = confirm(&e, manual_source_import(&v, &compatible));
    expected
        .iter_mut()
        .find(|point| point.source_path == "payload.count")
        .unwrap()
        .comment = "r2 same structure".into();
    assert_eq!(result.configuration.points, expected);
    let v = e.configuration().unwrap();
    let offsets = e.offsets_at(db_id.clone(), Some(v.etag.clone())).unwrap();
    let v = e
        .confirm_offsets_at(
            db_id,
            offsets
                .iter()
                .map(|offset| offset.point_id.clone())
                .collect(),
            v.etag,
            Some(offsets[0].layout_digest.clone()),
        )
        .unwrap();
    assert_eq!(v.draft.dbs[0].length, 272);
    assert_eq!(v.draft.points, expected);
    let colliding = MANUAL_UDT.replace("ready : Bool;", "ready : Bool;\n imported_bit : Bool;");
    let preview = e
        .import_selected(manual_source_import(&v, &colliding))
        .unwrap();
    assert!(!preview.can_confirm);
    assert!(preview
        .issues
        .iter()
        .any(|issue| issue.code == "manual_point_overlap"));
    assert_eq!(e.configuration().unwrap().draft, v.draft);
    e.shutdown();
}

#[test]
fn v2_unassigned_reload_renumber_and_budgets() {
    let root = profile("v2");
    let e = engine(&root);
    let v = e.configuration().unwrap();
    let mut c = v.draft;
    c.plcs = vec![plc(1)];
    let v = e.save(c, v.etag).unwrap();
    let docs = [("s.db",include_str!("../../../../../shared/tia-import-core/fixtures/synthetic778.db")),("small.db","DATA_BLOCK Small { S7_Optimized_Access := 'FALSE' } VAR x: INT; END_VAR BEGIN END_DATA_BLOCK")];
    let mut r = req(&v.draft, &v.etag, &docs);
    r.v2_type_sources = Some(BTreeMap::new());
    for m in &mut r.mappings {
        m.db_number = None;
    }
    let saved = confirm(&e, r.clone());
    assert_eq!(saved.configuration.points.len(), 779);
    assert_eq!(saved.configuration.dbs[0].length, 4564);
    let expected = include_str!("../../../../../shared/tia-import-core/fixtures/synthetic778.tsv");
    assert_eq!(expected.lines().count(), 778);
    for (p, line) in saved.configuration.points.iter().zip(expected.lines()) {
        let fields: Vec<_> = line.split('\t').collect();
        let a = p.address.as_ref().unwrap();
        assert!(!a.confirmed && a.reason.is_empty());
        assert_eq!(
            (&*p.source_path, &*p.data_type, a.offset, a.bit),
            (
                fields[0],
                fields[1],
                fields[2].parse().unwrap(),
                fields[3].parse().ok()
            )
        );
    }
    assert!(saved
        .configuration
        .dbs
        .iter()
        .all(|d| json!(d)["number"].is_null()));
    assert_eq!(
        saved
            .readiness
            .iter()
            .filter(|i| i.code == "db_number_required")
            .count(),
        2
    );
    e.shutdown();
    drop(e);
    let e = engine(&root);
    let v = e.configuration().unwrap();
    assert_eq!(saved.configuration, v.draft);
    r.expected_etag = v.etag;
    for (i, m) in r.mappings.iter_mut().enumerate() {
        m.target_id = Some(v.draft.dbs[i].id.clone());
        m.db_number = Some(72);
    }
    assert!(!e.import_selected(r.clone()).unwrap().can_confirm);
    r.mappings[1].db_number = Some(73);
    let numbered = confirm(&e, r.clone());
    assert_eq!(numbered.configuration.points[0].id, v.draft.points[0].id);
    let db = &numbered.configuration.dbs[0];
    assert_eq!(
        plc_layout::preview(&numbered.configuration, &db.id)
            .err()
            .unwrap(),
        "layout_review_required"
    );
    r.expected_etag = numbered.etag;
    assert!(e.import_selected(r.clone()).unwrap().unchanged);
    r.mappings[0].db_number = Some(74);
    let mut c = confirm(&e, r).configuration;
    assert_eq!(c.dbs[0].id, db.id);
    assert!(c.points.iter().any(|p| p.name.starts_with("DB74_")));
    e.shutdown();
    let g = Group {
        upload_contract: None,
        id: id(),
        plc_id: c.plcs[0].id.clone(),
        name: "G".into(),
        enabled: true,
        interval_ms: 1000,
    };
    c.groups.push(g.clone());
    for n in [512, 513, 778] {
        for (i, p) in c.points.iter_mut().take(n).enumerate() {
            // 模拟逐个核对后的启用集，原草稿仍保持未确认。
            let a = p.address.as_mut().unwrap();
            a.origin = "manual".into();
            a.reason = "synthetic TSV".into();
            a.confirmed = true;
            if p.name.is_empty() {
                p.name = format!("Manual_{i}");
                p.name_mode = Some(crate::domain::point_naming::NameMode::Manual);
            }
            p.enabled = true;
            p.group_id = Some(g.id.clone());
        }
        if n == 512 {
            let issues = validate_for_runtime(&c, 4);
            assert!(issues.is_empty(), "{:?}", issues);
        }
        assert_eq!(
            validate_for_runtime(&c, 4)
                .iter()
                .any(|i| i.code == "db_point_limits"),
            n > 512
        );
    }
}

#[test]
fn v2_dependency_choice_and_manual_extension() {
    let e = engine(&profile("v2-choice"));
    let v = e.configuration().unwrap();
    let mut c = v.draft;
    c.plcs = vec![plc(1)];
    let v = e.save(c, v.etag).unwrap();
    let mut r=req(&v.draft,&v.etag,&[
    ("one.db","DATA_BLOCK One { S7_Optimized_Access := 'FALSE' } VAR x: Item; END_VAR BEGIN END_DATA_BLOCK"),
    ("first.udt","TYPE Item STRUCT a: REAL; END_STRUCT; END_TYPE"),
    ("second.udt","TYPE Item STRUCT a: BOOL; END_STRUCT; END_TYPE")
 ]);
    r.v2_type_sources = Some(BTreeMap::new());
    r.mappings[0].db_number = None;
    assert!(!e.import_selected(r.clone()).unwrap().can_confirm);
    r.v2_type_sources.as_mut().unwrap().insert("item".into(), 2);
    let saved = confirm(&e, r);
    let c = saved.configuration;
    assert_eq!(c.points[0].data_type, "BOOL");
    assert_eq!(c.dbs[0].length, 2);
    tia_source::verify_db(&c, &c.dbs[0]).unwrap();
    let rows = |items: &[(&str, u32)]| {
        items
            .iter()
            .map(|(t, offset)| ManualPointRow {
                name: format!("Point_{offset}"),
                data_type: t.to_string(),
                byte_offset: *offset,
                bit_offset: None,
            })
            .collect()
    };
    let db = c.dbs[0].id.clone();
    let v = e
        .add_manual_points(
            db.clone(),
            rows(&[("INT", 2), ("REAL", 4), ("STRING[10]", 8)]),
            saved.etag,
        )
        .unwrap();
    assert_eq!(v.draft.dbs[0].length, 20);
    let v = e
        .add_manual_points(db.clone(), rows(&[("REAL", 100)]), v.etag)
        .unwrap();
    assert_eq!(v.draft.dbs[0].length, 104);
    let mut reserved = v.draft;
    reserved.dbs[0].length = 128;
    let v = e.save(reserved, v.etag).unwrap();
    assert!(e
        .add_manual_points(db.clone(), rows(&[("REAL", 126)]), v.etag.clone())
        .is_err());
    assert!(e
        .add_manual_points(db, rows(&[("REAL", 65533)]), v.etag)
        .is_err());
    e.shutdown();
}

#[test]
fn v2_single_and_split_778_are_equivalent() {
    let combined = include_str!("../../../../../shared/tia-import-core/fixtures/synthetic778.db");
    let (types, db) = combined.split_at(combined.find("DATA_BLOCK").unwrap());
    let run = |docs: &[(&str, &str)]| {
        let root = profile("v2-packaging");
        let e = engine(&root);
        let v = e.configuration().unwrap();
        let mut c = v.draft;
        c.plcs.push(plc(1));
        let v = e.save(c, v.etag).unwrap();
        let mut r = req(&v.draft, &v.etag, docs);
        r.v2_type_sources = Some(BTreeMap::new());
        r.stage = Some("identify".into());
        r.mappings.clear();
        let found = e.identify_sources(&r).unwrap();
        assert_eq!((found.db_count, found.udt_count), (1, 3));
        let block = found
            .blocks
            .into_iter()
            .find(|b| b.block_key.kind == "DATA_BLOCK")
            .unwrap();
        assert_eq!(block.leaf_count, 778);
        r.mappings.push(BlockMapping {
            selected: true,
            source_index: block.source_index,
            block_key: block.block_key,
            db_number: None,
            target_id: None,
        });
        r.stage = Some("preview".into());
        let c = confirm(&e, r).configuration;
        assert_eq!(
            (c.points.len(), c.dbs[0].length, c.sources.len()),
            (778, 4564, docs.len())
        );
        e.shutdown();
        drop(e);
        let e = engine(&root);
        let saved = e.configuration().unwrap().draft;
        assert_eq!(saved, c);
        tia_source::verify_db(&saved, &saved.dbs[0]).unwrap();
        e.shutdown();
        c.points
            .into_iter()
            .map(|p| (p.source_path, p.data_type, p.address.unwrap()))
            .collect::<Vec<_>>()
    };
    let one = run(&[("combined.db", combined)]);
    assert_eq!(one, run(&[("block.db", db), ("types.udt", types)]));
    assert_eq!(one, run(&[("types.udt", types), ("block.db", db)]));
}

#[test]
fn db_review_778_atomic_confirm_and_group_reload() {
    let root = profile("review");
    let e = engine(&root);
    let v = e.configuration().unwrap();
    let mut c = v.draft;
    c.plcs = vec![plc(1)];
    let v = e.save(c, v.etag).unwrap();
    // 每单元 2 + 98 + 96 + 256 B，十单元后跟 20 B 标量和两个 256 B 字符串。
    let source = r#"TYPE Unit
STRUCT
  b : ARRAY[0..2] OF BOOL;
  i : ARRAY[0..48] OF INT;
  r : ARRAY[0..23] OF REAL;
  s : STRING[254];
END_STRUCT;
END_TYPE
DATA_BLOCK Bulk
{ S7_Optimized_Access := 'FALSE' }
VAR
  "单元" : ARRAY[1..10] OF Unit;
  a : REAL; b : REAL; c : REAL; "丁" : REAL; "戊" : INT; "己" : INT;
  "甲" : STRING[254]; "乙" : STRING[254];
END_VAR
BEGIN
END_DATA_BLOCK"#;
    let mut r = req(&v.draft, &v.etag, &[("test.db", source)]);
    r.v2_type_sources = Some(BTreeMap::new());
    r.mappings[0].db_number = Some(40);
    let saved = confirm(&e, r);
    let c = saved.configuration;
    let d = &c.dbs[0];
    assert_eq!((c.points.len(), d.length), (778, 5052));
    assert_eq!(c.points.iter().filter(|p| p.name.is_empty()).count(), 775);
    assert_eq!(
        plc_layout::preview(&c, &d.id).err().unwrap(),
        "layout_review_required"
    );
    let input =
        json!({"expectedEtag":saved.etag,"plcId":d.plc_id,"dbId":d.id,"action":"addresses"});
    let preview = || {
        e.preview_db_points(serde_json::from_value(input.clone()).unwrap())
            .unwrap()
    };
    let commit = |token: &str, reviewed: bool, reason: &str| {
        e.confirm_db_points(
            serde_json::from_value(
                json!({"input":input,"token":token,"reviewed":reviewed,"reason":reason}),
            )
            .unwrap(),
        )
    };
    assert!(commit("fake", true, "test").is_err());
    for (reviewed, reason) in [(false, "test"), (true, "  ")] {
        let p = preview();
        assert!(p.issues.is_empty(), "{:?}", p.issues.first());
        assert!(commit(&p.token.unwrap(), reviewed, reason).is_err());
    }
    assert_eq!(e.configuration().unwrap().draft, c);
    let p = preview();
    let token = p.token.unwrap();
    let v = commit(&token, true, "synthetic review").unwrap();
    assert!(commit(&token, true, "synthetic review").is_err());
    let mut next = v.draft;
    for (old, new) in c.points.iter().zip(&next.points) {
        let a = new.address.as_ref().unwrap();
        assert!(a.confirmed && a.origin == "manual" && a.reason == "synthetic review");
        assert_eq!(old.id, new.id);
        assert!(!new.name.is_empty() && !new.enabled);
        if !old.name.is_empty() {
            assert_eq!(new.name, old.name);
        }
    }
    for (i, offset, bit) in [
        (0, 0, Some(0)),
        (2, 0, Some(2)),
        (76, 196, None),
        (77, 452, Some(0)),
        (770, 4520, None),
        (777, 4796, None),
    ] {
        let a = next.points[i].address.as_ref().unwrap();
        assert_eq!((a.offset, a.bit), (offset, bit));
    }
    let mut updated = input.clone();
    updated["expectedEtag"] = json!(v.etag);
    assert!(e
        .preview_db_points(serde_json::from_value(updated).unwrap())
        .unwrap()
        .token
        .is_none());
    let g = Group {
        upload_contract: Some("plc-facts/v3".into()),
        id: id(),
        plc_id: d.plc_id.clone(),
        name: "Full".into(),
        enabled: true,
        interval_ms: 1000,
    };
    for p in &mut next.points {
        p.enabled = true;
        p.group_id = Some(g.id.clone());
    }
    next.groups.push(g);
    assert!(
        validate_for_runtime(&next, 4).is_empty(),
        "{:?}",
        validate_for_runtime(&next, 4)
    );
    e.save(next.clone(), v.etag).unwrap();
    e.shutdown();
    drop(e);
    let e = engine(&root);
    assert_eq!(e.configuration().unwrap().draft, next);
    e.shutdown();
}

#[test]
fn db_review_preserves_one_edit_and_names_only_skips_unconfirmed() {
    use crate::domain::point_naming::{NameConfirmation, NameMode, NameRequest};
    let root = profile("review-edit");
    let e = engine(&root);
    let v = e.configuration().unwrap();
    let mut c = v.draft;
    c.plcs = vec![plc(1)];
    let v = e.save(c, v.etag).unwrap();
    let source = r#"DATA_BLOCK Review { S7_Optimized_Access := 'FALSE' } VAR "试验" : ARRAY[1..3] OF REAL; END_VAR BEGIN END_DATA_BLOCK"#;
    let mut r = req(&v.draft, &v.etag, &[("review.db", source)]);
    r.v2_type_sources = Some(BTreeMap::new());
    let saved = confirm(&e, r);
    let c = saved.configuration;
    let d = &c.dbs[0];
    let input:NameRequest=serde_json::from_value(json!({"expectedEtag":saved.etag,"plcId":d.plc_id,
        "pointIds":[c.points[0].id],"intent":"edit","patch":{"address":{"origin":"manual","offset":0,"bit":null,"confirmed":true,"reason":"first edit"}}})).unwrap();
    let p = e.preview_point_names(input.clone()).unwrap();
    let first = e
        .confirm_point_names(NameConfirmation {
            input,
            preview_token: p.preview_token,
            input_digest: p.input_digest,
        })
        .unwrap();
    e.shutdown();
    drop(e);
    let e = engine(&root);
    let mut c = e.configuration().unwrap().draft;
    assert_eq!(c, first.draft);
    // 合成旧草稿，第二点已有人工地址但缺名。
    let mut a = c.points[0].address.clone().unwrap();
    a.offset = 4;
    c.points[1].address = Some(a);
    let v = e
        .storage
        .call(false, move |s| s.save_draft(&c, &first.etag))
        .unwrap();
    let review = |action: &str, etag: &str| {
        let input = json!({"action":action,"expectedEtag":etag,"plcId":d.plc_id,"dbId":d.id});
        let p = e
            .preview_db_points(serde_json::from_value(input.clone()).unwrap())
            .unwrap();
        (p, input)
    };
    let apply = |p: crate::services::local_db_review::Review, input: Value| {
        e.confirm_db_points(
            serde_json::from_value(
                json!({"input":input,"token":p.token,"reviewed":true,"reason":"bulk"}),
            )
            .unwrap(),
        )
    };
    let (p, input) = review("names", &v.etag);
    let named = apply(p, input).unwrap();
    assert_eq!(named.draft.points[0], v.draft.points[0]);
    assert_eq!(named.draft.points[1].address, v.draft.points[1].address);
    assert_eq!(named.draft.points[1].name_mode, Some(NameMode::AutoAddress));
    assert_eq!(named.draft.points[2], v.draft.points[2]);
    let (p, input) = review("addresses", &named.etag);
    let all = apply(p, input).unwrap();
    assert_eq!(all.draft.points[..2], named.draft.points[..2]);
    assert_eq!(all.draft.points[2].address.as_ref().unwrap().reason, "bulk");
    let mut conflict = all.draft;
    conflict.points[0].address.as_mut().unwrap().offset = 4;
    let v = e
        .storage
        .call(false, move |s| s.save_draft(&conflict, &all.etag))
        .unwrap();
    let (p, _) = review("addresses", &v.etag);
    assert!(
        p.token.is_none()
            && p.issues
                .iter()
                .any(|i| i.code == "manual_address_protected")
    );
    assert_eq!(e.configuration().unwrap().draft, v.draft);
    e.shutdown();
}

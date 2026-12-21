//! 全 DB 合成 S7 夹具与本地采集、冻结及逐点回执回归。无设备连接。
use super::{
    tests::{activated, plc},
    Stores,
};
use crate::{
    domain::{
        local_configuration::*,
        local_sample::digest,
        sample_upload::{Reply, ReportingBinding, CONTRACT_V3},
    },
    infrastructure::managed_s7::Transport,
    services::local_scheduler,
};
use serde_json::{json, Value};
use std::{
    collections::BTreeMap,
    time::{Duration, Instant},
};

#[derive(Default)]
pub(crate) struct Image {
    data: BTreeMap<u16, Vec<u8>>,
    pub(crate) expected: BTreeMap<String, Value>,
    delay: u64,
    missing: Option<u32>,
}
impl Transport for Image {
    fn connected(&self) -> bool {
        true
    }
    fn connect(&mut self, _: &Plc) -> LocalResult<()> {
        Ok(())
    }
    fn disconnect(&mut self) {}
    fn read(&mut self, db: u16, start: u32, size: u32) -> LocalResult<Vec<u8>> {
        assert!(size <= 200);
        std::thread::sleep(Duration::from_millis(self.delay));
        if self.missing == Some(start) {
            return Err("bad_read".into());
        }
        Ok(self.data[&db][start as usize..(start + size) as usize].to_vec())
    }
}

type Layout = Vec<(String, u32, Option<u8>)>;
fn layout(kind: &str) -> Layout {
    match kind {
        "original" => {
            include_str!("../../../../../shared/tia-import-core/fixtures/synthetic778.tsv")
                .lines()
                .map(|line| {
                    let row: Vec<_> = line.split('\t').collect();
                    (row[1].into(), row[2].parse().unwrap(), row[3].parse().ok())
                })
                .collect()
        }
        "pressure" => (0..34)
            .map(|i| ("BOOL".into(), i / 8, Some((i % 8) as u8)))
            .chain((0..481).map(|i| ("INT".into(), 6 + i * 2, None)))
            .chain((0..251).map(|i| ("REAL".into(), 968 + i * 4, None)))
            .chain((0..12).map(|i| ("STRING[254]".into(), 1980 + i * 256, None)))
            .collect(),
        "precision" => (0..5)
            .map(|i| ("LREAL".into(), 8 * i, None))
            .chain([("REAL".into(), 40, None)])
            .collect(),
        "legacy" => layout("compact")[..512].to_vec(),
        "small" => layout("compact")[..128].to_vec(),
        "compact" => (0..1024).map(|i| ("INT".into(), 2 * i, None)).collect(),
        _ => panic!("unknown layout"),
    }
}
pub(crate) fn fixture(kinds: &[&str]) -> (Configuration, Image) {
    make(kinds.iter().map(|k| layout(k)).collect())
}
fn make(layouts: Vec<Layout>) -> (Configuration, Image) {
    let mut c = Configuration::default();
    let p = plc(31001);
    let g = Group {
        id: id(),
        plc_id: p.id.clone(),
        name: "Full DB".into(),
        interval_ms: 100,
        enabled: true,
        upload_contract: Some(CONTRACT_V3.into()),
    };
    let mut image = Image::default();
    for (k, rows) in layouts.into_iter().enumerate() {
        let number = k as u16 + 1;
        let source_id = id();
        c.sources.push(SourceDocument {
            id: source_id.clone(),
            name: format!("anon{k}.yaml"),
            content: "{}".into(),
            sha256: digest("{}"),
            plc_id: p.id.clone(),
            db_number: Some(number),
            diagnostics: vec![],
            lineage_id: None,
        });
        let mut db = Db {
            id: id(),
            plc_id: p.id.clone(),
            source_id,
            name: format!("db{k}"),
            number,
            length: 1,
            complete: true,
            flat: true,
            tree: vec![],
            import_binding: None,
        };
        let mut bytes = vec![0; 65536];
        for (i, (t, offset, bit)) in rows.into_iter().enumerate() {
            let key = id();
            let n = acquisition_width(&t).unwrap();
            db.length = db.length.max(offset + n);
            let dst = &mut bytes[offset as usize..(offset + n) as usize];
            let v = match t.as_str() {
                "BOOL" => {
                    if i % 2 != 0 {
                        dst[0] |= 1 << bit.unwrap()
                    }
                    json!(i % 2 != 0)
                }
                "INT" => {
                    let x = -(i as i16);
                    dst.copy_from_slice(&x.to_be_bytes());
                    json!(x)
                }
                "REAL" => {
                    let x = i as f32 + 0.25;
                    dst.copy_from_slice(&x.to_be_bytes());
                    json!(x)
                }
                "LREAL" => {
                    let x = [
                        -0.0_f64,
                        1.0000000000000002,
                        -123.456789012345,
                        1e-20,
                        0.125,
                    ][i];
                    dst.copy_from_slice(&x.to_be_bytes());
                    json!(x)
                }
                "BYTE" => json!(0),
                _ => {
                    dst[0] = (n - 2) as u8;
                    dst[1] = dst[0];
                    dst[2..].fill(1);
                    json!("\u{1}".repeat((n - 2) as usize))
                }
            };
            image.expected.insert(key.clone(), v);
            c.manual_point_ids.insert(key.clone());
            c.points.push(Point {
                id: key.clone(),
                plc_id: p.id.clone(),
                db_id: db.id.clone(),
                source_path: manual_point_path(&key),
                name: format!("P{k}{i:04}"),
                name_mode: Some(crate::domain::point_naming::NameMode::Manual),
                data_type: t,
                comment: String::new(),
                enabled: true,
                group_id: Some(g.id.clone()),
                address: Some(Address {
                    offset,
                    bit,
                    confirmed: true,
                    origin: "manual".into(),
                    reason: "test".into(),
                }),
            });
        }
        image.data.insert(number, bytes);
        c.dbs.push(db);
    }
    c.groups.push(g);
    c.plcs.push(p);
    (c, image)
}
#[test]
fn admission() {
    let (c, _) = fixture(&["original", "compact"]);
    assert!(validate_for_runtime(&c, 4)
        .iter()
        .any(|e| e.code == "read_budget"));
    let (mut c, _) = fixture(&["compact"]);
    assert!(!validate_for_runtime(&c, 3).is_empty());
    c.groups[0].upload_contract = Some("plc-facts/v4".into());
    assert!(validate_for_runtime(&c, 4)
        .iter()
        .any(|e| e.code == "upload_contract"));
    c.groups[0].upload_contract = None;
    let old = serde_json::to_string(&c).unwrap();
    assert!(!old.contains("uploadContract"));
    assert_eq!(
        old,
        serde_json::to_string(&serde_json::from_str::<Configuration>(&old).unwrap()).unwrap()
    );
    assert!(validate_for_runtime(&c, 4)
        .iter()
        .any(|e| e.code == "db_point_limits"));
    let (mut c, _) = fixture(&["original"]);
    for point in &mut c.points {
        point.comment = "\"".repeat(250);
    }
    assert!(validate_for_runtime(&c, 4)
        .iter()
        .any(|e| e.code == "encoding_budget"));

    for n in [32, 33, 40, 41] {
        let (mut c, _) = make(vec![(0..n).map(|i| ("BYTE".into(), 2 * i, None)).collect()]);
        assert_eq!(validate_for_runtime(&c, 4).is_empty(), n <= 40);
        c.groups[0].upload_contract = None;
        assert_eq!(validate_for_runtime(&c, 4).is_empty(), n <= 32);
    }
    for n in [200, 201, 6400, 6401] {
        let mut rows: Layout = (0..n / 200)
            .map(|i| ("STRING[198]".into(), 200 * i, None))
            .collect();
        if n % 200 != 0 {
            rows.push(("BYTE".into(), n - 1, None))
        }
        let (c, _) = make(vec![rows]);
        let s = segments(&c, &c.groups[0]).unwrap();
        assert_eq!(s.len(), ((n + 199) / 200) as usize);
        assert_eq!(validate_for_runtime(&c, 4).is_empty(), n <= 6400);
    }
    for n in [1021, 1022] {
        let (mut c, _) = make(vec![layout("compact")[..n].to_vec()]);
        for p in &mut c.points {
            p.name = format!("{:Z<100}", p.name)
        }
        let exceeds = |c: &Configuration| {
            validate_for_runtime(c, 4)
                .iter()
                .any(|e| e.code == "encoding_budget")
        };
        assert!(exceeds(&c));
        // 复原旧版历史校验，只对照本地估算。
        c.groups[0].upload_contract = None;
        let local = validate_stored(&c, 4)
            .iter()
            .any(|e| e.code == "encoding_budget");
        println!("long {n} local_over={local} v3_rejected=true");
        assert_eq!(local, n == 1022);
    }
}

pub(crate) fn seed(
    dir: &std::path::Path,
    kinds: &[&str],
) -> (Stores, Configuration, Image, String, String) {
    let (mut c, image) = fixture(kinds);
    if kinds == ["legacy"] {
        c.groups[0].upload_contract = None;
    }
    let issues = validate_for_runtime(&c, 4);
    assert!(issues.is_empty(), "{issues:?}");
    let mut s = Stores::open(dir).unwrap();
    let rev = activated(&mut s, &c);
    let mut settings = s.sample_upload_settings().unwrap();
    settings.origin = Some("http://127.0.0.1:38117".into());
    settings.bindings.push(ReportingBinding {
        local_plc_id: c.plcs[0].id.clone(),
        instance_id: "instance".into(),
        plc_id: "plc".into(),
        source_generation: "generation".into(),
    });
    let etag = settings.settings_revision.clone();
    let target = s
        .save_sample_upload_settings(settings, etag)
        .unwrap()
        .target()
        .unwrap()
        .unwrap();
    (s, c, image, rev, target)
}
pub(crate) fn collect(
    c: &Configuration,
    image: &mut Image,
    rev: &str,
) -> crate::domain::local_sample::CycleInput {
    local_scheduler::collect(c, &c.plcs[0], &c.groups[0], rev, image, "fixture").unwrap()
}
fn directory() -> std::path::PathBuf {
    let root = std::env::temp_dir()
        .canonicalize()
        .unwrap()
        .join(format!("full-db-{}", id()));
    std::fs::create_dir(&root).unwrap();
    root.join("local-acquisition-v1")
}
#[test]
fn frozen_roundtrip() {
    for kinds in [
        vec!["original"],
        vec!["pressure"],
        vec!["compact"],
        vec!["precision"],
        vec!["original", "small"],
    ] {
        let dir = directory();
        let (mut s, c, mut image, rev, target) = seed(&dir, &kinds);
        let cycle = collect(&c, &mut image, &rev);
        assert_eq!(
            cycle.points.values().map(|p| p.len()).sum::<usize>(),
            image.expected.len()
        );
        for (key, fact) in cycle.points.values().flatten() {
            assert_eq!(fact.quality, "good");
            assert_eq!(fact.value, image.expected[key]);
        }
        if kinds.len() == 2 {
            let mut wrong = collect(&c, &mut image, &rev);
            let item = wrong.points.get_mut(&1).unwrap().pop_first().unwrap();
            wrong.points.get_mut(&2).unwrap().insert(item.0, item.1);
            assert_eq!(s.commit_cycle(wrong).unwrap_err(), "cycle_membership");
            s.runtime.execute_batch("CREATE TEMP TRIGGER stop_second BEFORE INSERT ON samples WHEN (SELECT COUNT(*) FROM samples)>0 BEGIN SELECT RAISE(ABORT,'synthetic'); END;").unwrap();
            assert!(s.commit_cycle(collect(&c, &mut image, &rev)).is_err());
            assert_eq!(
                s.runtime
                    .query_row("SELECT COUNT(*) FROM collection_cycles", [], |r| r
                        .get::<_, i64>(0))
                    .unwrap(),
                0
            );
            s.runtime.execute_batch("DROP TRIGGER stop_second").unwrap();
        }
        let reads = cycle.reads.len();
        s.commit_cycle(cycle).unwrap();
        drop(s);
        let mut s = Stores::open(&dir).unwrap();
        let bindings = s.sample_upload_bindings().unwrap();
        let mut ids = Vec::new();
        for _ in &kinds {
            let f = s
                .next_sample_upload(&target, &bindings, false)
                .unwrap()
                .unwrap();
            let v: Value = serde_json::from_str(&f.body).unwrap();
            assert_eq!(v["contractVersion"], CONTRACT_V3);
            println!(
                "{kinds:?} segments={reads} DB={} bytes={} points={}",
                f.db_number,
                f.body.len(),
                v["points"].as_array().unwrap().len()
            );
            for pt in v["points"].as_array().unwrap() {
                assert_eq!(pt["quality"], "good");
                assert_eq!(
                    pt["value"],
                    image
                        .expected
                        .remove(pt["pointId"].as_str().unwrap())
                        .unwrap()
                );
            }
            check_detail(&s, &f.sample_id, CONTRACT_V3, "prepared");
            acknowledge(&mut s, &f);
            ids.push(f.sample_id);
        }
        assert!(image.expected.is_empty());
        drop(s);
        let s = Stores::open(&dir).unwrap();
        assert_eq!(s.sample_upload_snapshot(false).unwrap()["pending"], 0);
        for id in ids {
            check_detail(&s, &id, CONTRACT_V3, "acknowledged");
        }
        drop(s);
        std::fs::remove_dir_all(dir.parent().unwrap()).unwrap();
    }
}
#[test]
fn latency() {
    for kind in ["original", "pressure", "compact"] {
        let (c, mut image) = fixture(&[kind]);
        for delay in [90, 100, 140] {
            image.delay = delay;
            let start = Instant::now();
            let cycle = collect(&c, &mut image, "rev");
            let elapsed = start.elapsed();
            let bad = cycle.points[&1]
                .values()
                .filter(|p| p.quality != "good")
                .count();
            println!(
                "{kind} delay={delay} elapsed={elapsed:?} reads={} bad={bad}",
                cycle.reads.len()
            );
            if elapsed < Duration::from_secs(5) {
                assert_eq!(bad, 0)
            } else {
                assert!(cycle.points[&1]
                    .values()
                    .any(|p| p.quality == "bad_timeout" && p.value.is_null()))
            }
        }
    }
}
#[test]
fn faults() {
    let dir = directory();
    let (mut store, mut c, mut image, rev, target) = seed(&dir, &["pressure"]);

    let segs = segments(&c, &c.groups[0]).unwrap();
    let seg = segs.iter().find(|s| s.start > 1980).unwrap();
    image.missing = Some(seg.start);
    let cycle = collect(&c, &mut image, &rev);
    let key = &c.points[766].id;
    assert_eq!(cycle.points[&1][key].quality, "bad_read");
    image.missing = None;
    image.data.get_mut(&1).unwrap()[1980] = 253;
    let cycle = collect(&c, &mut image, &rev);
    assert_eq!(
        cycle.points[&1][key].reason.as_deref(),
        Some("bad_string_length")
    );
    assert_eq!(
        cycle.points[&1]
            .values()
            .filter(|p| p.quality == "good")
            .count(),
        777
    );
    store.commit_cycle(cycle).unwrap();
    let bindings = store.sample_upload_bindings().unwrap();
    let frozen = store
        .next_sample_upload(&target, &bindings, false)
        .unwrap()
        .unwrap();
    let body: Value = serde_json::from_str(&frozen.body).unwrap();
    let failed = body["points"]
        .as_array()
        .unwrap()
        .iter()
        .find(|p| p["pointId"] == key.as_str())
        .unwrap();
    assert_eq!(failed["quality"], "bad");
    assert!(failed["value"].is_null());
    assert_eq!(failed["reason"], "bad_string_length");
    drop(store);
    std::fs::remove_dir_all(dir.parent().unwrap()).unwrap();
    c.plcs[0].deadline_ms = 0;
    let cycle = collect(&c, &mut image, "rev");
    assert!(cycle.points[&1]
        .values()
        .all(|p| p.quality == "bad_timeout" && p.value.is_null()));
}

#[test]
#[ignore = "真实 SQLite 配额计量，单独运行"]
fn quota() {
    for kind in ["original", "pressure", "compact"] {
        let dir = directory();
        let (mut s, mut c, mut image, _, target) = seed(&dir, &[kind]);
        let quota = 400 * 1024 * 1024;
        c.storage.quota_bytes = quota;
        let rev = activated(&mut s, &c);
        let start = s.capacity(quota).unwrap();
        let mut count = 0;
        let mut waiting = vec![];
        let timer = Instant::now();
        loop {
            let cycle = collect(&c, &mut image, &rev);
            match s.commit_cycle(cycle) {
                Ok(_) => count += 1,
                Err(e) => {
                    assert_eq!(e, "capacity_paused");
                    break;
                }
            }
            let current = s.capacity(quota).unwrap();
            if super::capacity::admit(&current, quota, false) {
                let bindings = s.sample_upload_bindings().unwrap();
                let f = s
                    .select_upload(&target, &bindings, false, &waiting, true)
                    .unwrap()
                    .unwrap();
                waiting.push(f.sample_id);
            }
            assert!(count < 200);
        }
        let end = s.capacity(quota).unwrap();
        println!("{kind} period={}ms elapsed={:?} initial={} end={} delta={} journal={} config={} logs={} frozen={} reserve={} first_block={} pending={}",c.groups[0].interval_ms,timer.elapsed(),start.main_bytes,end.main_bytes,end.main_bytes-start.main_bytes,end.journal_bytes,end.config_bytes,end.log_bytes,end.delivery_request_bytes,end.reserved_bytes,count+1,end.pending_count);
        assert_eq!(count, end.pending_count);
        assert!(!super::capacity::admit(&end, quota, false));
        drop(s);
        let s = Stores::open(&dir).unwrap();
        let reopened = s.capacity(quota).unwrap();
        assert_eq!(reopened.pending_count, count);
        assert_eq!(reopened.delivery_request_bytes, end.delivery_request_bytes);
        assert!(!super::capacity::admit(&reopened, quota, true));
        assert!(super::capacity::admit(&reopened, 1024 * 1024 * 1024, true));
        drop(s);
        std::fs::remove_dir_all(dir.parent().unwrap()).unwrap();
    }
}

#[test]
fn forty_segment_deadline() {
    let (c, mut image) = make(vec![(0..40)
        .map(|i| ("BYTE".into(), 2 * i, None))
        .collect()]);
    image.delay = 140;
    let start = Instant::now();
    let cycle = collect(&c, &mut image, "rev");
    let elapsed = start.elapsed();
    let bad = cycle.points[&1]
        .values()
        .filter(|p| p.quality == "bad_timeout" && p.value.is_null())
        .count();
    println!("40 segments delay=140 elapsed={elapsed:?} timeout={bad}");
    assert!(elapsed >= Duration::from_millis(5000));
    assert!(bad > 0 && bad < 40);
}

fn acknowledge(s: &mut Stores, f: &super::sample_upload::Frozen) {
    let attempt = s.mark_sample_upload_attempt(f).unwrap();
    let receipt = json!({"code":200,"message":"success","data":{
        "contractVersion":f.contract,"instanceId":f.instance_id,
        "sampleId":f.sample_id,"status":"committed","outcome":"created"
    }});
    let response = crate::infrastructure::facts_http::Response {
        status: 200,
        media_type: "application/json".into(),
        retry_after: None,
        body: serde_json::to_vec(&receipt).unwrap(),
    };
    assert_eq!(
        s.record_sample_upload_response(f, Ok(response), attempt)
            .unwrap()
            .0,
        Reply::Committed
    );
}
fn check_detail(s: &Stores, id: &str, contract: &str, state: &str) {
    let upload = s.get_sample_upload(id).unwrap();
    assert_eq!(upload["contractVersion"], contract);
    assert_eq!(upload["state"], state);
    let list = s.list_sample_uploads(None, 10, None).unwrap();
    let item = list["items"]
        .as_array()
        .unwrap()
        .iter()
        .find(|row| row["batchId"] == id)
        .unwrap();
    assert_eq!(item["contractVersion"], contract);
    let mut offset = 0;
    let mut context = String::new();
    loop {
        let page = s.sample_chunk(id, offset).unwrap();
        assert!(serde_json::to_vec(&page).unwrap().len() <= 3 * 1024 * 1024);
        assert_eq!(page["sampleUpload"]["protocol"], contract);
        assert_eq!(page["sampleUpload"]["state"], state);
        assert_eq!(page["sampleUpload"]["bodySha256"], upload["bodySha256"]);
        let chunk = page["context"].as_str().unwrap();
        assert!(chunk.len() <= 65536);
        context.push_str(chunk);
        let Some(next) = page["contextNextOffset"].as_u64() else {
            assert_eq!(digest(&context), page["contextSha256"]);
            break;
        };
        offset = next as usize;
        assert_eq!(offset, context.len());
    }
}

#[test]
fn decode_deadline() {
    // 两段，首段一点，末段两点。末段返回及时，第二点解码完成时推进单调时钟。
    for delta in [-1_i64, 0, 1] {
        let (c, mut image) = make(vec![[0, 2, 3]
            .into_iter()
            .map(|i| ("BYTE".into(), i, None))
            .collect()]);
        let mut calls = 0;
        let cycle = local_scheduler::collect_with_clock(
            &c,
            &c.plcs[0],
            &c.groups[0],
            "rev",
            &mut image,
            "fixture",
            || {
                calls += 1;
                if calls < 8 {
                    Duration::from_millis(4999)
                } else {
                    Duration::from_nanos((5_000_000_000 + delta) as u64)
                }
            },
        )
        .unwrap();
        assert_eq!(cycle.reads.len(), 2);
        assert!(cycle.reads.iter().all(|r| r.quality == "good"));
        assert_eq!(cycle.points[&1].len(), 3);
        for (i, p) in c.points.iter().enumerate() {
            let f = &cycle.points[&1][&p.id];
            if delta < 0 || i == 0 {
                assert_eq!(f.quality, "good");
                assert_eq!(f.value, json!(0));
            } else {
                assert_eq!(f.quality, "bad_timeout");
                assert_eq!(f.reason.as_deref(), Some("bad_timeout"));
                assert!(f.value.is_null());
            }
        }
    }
}

#[test]
fn legacy_admission_and_replay() {
    let dir = directory();
    let (mut s, _, mut image, rev, target) = seed(&dir, &["legacy"]);
    let mut c = s.revision(&rev).unwrap();
    assert!(validate_for_runtime(&c, 4).is_empty());
    for p in &mut c.points {
        p.name = format!("{:X<100}", p.name)
    }
    assert!(validate_stored(&c, 4).is_empty());
    let issues = validate_for_runtime(&c, 4);
    assert_eq!(issues.len(), 1);
    assert_eq!(issues[0].code, "encoding_budget");
    let draft = s.configuration().unwrap();
    s.save_draft(&c, &draft.etag).unwrap();
    let draft = s.configuration().unwrap();
    assert!(s
        .prepare_activation(&draft.etag, Some(&rev), false)
        .is_err());
    // 在专属双库种入新门禁前已激活的无标识原文，随后走正常保存、冻结和重开。
    let raw = serde_json::to_string(&c).unwrap();
    assert!(!raw.contains("uploadContract"));
    let hash = digest(&raw);
    s.config
        .execute(
            "UPDATE configuration_revisions SET payload=?1,sha256=?2 WHERE id=?3",
            rusqlite::params![raw, hash, rev],
        )
        .unwrap();
    s.runtime
        .execute(
            "UPDATE configuration_contexts SET payload=?1,sha256=?2 WHERE revision=?3",
            rusqlite::params![raw, hash, rev],
        )
        .unwrap();
    for _ in 0..2 {
        s.commit_cycle(collect(&c, &mut image, &rev)).unwrap();
    }
    let bindings = s.sample_upload_bindings().unwrap();
    let f = s
        .next_sample_upload(&target, &bindings, false)
        .unwrap()
        .unwrap();
    let mut worst: Value = serde_json::from_str(&f.body).unwrap();
    for p in worst["points"].as_array_mut().unwrap() {
        p["value"] = Value::Null;
        p["quality"] = json!("bad");
        p["reason"] = json!("\u{1}".repeat(128));
    }
    let size = serde_json::to_vec(&worst).unwrap().len();
    println!("v2 worst bytes={size}");
    assert!(size > 524288);
    for index in 0..2 {
        drop(s);
        s = Stores::open(&dir).unwrap();
        assert_eq!(
            serde_json::to_string(&s.revision(&rev).unwrap()).unwrap(),
            raw
        );
        let next = s
            .next_sample_upload(&target, &bindings, false)
            .unwrap()
            .unwrap();
        if index == 0 {
            assert_eq!(next, f);
        } else {
            assert_ne!(next.sample_id, f.sample_id);
        }
        check_detail(&s, &next.sample_id, "plc-facts/v2", "prepared");
        acknowledge(&mut s, &next);
    }
    drop(s);
    let s = Stores::open(&dir).unwrap();
    check_detail(&s, &f.sample_id, "plc-facts/v2", "acknowledged");
    drop(s);
    std::fs::remove_dir_all(dir.parent().unwrap()).unwrap();
}

#[test]
fn detail_byte_limits() {
    let dir = directory();
    let mut s = Stores::open(&dir).unwrap();
    let (mut c, mut image) = fixture(&["precision"]);
    // 用真实配置源将一个三字节字符跨在第 65536 字节上。
    c.sources[0].content = "界".into();
    let start = serde_json::to_string(&c).unwrap().find('界').unwrap();
    c.sources[0].content = "x".repeat(65535 - start) + "界";
    c.sources[0].sha256 = digest(&c.sources[0].content);
    let rev = activated(&mut s, &c);
    s.commit_cycle(collect(&c, &mut image, &rev)).unwrap();
    let id: String = s
        .runtime
        .query_row("SELECT id FROM samples LIMIT 1", [], |r| r.get(0))
        .unwrap();
    let first = s.sample_chunk(&id, 0).unwrap();
    assert_eq!(first["contextNextOffset"], 65535);
    let last = s.sample_chunk(&id, 65535).unwrap();
    assert!(last["context"].as_str().unwrap().starts_with('界'));
    assert_eq!(
        digest(
            &(first["context"].as_str().unwrap().to_owned() + last["context"].as_str().unwrap())
        ),
        first["contextSha256"]
    );
    for bad in [65536, 65537, usize::MAX] {
        assert_eq!(s.sample_chunk(&id, bad).unwrap_err(), "query_limits");
    }
    // 专属测试库注入高转义负载，只验证最终 IPC 外壳大小，不将该负载提交为采集轮。
    let set = |raw: &str| {
        s.runtime
            .execute(
                "UPDATE samples SET payload=?1,sha256=?2,payload_bytes=?3 WHERE id=?4",
                rusqlite::params![raw, digest(raw), raw.len(), id],
            )
            .unwrap();
    };
    let limit = 3 * 1024 * 1024;
    let mut raw = serde_json::to_string(&"\\".repeat(720000)).unwrap();
    set(&raw);
    let n = serde_json::to_vec(&s.sample(&id).unwrap()).unwrap().len();
    raw.push_str(&" ".repeat(limit - n));
    assert!(raw.len() < 2 * 1024 * 1024);
    set(&raw);
    assert_eq!(
        serde_json::to_vec(&s.sample(&id).unwrap()).unwrap().len(),
        limit
    );
    raw.push(' ');
    set(&raw);
    assert_eq!(s.sample(&id).unwrap_err(), "query_limits");
    drop(s);
    std::fs::remove_dir_all(dir.parent().unwrap()).unwrap();
}

#[test]
fn legacy_v1_detail_keeps_delivery_parts() {
    use super::delivery_tests::{adopt, legacy};
    let mut s = legacy(3);
    let c = super::tests::configuration();
    let rev = activated(&mut s, &c);
    let cycle = s.commit_cycle(super::tests::cycle(&c, &rev)).unwrap();
    let built = s
        .build_delivery_cycle(cycle["cycleId"].as_str().unwrap())
        .unwrap();
    adopt(&mut s, &built);
    let settings = s.delivery_settings().unwrap();
    let f = s.freeze_cycle(built, &settings, false).unwrap().unwrap();
    let id: String = s
        .runtime
        .query_row("SELECT sample_id FROM delivery_parts LIMIT 1", [], |r| {
            r.get(0)
        })
        .unwrap();
    let detail = s.sample_chunk(&id, 0).unwrap();
    assert!(detail["sampleUpload"].is_null());
    assert_eq!(detail["deliveries"][0]["batchId"], f.batch.batch_id);
    s.clean_exit().unwrap();
}

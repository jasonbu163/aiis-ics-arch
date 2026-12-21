// 匿名手工点配置，直接调用原有分段、准入、序列化与上传函数。
pub fn run() {
    use local_configuration::{manual_point_path, SourceDocument};
    use std::collections::BTreeSet;
    let id = |i: usize| format!("00000000-0000-4000-8000-{i:012}");
    for line in std::io::stdin().lines() {
        let input: Value = serde_json::from_str(&line.unwrap()).unwrap();
        if let Some(n) = input.as_str() {
            println!("{}", sample_upload::size(n.to_owned()));
            continue;
        }
        let (mut c, mut m, s, _) = two_db_fixture();
        c.points.clear();
        c.dbs.clear();
        m.samples.clear();
        m.expected_point_ids.clear();
        c.plcs[0].id = id(1);
        c.groups[0].plc_id = id(1);
        c.groups[0].id = id(2);
        m.plc_id = id(1);
        m.group_id = id(2);
        let mut samples = vec![];
        for (k, rows) in input.as_array().unwrap().iter().enumerate() {
            let mut a = s.clone();
            a.points.clear();
            a.plc_id = id(1);
            a.group_id = id(2);
            a.sample_id = id(10 + k);
            a.db_number = 1 + k as u16;
            c.sources.push(SourceDocument {
                id: id(30 + k),
                name: "anon.yaml".into(),
                content: "{}".into(),
                sha256: digest("{}"),
                plc_id: id(1),
                db_number: Some(a.db_number),
                diagnostics: vec![],
                lineage_id: None,
            });
            let mut length = 1;
            for row in rows.as_array().unwrap() {
                let key = id(100 + c.points.len());
                let p:Definition=serde_json::from_value(json!({"id":key,"plcId":id(1),"dbId":id(50+k),"sourcePath":manual_point_path(&key),"name":row[0],"nameMode":"manual","dataType":row[1],"comment":row[6],"enabled":true,"groupId":id(2),"address":{"offset":row[2],"bit":row[3],"confirmed":true,"origin":"manual","reason":"test"}})).unwrap();
                length = length.max(
                    p.address.as_ref().unwrap().offset
                        + local_configuration::acquisition_width(&p.data_type).unwrap(),
                );
                c.manual_point_ids.insert(key.clone());
                c.points.push(p.clone());
                m.expected_point_ids.push(key.clone());
                a.points.insert(
                    key,
                    PointFact {
                        definition: p,
                        value: row[4].clone(),
                        observed_at: a.started_at.clone(),
                        quality: if row[5].is_null() {
                            "good"
                        } else {
                            "bad_timeout"
                        }
                        .into(),
                        reason: row[5].as_str().map(String::from),
                    },
                );
            }
            c.dbs.push(Db {
                id: id(50 + k),
                plc_id: id(1),
                source_id: id(30 + k),
                name: format!("db{k}"),
                number: a.db_number,
                length,
                complete: true,
                flat: true,
                tree: vec![],
                import_binding: None,
            });
            m.samples.push(ManifestSample {
                sample_id: a.sample_id.clone(),
                db_number: a.db_number,
                sha256: digest(&encode(&a).unwrap()),
            });
            samples.push(a);
        }
        for seg in segments(&c, &c.groups[0]).unwrap() {
            m.reads.push(ReadTiming {
                db_number: seg.db_number,
                start: seg.start,
                size: seg.size,
                started_at: m.started_at.clone(),
                finished_at: m.finished_at.clone(),
                duration_ms: 0,
                quality: "good".into(),
            });
        }
        let issues = validate_for_runtime(&c, 4)
            .into_iter()
            .map(|i| i.code)
            .collect::<BTreeSet<_>>();
        let bodies = samples
            .iter()
            .zip(&m.samples)
            .map(|(a, b)| {
                sample_upload::build_with_identity(a, &b.sha256, &m, &c, "instance", None)
            })
            .collect::<Vec<_>>();
        let raw = samples
            .iter()
            .map(|a| encode(a).unwrap())
            .collect::<Vec<_>>();
        println!(
            "{}",
            json!([
                issues,
                bodies,
                raw,
                encode(&m).unwrap(),
                encode(&c).unwrap()
            ])
        );
    }
}

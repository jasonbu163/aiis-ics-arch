//! DS重导消费者合同：稳定UUID、显式lineage、未选DB/旧UDT闭包保护、BEGIN初值不消费。
use ds_runtime::{
    domain::configuration::{self, InstanceConfig},
    infrastructure::config_store::Store,
    services::{
        configuration::{Configuration, SaveIntent},
        source_import::{self, BindingIntent, Declaration, ImportFile, ImportIntent},
    },
};
use serde_json::json;
use std::{path::PathBuf, sync::Arc};
fn source(changed: bool) -> Vec<u8> {
    format!("TYPE \"Unit\" STRUCT Value:INT; END_STRUCT; END_TYPE\nDATA_BLOCK \"One\"\n{{ S7_Optimized_Access := 'FALSE' }}\nVAR\nValue:{} := 4; {};\nEND_VAR\nBEGIN\nValue := 99;\nEND_DATA_BLOCK\nDATA_BLOCK \"Two\"\n{{ S7_Optimized_Access := 'FALSE' }}\nVAR\nUnit: \\\"Unit\\\";\nEND_VAR\nBEGIN\nEND_DATA_BLOCK",if changed{"DINT"}else{"INT"},if changed{"Added:BOOL"}else{"Removed:BOOL"}).replace("\\\"","\"").into_bytes()
}
fn binding(id: Option<String>, index: usize, number: u16) -> BindingIntent {
    BindingIntent {
        db_id: id,
        number: Some(number),
        use_initials: false,
        declaration: Declaration {
            input_id: "batch".into(),
            declaration_index: index,
        },
        udt_closure: if index == 2 {
            vec![Declaration {
                input_id: "batch".into(),
                declaration_index: 0,
            }]
        } else {
            vec![]
        },
    }
}
#[test]
fn automatic_udt_scan_and_import_preserve_configuration_until_explicit_confirmation() {
    let root = PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").expect("owned root"))
        .join(configuration::uuid());
    let service = Configuration::new(Arc::new(Store::open(&root).unwrap()));
    let initial = service.get().unwrap();
    let mut workspace = initial.workspace;
    let id = configuration::uuid();
    workspace.instances.push(
        serde_json::from_value(json!({"id":id,"name":"Automatic dependencies","port":30102}))
            .unwrap(),
    );
    service
        .save(SaveIntent {
            expected_etag: initial.etag,
            workspace,
            confirm_points: vec![],
        })
        .unwrap();
    let before = service.get().unwrap();
    let files=vec![ImportFile { input_id:"main".into(),name:"multi.db".into(),bytes:include_bytes!("../../../data-acquisition-agent/src-tauri/tests/fixtures/source-import-multi-db/multi.db").to_vec(),lineage_id:None },ImportFile { input_id:"types".into(),name:"types.udt".into(),bytes:include_bytes!("../../../data-acquisition-agent/src-tauri/tests/fixtures/source-import-multi-db/types.udt").to_vec(),lineage_id:None }];
    let request = |files, bindings| ImportIntent {
        expected_etag: before.etag.clone(),
        instance_id: id.clone(),
        files,
        bindings,
    };
    let missing =
        source_import::analyze(&service, request(vec![files[0].clone()], vec![])).unwrap();
    let beta = missing
        .declarations
        .iter()
        .find(|d| d["name"] == "Beta")
        .unwrap();
    assert_eq!(beta["dependencyIssues"][0]["code"], "udt_missing");
    assert_eq!(beta["dependencyIssues"][0]["typeName"], "Measure");
    assert_eq!(beta["dependencyIssues"][0]["path"], "unit");
    let scan = source_import::analyze(&service, request(files.clone(), vec![])).unwrap();
    assert!(scan.preview.is_none());
    let beta = scan
        .declarations
        .iter()
        .find(|d| d["name"] == "Beta")
        .unwrap();
    assert_eq!(
        beta["udtClosure"],
        json!([{"inputId":"types","declarationIndex":0}])
    );
    assert_eq!(beta["dependencyIssues"], json!([]));
    let alpha = scan
        .declarations
        .iter()
        .find(|d| d["name"] == "Alpha")
        .unwrap();
    assert_eq!(alpha["udtClosure"], json!([]));
    assert_eq!(service.get().unwrap().workspace, before.workspace);
    let bindings = [(0, 71), (1, 88)]
        .into_iter()
        .map(|(index, number)| BindingIntent {
            db_id: None,
            number: Some(number),
            use_initials: false,
            declaration: Declaration {
                input_id: "main".into(),
                declaration_index: index,
            },
            udt_closure: vec![],
        })
        .collect();
    let preview = source_import::preview(&service, request(files, bindings))
        .unwrap()
        .preview
        .unwrap();
    let dbs = &preview.workspace.instances[0].dbs;
    assert_eq!(
        dbs.iter().map(|d| d.points.len()).collect::<Vec<_>>(),
        vec![2, 4]
    );
    assert_eq!(dbs[1].binding.as_ref().unwrap().udt_closure.len(), 1);
    assert_eq!(service.get().unwrap().etag, before.etag);
    service
        .confirm(
            "import",
            &preview.token,
            &preview.expected_etag,
            &preview.candidate_sha256,
        )
        .unwrap();
    let saved = service.get().unwrap();
    assert_eq!(
        saved.workspace.instances[0].dbs[1].points[1].source_path,
        "unit.value"
    );
    // 重开前等真实SQL worker关闭和profile锁释放；不能以drop后的调度时机代替join。
    service.store.shutdown().unwrap();
    drop(service);
    let reopened_store = Store::open(&root).unwrap();
    let reopened = reopened_store.load().unwrap();
    assert_eq!(reopened.workspace, saved.workspace);
    assert_eq!(reopened.etag, saved.etag);
    reopened_store.shutdown().unwrap();
}
#[test]
fn explicit_reimport_preserves_unselected_identity_and_immutable_old_closure() {
    let p = PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").expect("owned root"))
        .join(configuration::uuid());
    let s = Configuration::new(Arc::new(Store::open(&p).unwrap()));
    let state = s.get().unwrap();
    let mut w = state.workspace;
    let id = configuration::uuid();
    w.instances.push(
        serde_json::from_value::<InstanceConfig>(json!({"id":id,"name":"Reimport","port":30102}))
            .unwrap(),
    );
    s.save(SaveIntent {
        expected_etag: state.etag,
        workspace: w,
        confirm_points: vec![],
    })
    .unwrap();
    let initial = source_import::preview(
        &s,
        ImportIntent {
            expected_etag: s.get().unwrap().etag,
            instance_id: id.clone(),
            files: vec![ImportFile {
                input_id: "batch".into(),
                name: "source.db".into(),
                bytes: source(false),
                lineage_id: None,
            }],
            bindings: vec![binding(None, 1, 73), binding(None, 2, 90)],
        },
    )
    .unwrap()
    .preview
    .unwrap();
    s.confirm(
        "import",
        &initial.token,
        &initial.expected_etag,
        &initial.candidate_sha256,
    )
    .unwrap();
    let old = s.get().unwrap();
    let db1 = &old.workspace.instances[0].dbs[0];
    let db2 = old.workspace.instances[0].dbs[1].clone();
    let point = db1
        .points
        .iter()
        .find(|p| p.source_path == "Value")
        .unwrap();
    let point_id = point.id.clone();
    assert!(point.policy.initial.is_none());
    let lineage = old.workspace.source_versions[0].lineage_id.clone();
    let db1_id = db1.id.clone();
    let same = source_import::preview(
        &s,
        ImportIntent {
            expected_etag: old.etag.clone(),
            instance_id: id.clone(),
            files: vec![ImportFile {
                input_id: "batch".into(),
                name: "source.db".into(),
                bytes: source(false),
                lineage_id: Some(lineage.clone()),
            }],
            bindings: vec![binding(Some(db1_id.clone()), 1, 73)],
        },
    )
    .unwrap()
    .preview
    .unwrap();
    assert_eq!(
        s.confirm(
            "import",
            &same.token,
            &same.expected_etag,
            &same.candidate_sha256
        )
        .unwrap()
        .result,
        "unchanged"
    );
    assert_eq!(s.get().unwrap().etag, old.etag);
    let next = source_import::preview(
        &s,
        ImportIntent {
            expected_etag: old.etag,
            instance_id: id.clone(),
            files: vec![ImportFile {
                input_id: "batch".into(),
                name: "source.db".into(),
                bytes: source(true),
                lineage_id: Some(lineage),
            }],
            bindings: vec![binding(Some(db1_id), 1, 73)],
        },
    )
    .unwrap()
    .preview
    .unwrap();
    assert!(next.details["changes"]
        .as_array()
        .unwrap()
        .iter()
        .any(|r| r["result"] == "deleted"));
    s.confirm(
        "import",
        &next.token,
        &next.expected_etag,
        &next.candidate_sha256,
    )
    .unwrap();
    let current = s.get().unwrap();
    assert_eq!(current.workspace.instances[0].dbs[1], db2);
    assert_eq!(current.workspace.source_versions.len(), 2);
    let changed = current.workspace.instances[0].dbs[0]
        .points
        .iter()
        .find(|p| p.source_path == "Value")
        .unwrap();
    assert_eq!(changed.id, point_id);
    assert_eq!(changed.data_type, "DINT");
    assert!(changed.confirmations.initial.is_none());
    assert!(changed.byte.is_none());
    assert!(current.workspace.instances[0].dbs[0]
        .address_confirmation
        .is_none());
    let mut tampered = current.workspace.clone();
    tampered.instances[0].dbs[0]
        .binding
        .as_mut()
        .unwrap()
        .tree
        .clear();
    assert_eq!(
        s.save(SaveIntent {
            expected_etag: current.etag.clone(),
            workspace: tampered,
            confirm_points: vec![]
        })
        .unwrap_err(),
        "derived_source_read_only"
    );
    let mut tampered = current.workspace;
    tampered.instances[0].dbs[0].points[0].data_type = "BYTE".into();
    assert_eq!(
        s.save(SaveIntent {
            expected_etag: current.etag,
            workspace: tampered,
            confirm_points: vec![]
        })
        .unwrap_err(),
        "derived_structure_read_only"
    );
    s.store.shutdown().unwrap();
}

#[test]
fn real_ds_consumer_rejects_unsupported_sources_and_requires_explicit_same_name_udt() {
    let root =
        PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").unwrap()).join(configuration::uuid());
    let service = Configuration::new(Arc::new(Store::open(&root).unwrap()));
    let id = configuration::uuid();
    let state = service.get().unwrap();
    let mut workspace = state.workspace;
    workspace.instances.push(
        serde_json::from_value(json!({"id":id,"name":"Source negatives","port":30102})).unwrap(),
    );
    service
        .save(SaveIntent {
            expected_etag: state.etag,
            workspace,
            confirm_points: vec![],
        })
        .unwrap();
    let source = |fields: &str, standard: bool| {
        format!("DATA_BLOCK \"Selected\"\n{{ S7_Optimized_Access := '{}' }}\nVAR\n{}\nEND_VAR\nBEGIN\nEND_DATA_BLOCK",if standard{"FALSE"}else{"TRUE"},fields)
    };
    let file = |input: &str, text: String| ImportFile {
        input_id: input.into(),
        name: format!("{input}.db"),
        bytes: text.into_bytes(),
        lineage_id: None,
    };
    let before = service.get().unwrap();
    let mut deep = String::new();
    for level in 0..10 {
        deep.push_str(&format!(
            "TYPE \"Level{level}\" STRUCT Next : {}; END_STRUCT; END_TYPE\n",
            if level == 9 {
                "INT".into()
            } else {
                format!("\"Level{}\"", level + 1)
            }
        ));
    }
    deep.push_str(&source("Value : \"Level0\";", true));
    for text in [
        deep,
        source("Value : \"Missing\";", true),
        source("Value : UNKNOWN_TYPE;", true),
        source("Value : ARRAY[0..1,0..1] OF INT;", true),
        source("Value : ARRAY[0..1024] OF INT;", true),
        format!(
            "TYPE \"Cycle\" STRUCT Next : \"Cycle\"; END_STRUCT; END_TYPE\n{}",
            source("Value : \"Cycle\";", true)
        ),
    ] {
        let files = vec![file("input", text)];
        let scanned = source_import::preview(
            &service,
            ImportIntent {
                expected_etag: before.etag.clone(),
                instance_id: id.clone(),
                files: files.clone(),
                bindings: vec![],
            },
        )
        .unwrap();
        let db = scanned
            .declarations
            .iter()
            .find(|d| d["db"] == true)
            .unwrap();
        let closure = scanned
            .declarations
            .iter()
            .filter(|d| d["db"] == false)
            .map(|d| Declaration {
                input_id: d["inputId"].as_str().unwrap().into(),
                declaration_index: d["declarationIndex"].as_u64().unwrap() as usize,
            })
            .collect();
        assert!(source_import::preview(
            &service,
            ImportIntent {
                expected_etag: before.etag.clone(),
                instance_id: id.clone(),
                files,
                bindings: vec![BindingIntent {
                    db_id: None,
                    number: Some(71),
                    use_initials: false,
                    declaration: Declaration {
                        input_id: "input".into(),
                        declaration_index: db["declarationIndex"].as_u64().unwrap() as usize
                    },
                    udt_closure: closure
                }]
            }
        )
        .is_err());
        assert_eq!(service.get().unwrap().workspace, before.workspace);
    }
    assert!(matches!(source_import::preview(&service, ImportIntent {
        expected_etag:before.etag.clone(),instance_id:id.clone(),
        files:vec![file("optimized",source("Value : INT;",false))],
        bindings:vec![BindingIntent{db_id:None,number: Some(71), use_initials: false,declaration:Declaration{input_id:"optimized".into(),declaration_index:0},udt_closure:vec![]}]
    }), Err(e) if e == "optimized_access"));
    let files = vec![
        file("main", source("UnitValue : \"Unit\";", true)),
        file(
            "first",
            "TYPE \"Unit\" STRUCT First : INT; END_STRUCT; END_TYPE".into(),
        ),
        file(
            "second",
            "TYPE \"Unit\" STRUCT Second : REAL; END_STRUCT; END_TYPE".into(),
        ),
    ];
    for (chosen, expected) in [("first", "UnitValue.First"), ("second", "UnitValue.Second")] {
        let preview = source_import::preview(
            &service,
            ImportIntent {
                expected_etag: before.etag.clone(),
                instance_id: id.clone(),
                files: files.clone(),
                bindings: vec![BindingIntent {
                    db_id: None,
                    number: Some(71),
                    use_initials: false,
                    declaration: Declaration {
                        input_id: "main".into(),
                        declaration_index: 0,
                    },
                    udt_closure: vec![Declaration {
                        input_id: chosen.into(),
                        declaration_index: 0,
                    }],
                }],
            },
        )
        .unwrap()
        .preview
        .unwrap();
        assert_eq!(
            preview.workspace.instances[0].dbs[0].points[0].source_path,
            expected
        );
        assert_eq!(preview.workspace.instances[0].dbs[0].points.len(), 1);
    }
    assert!(source_import::preview(
        &service,
        ImportIntent {
            expected_etag: before.etag.clone(),
            instance_id: id.clone(),
            files,
            bindings: vec![BindingIntent {
                db_id: None,
                number: Some(71),
                use_initials: false,
                declaration: Declaration {
                    input_id: "main".into(),
                    declaration_index: 0
                },
                udt_closure: vec![
                    Declaration {
                        input_id: "first".into(),
                        declaration_index: 0
                    },
                    Declaration {
                        input_id: "second".into(),
                        declaration_index: 0
                    }
                ]
            }]
        }
    )
    .is_err());
    assert_eq!(service.get().unwrap().workspace, before.workspace);
    let oversized = ImportFile {
        input_id: "large".into(),
        name: "large.db".into(),
        bytes: vec![b' '; 1048577],
        lineage_id: None,
    };
    assert!(source_import::preview(
        &service,
        ImportIntent {
            expected_etag: before.etag,
            instance_id: id,
            files: vec![oversized],
            bindings: vec![]
        }
    )
    .is_err());
    let state = service.get().unwrap();
    let scan = |files: Vec<ImportFile>| {
        source_import::preview(
            &service,
            ImportIntent {
                expected_etag: state.etag.clone(),
                instance_id: state.workspace.instances[0].id.clone(),
                files,
                bindings: vec![],
            },
        )
    };
    let tiny = (0..128)
        .map(|n| file(&format!("tiny{n}"), source("Value : INT;", true)))
        .collect::<Vec<_>>();
    assert_eq!(scan(tiny.clone()).unwrap().declarations.len(), 128);
    let mut too_many = tiny;
    too_many.push(file("extra", source("Value : INT;", true)));
    assert!(scan(too_many).is_err());
    let mut padded = vec![b' '; 1048576];
    let declaration = source("Value : INT;", true).into_bytes();
    let tail = padded.len() - declaration.len();
    padded[tail..].copy_from_slice(&declaration);
    let exact = (0..4)
        .map(|n| ImportFile {
            input_id: format!("exact{n}"),
            name: format!("exact{n}.db"),
            bytes: padded.clone(),
            lineage_id: None,
        })
        .collect::<Vec<_>>();
    assert_eq!(scan(exact.clone()).unwrap().declarations.len(), 4);
    let mut over_batch = exact;
    over_batch.push(file("fifth", source("Value : INT;", true)));
    assert!(scan(over_batch).is_err());
    service.store.shutdown().unwrap();
}

#[test]
fn physical_reimport_requires_new_point_confirmation_before_real_apply() {
    use ds_runtime::{
        app::App,
        domain::layout as compiled,
        services::{
            apply::{self, ApplyConfirmation, ApplyIntent},
            configuration::Preview,
            layout::{self, LayoutIntent},
            naming::{self, NamesIntent},
        },
    };
    fn confirm(app: &App, p: Preview) {
        app.configuration
            .confirm(&p.kind, &p.token, &p.expected_etag, &p.candidate_sha256)
            .unwrap();
    }
    fn prove_layout_and_names(app: &App, id: &str, db: &str) {
        confirm(
            app,
            layout::preview(
                &app.configuration,
                LayoutIntent {
                    expected_etag: app.configuration.get().unwrap().etag,
                    instance_id: id.into(),
                    db_id: db.into(),
                    method: "standard".into(),
                    reason: String::new(),
                },
            )
            .unwrap(),
        );
        let s = app.configuration.get().unwrap();
        let point_ids = s.workspace.instances[0]
            .dbs
            .iter()
            .flat_map(|d| d.points.iter().map(|p| p.id.clone()))
            .collect();
        confirm(
            app,
            naming::preview(
                &app.configuration,
                NamesIntent {
                    expected_etag: s.etag,
                    instance_id: id.into(),
                    point_ids,
                    address_only: false,
                },
            )
            .unwrap(),
        );
    }
    fn confirm_points(app: &App) {
        let s = app.configuration.get().unwrap();
        let ids = s.workspace.instances[0]
            .dbs
            .iter()
            .flat_map(|d| d.points.iter().map(|p| p.id.clone()))
            .collect();
        app.configuration
            .save(SaveIntent {
                expected_etag: s.etag,
                workspace: s.workspace,
                confirm_points: ids,
            })
            .unwrap();
    }
    fn apply_intent(app: &App, id: &str) -> ApplyIntent {
        let s = app.configuration.get().unwrap();
        let published = app.configuration.store.publish(&s.etag).unwrap();
        ApplyIntent {
            expected_etag: s.etag,
            instance_id: id.into(),
            revision_id: published.revision_id.unwrap(),
            retention: "preserve_compatible_hold".into(),
        }
    }
    fn apply_latest(app: &App, id: &str) {
        let p = apply::preview(app, apply_intent(app, id)).unwrap();
        let r = apply::confirm(
            app,
            ApplyConfirmation {
                expected_etag: p.expected_etag,
                instance_id: id.into(),
                token: p.token,
                candidate_sha256: p.candidate_sha256,
                impact_sha256: p.details["impactSha256"].as_str().unwrap().into(),
            },
        )
        .unwrap();
        assert_eq!(r["result"], "loaded");
    }
    let root = PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").expect("owned root"))
        .join(configuration::uuid());
    let app = App::open(&root).unwrap();
    let id = configuration::uuid();
    let s = app.configuration.get().unwrap();
    let mut w = s.workspace;
    w.instances.push(
        serde_json::from_value::<InstanceConfig>(
            json!({"id":id,"name":"Confirmation regression","port":30102}),
        )
        .unwrap(),
    );
    app.configuration
        .save(SaveIntent {
            expected_etag: s.etag,
            workspace: w,
            confirm_points: vec![],
        })
        .unwrap();
    let text = |extra: &str| {
        format!("DATA_BLOCK \"One\"\n{{ S7_Optimized_Access := 'FALSE' }}\nVAR\nValue:INT; {extra}\nEND_VAR\nBEGIN\nEND_DATA_BLOCK\nDATA_BLOCK \"Two\"\n{{ S7_Optimized_Access := 'FALSE' }}\nVAR\nOther:INT;\nEND_VAR\nBEGIN\nEND_DATA_BLOCK\n").into_bytes()
    };
    let import = |db: Option<String>, number, lineage, bytes, both| {
        source_import::preview(
            &app.configuration,
            ImportIntent {
                expected_etag: app.configuration.get().unwrap().etag,
                instance_id: id.clone(),
                files: vec![ImportFile {
                    input_id: "batch".into(),
                    name: "confirmation.db".into(),
                    bytes,
                    lineage_id: lineage,
                }],
                bindings: if both {
                    vec![binding(db, 0, number), binding(None, 1, 90)]
                } else {
                    vec![binding(db, 0, number)]
                },
            },
        )
        .unwrap()
        .preview
        .unwrap()
    };
    confirm(&app, import(None, 71, None, text(""), true));
    let s = app.configuration.get().unwrap();
    let db = s.workspace.instances[0].dbs[0].id.clone();
    let other_id = s.workspace.instances[0].dbs[1].id.clone();
    prove_layout_and_names(&app, &id, &db);
    prove_layout_and_names(&app, &id, &other_id);
    confirm_points(&app);
    apply_latest(&app, &id);
    let before = app.configuration.get().unwrap();
    let baseline = before.workspace.instances[0].dbs[0].clone();
    let other = before.workspace.instances[0].dbs[1].clone();
    let lineage = before.workspace.source_versions[0].lineage_id.clone();
    // Ordinary saves use the same physical gate; display-only edits remain compatible.
    for change in ["number", "length", "address", "display"] {
        let mut w = before.workspace.clone();
        let d = &mut w.instances[0].dbs[0];
        match change {
            "number" => d.number = Some(72),
            "length" => d.length += 2,
            "address" => {
                d.length += 2;
                d.points[0].byte = Some(2)
            }
            _ => d.points[0].name.push_str("Display"),
        }
        let (_, prepared) = app
            .configuration
            .prepare(SaveIntent {
                expected_etag: before.etag.clone(),
                workspace: w,
                confirm_points: vec![],
            })
            .unwrap();
        let confirmations = &prepared.instances[0].dbs[0].points[0].confirmations;
        assert_eq!(
            confirmations.initial.is_some(),
            change == "display",
            "{change}"
        );
        assert_eq!(
            confirmations.policy.is_some(),
            change == "display",
            "{change}"
        );
        assert_eq!(prepared.instances[0].dbs[1], other);
    }
    // Exact F3: same bytes/lineage/point UUID, only the target DB number changes.
    let p = import(Some(db.clone()), 72, Some(lineage.clone()), text(""), false);
    assert_eq!(
        p.workspace.instances[0].dbs[0].points[0].id,
        baseline.points[0].id
    );
    assert_eq!(
        p.workspace.instances[0].dbs[0].points[0].policy,
        baseline.points[0].policy
    );
    assert!(p.workspace.instances[0].dbs[0].points[0]
        .confirmations
        .initial
        .is_none());
    assert!(p.workspace.instances[0].dbs[0].points[0]
        .confirmations
        .policy
        .is_none());
    assert_eq!(p.workspace.instances[0].dbs[1], other);
    confirm(&app, p);
    prove_layout_and_names(&app, &id, &db);
    assert!(compiled::compile(&app.configuration.get().unwrap().workspace.instances[0]).is_err());
    assert!(apply::preview(&app, apply_intent(&app, &id)).is_err());
    assert!(app
        .instance(&id)
        .unwrap()
        .context
        .owner
        .compiled()
        .dbs
        .contains_key(&71));
    confirm_points(&app);
    apply_latest(&app, &id);
    assert!(app
        .instance(&id)
        .unwrap()
        .context
        .owner
        .compiled()
        .dbs
        .contains_key(&72));
    // A new structural leaf invalidates retained points too; an identical reimport does not.
    let stable = app.configuration.get().unwrap();
    let same = import(Some(db.clone()), 72, Some(lineage.clone()), text(""), false);
    assert_eq!(same.workspace, stable.workspace);
    confirm(&app, same);
    let p = import(
        Some(db.clone()),
        72,
        Some(lineage),
        text("Added:BOOL;"),
        false,
    );
    assert_eq!(
        p.workspace.instances[0].dbs[0].points[0].id,
        baseline.points[0].id
    );
    assert!(p.workspace.instances[0].dbs[0].points.iter().all(|p| p
        .confirmations
        .initial
        .is_none()
        && p.confirmations.policy.is_none()));
    assert_eq!(p.workspace.instances[0].dbs[1], other);
    confirm(&app, p);
    prove_layout_and_names(&app, &id, &db);
    assert!(compiled::compile(&app.configuration.get().unwrap().workspace.instances[0]).is_err());
    confirm_points(&app);
    apply_latest(&app, &id);
    // 已确认的历史revision仍可回滚；它不继承当前draft的新地址上下文。
    let s = app.configuration.get().unwrap();
    let p = apply::preview(
        &app,
        ApplyIntent {
            expected_etag: s.etag,
            instance_id: id.clone(),
            revision_id: before.latest_revision.unwrap(),
            retention: "preserve_compatible_hold".into(),
        },
    )
    .unwrap();
    apply::confirm(
        &app,
        ApplyConfirmation {
            expected_etag: p.expected_etag,
            instance_id: id.clone(),
            token: p.token,
            candidate_sha256: p.candidate_sha256,
            impact_sha256: p.details["impactSha256"].as_str().unwrap().into(),
        },
    )
    .unwrap();
    assert!(app
        .instance(&id)
        .unwrap()
        .context
        .owner
        .compiled()
        .dbs
        .contains_key(&71));
    assert!(app.shutdown());
}

#[test]
fn lreal_remains_unsupported_in_ds_tia_import() {
    let root = PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").expect("owned root"))
        .join(configuration::uuid());
    let service = Configuration::new(Arc::new(Store::open(&root).unwrap()));
    let initial = service.get().unwrap();
    let mut workspace = initial.workspace;
    let instance_id = configuration::uuid();
    workspace.instances.push(
        serde_json::from_value(json!({"id":instance_id,"name":"LREAL compatibility","port":30102}))
            .unwrap(),
    );
    service
        .save(SaveIntent {
            expected_etag: initial.etag,
            workspace,
            confirm_points: vec![],
        })
        .unwrap();
    let before = service.get().unwrap();
    let intent = ImportIntent {
        expected_etag: before.etag.clone(),
        instance_id,
        files: vec![ImportFile {
            input_id: "batch".into(),
            name: "lreal.db".into(),
            lineage_id: None,
            bytes: include_bytes!("../../../data-acquisition-agent/src-tauri/tests/fixtures/source-import-lreal/lreal.db.txt").to_vec(),
        }],
        bindings: vec![binding(None, 0, 501)],
    };
    let analyzed = source_import::analyze(&service, intent.clone()).unwrap();
    assert_eq!(
        analyzed.declarations[0]["issues"],
        json!(["unsupported_type"])
    );
    assert!(source_import::preview(&service, intent)
        .err()
        .unwrap()
        .starts_with("unsupported_type"));
    assert_eq!(service.get().unwrap().workspace, before.workspace);
    drop(service);
    std::fs::remove_dir_all(root).unwrap();
}

#[test]
fn v2_two_pending_dbs_reopen_number_conflict_and_safe_initials() {
    let root =
        PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").unwrap()).join(configuration::uuid());
    let open = || Configuration::new(Arc::new(Store::open(&root).unwrap()));
    let service = open();
    let mut s = service.get().unwrap();
    let id = configuration::uuid();
    s.workspace
        .instances
        .push(serde_json::from_value(json!({"id":id,"name":"Synthetic","port":30102})).unwrap());
    service.store.save(&s.etag, s.workspace).unwrap();
    let etag = service.get().unwrap().etag;
    let request = |bytes, indices: &[usize], use_initials| ImportIntent {
        instance_id: id.clone(),
        expected_etag: etag.clone(),
        files: vec![ImportFile {
            input_id: "batch".into(),
            name: "units.db".into(),
            bytes,
            lineage_id: None,
        }],
        bindings: indices
            .iter()
            .map(|index| BindingIntent {
                number: None,
                use_initials,
                udt_closure: vec![],
                ..binding(None, *index, 1)
            })
            .collect(),
    };
    let big = source_import::preview(
        &service,
        request(
            include_bytes!("../../../shared/tia-import-core/fixtures/synthetic778.db").to_vec(),
            &[3],
            false,
        ),
    )
    .unwrap()
    .preview
    .unwrap();
    let db = &big.workspace.instances[0].dbs[0];
    assert_eq!((db.points.len(), db.length), (778, 4564));
    assert_eq!(big.details["changes"][0]["review"], true);
    let source_text = include_str!("../../../shared/tia-import-core/fixtures/synthetic778.db");
    let at = source_text.find("DATA_BLOCK").unwrap();
    let mut split = request(source_text.as_bytes()[at..].to_vec(), &[0], false);
    split.files.push(ImportFile {
        input_id: "definitions".into(),
        name: "types.udt".into(),
        bytes: source_text.as_bytes()[..at].to_vec(),
        lineage_id: None,
    });
    let separate = source_import::preview(&service, split)
        .unwrap()
        .preview
        .unwrap();
    let split_db = &separate.workspace.instances[0].dbs[0];
    assert_eq!(split_db.length, db.length);
    assert_eq!(split_db.points.len(), 778);
    for (left, right) in split_db.points.iter().zip(&db.points) {
        assert_eq!(
            (&left.source_path, &left.data_type, left.byte, left.bit),
            (&right.source_path, &right.data_type, right.byte, right.bit)
        );
    }
    assert_eq!(db.binding.as_ref().unwrap().default_strings.len(), 10);
    for rhs in ["32768", "2+2", "99; Value := 1", "RUN()"] {
        let bad = String::from_utf8(source(false))
            .unwrap()
            .replace(":= 99", &format!(":= {rhs}"))
            .into_bytes();
        assert!(source_import::preview(&service, request(bad, &[1, 2], true)).is_err());
    }
    assert_eq!(service.get().unwrap().etag, etag);
    let p = source_import::preview(&service, request(source(false), &[1, 2], true))
        .unwrap()
        .preview
        .unwrap();
    assert_eq!(
        p.workspace.instances[0].dbs[0].points[0].policy.initial,
        Some(json!(99))
    );
    service
        .confirm("import", &p.token, &etag, &p.candidate_sha256)
        .unwrap();
    service.store.shutdown().unwrap();
    drop(service);
    let service = open();
    let mut saved = service.get().unwrap();
    assert_eq!(saved.workspace, p.workspace);
    assert_eq!(p.details["changes"][1]["byteAfter"], 0);
    assert_eq!(saved.workspace.instances[0].dbs[0].points[1].bit, Some(0));
    let mut edit = saved.workspace.clone();
    let d = &mut edit.instances[0].dbs[0];
    d.points[1].byte = Some(16);
    d.points[1].manual_reason = "synthetic override".into();
    let mut update = request(
        String::from_utf8(source(false))
            .unwrap()
            .replace("VAR\nValue:", "VAR\nPrefix:INT; Value:")
            .into_bytes(),
        &[1],
        false,
    );
    update.bindings[0].db_id = Some(d.id.clone());
    update.expected_etag = service.store.save(&saved.etag, edit).unwrap().etag;
    let shifted = source_import::preview(&service, update)
        .unwrap()
        .preview
        .unwrap();
    let moved = &shifted.workspace.instances[0].dbs[0];
    assert_eq!(moved.points[1].byte, Some(2));
    assert_eq!(moved.points[2].byte, Some(16));
    assert!(moved.address_confirmation.is_none());
    saved.etag = service
        .store
        .save(&shifted.expected_etag, saved.workspace.clone())
        .unwrap()
        .etag;
    let i = &mut saved.workspace.instances[0];
    assert_eq!(i.dbs.len(), 2);
    assert!(i.dbs.iter().all(|d| d.number.is_none()));
    assert!(ds_runtime::domain::layout::compile(i).is_err());
    assert!(service.store.publish(&saved.etag).is_err());
    for d in &mut i.dbs {
        d.number = Some(77);
    }
    assert!(service
        .store
        .save(&saved.etag, saved.workspace.clone())
        .is_err());
    saved.workspace.instances[0].dbs[1].number = Some(78);
    service
        .save(SaveIntent {
            expected_etag: saved.etag,
            workspace: saved.workspace,
            confirm_points: vec![],
        })
        .unwrap();
    assert_eq!(
        service.get().unwrap().workspace.instances[0].dbs[0].id,
        p.workspace.instances[0].dbs[0].id
    );
    use ds_runtime::{
        domain::{image::Image, layout, request::Source},
        services::{layout as addr, naming},
    };
    let snapshot = service.get().unwrap();
    assert_eq!(
        snapshot.workspace.instances[0].dbs[0].points[0].name,
        "DB77_Value_Int"
    );
    let finish = |p: ds_runtime::services::configuration::Preview| {
        service
            .confirm(&p.kind, &p.token, &p.expected_etag, &p.candidate_sha256)
            .unwrap()
    };
    let mut etag = snapshot.etag;
    for db in &snapshot.workspace.instances[0].dbs {
        etag = finish(
            addr::preview(
                &service,
                addr::LayoutIntent {
                    expected_etag: etag,
                    instance_id: id.clone(),
                    db_id: db.id.clone(),
                    method: "standard".into(),
                    reason: String::new(),
                },
            )
            .unwrap(),
        )
        .etag;
    }
    let point_ids: Vec<_> = snapshot.workspace.instances[0]
        .dbs
        .iter()
        .flat_map(|d| &d.points)
        .map(|p| p.id.clone())
        .collect();
    let saved = finish(
        naming::preview(
            &service,
            naming::NamesIntent {
                instance_id: id.clone(),
                expected_etag: etag,
                point_ids: point_ids.clone(),
                address_only: false,
            },
        )
        .unwrap(),
    );
    let saved = service
        .save(SaveIntent {
            expected_etag: saved.etag,
            workspace: service.get().unwrap().workspace,
            confirm_points: point_ids,
        })
        .unwrap();
    let rev = service
        .store
        .publish(&saved.etag)
        .unwrap()
        .revision_id
        .unwrap();
    let compiled = layout::compile(&service.store.revision(&rev).unwrap().instances[0]).unwrap();
    let image = Image::new(&compiled, 1, 1, rev, Source::Initialize);
    assert_eq!(&image.dbs[&77].bytes[..2], &99i16.to_be_bytes());
}

#[test]
fn manual_minimum_counts_disabled_string_and_regions_and_never_auto_shrinks() {
    let root =
        PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").unwrap()).join(configuration::uuid());
    let service = Configuration::new(Arc::new(Store::open(&root).unwrap()));
    let mut s = service.get().unwrap();
    let points=[("BOOL",0),("INT",2),("REAL",4),("STRING[10]",8)].map(|(ty,byte)|json!({"id":configuration::uuid(),"name":format!("p{byte}"),"dataType":ty,"byte":byte,"bit":(ty=="BOOL").then_some(0),"manual":true,"enabled":false}));
    s.workspace.instances.push(serde_json::from_value(json!({"id":configuration::uuid(),"name":"Manual","port":30102,"dbs":[{"id":configuration::uuid(),"name":"Draft","number":null,"manual":true,"length":0,"autoLength":true,"points":points}]})).unwrap());
    let save = |s: ds_runtime::infrastructure::config_store::Snapshot| {
        service
            .save(SaveIntent {
                expected_etag: s.etag,
                workspace: s.workspace,
                confirm_points: vec![],
            })
            .unwrap();
        service.get().unwrap()
    };
    let mut s = save(s);
    assert_eq!(s.workspace.instances[0].dbs[0].length, 20);
    s.workspace.instances[0].dbs[0].points[2].byte = Some(100);
    let mut s = save(s);
    assert_eq!(s.workspace.instances[0].dbs[0].length, 104);
    s.workspace.instances[0].dbs[0].points.remove(2);
    let s = save(s);
    let db = &s.workspace.instances[0].dbs[0];
    assert_eq!(db.length, 104);
    assert_eq!(
        ds_runtime::services::configuration::minimum_length(db).unwrap(),
        20
    );

    let mut db = db.clone();
    db.regions.push(configuration::RegionPolicy {
        id: configuration::uuid(),
        first_bit: 800,
        bit_length: 1,
        policy: Default::default(),
    });
    assert_eq!(
        ds_runtime::services::configuration::minimum_length(&db).unwrap(),
        101
    );
    db.points[1].byte = Some(65535);
    assert!(ds_runtime::services::configuration::minimum_length(&db).is_err());
}

fn qa1_case() -> (Configuration, ImportIntent) {
    let root =
        PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").unwrap()).join(configuration::uuid());
    let service = Configuration::new(Arc::new(Store::open(&root).unwrap()));
    let mut state = service.get().unwrap();
    let id = configuration::uuid();
    state
        .workspace
        .instances
        .push(serde_json::from_value(json!({"id":id,"name":"Synthetic","port":30102})).unwrap());
    let saved = service.store.save(&state.etag, state.workspace).unwrap();
    (
        service,
        ImportIntent {
            expected_etag: saved.etag,
            instance_id: id,
            files: vec![ImportFile {
                input_id: "batch".into(),
                lineage_id: None,
                name: "test.db".into(),
                bytes: qa1_bytes("value:INT;"),
            }],
            bindings: vec![BindingIntent {
                number: None,
                ..binding(None, 0, 1)
            }],
        },
    )
}
fn qa1_bytes(field: &str) -> Vec<u8> {
    format!("DATA_BLOCK \"A\" {{ S7_Optimized_Access := 'FALSE' }} VAR\n{field}\nEND_VAR BEGIN END_DATA_BLOCK\nDATA_BLOCK \"B\" {{ S7_Optimized_Access := 'FALSE' }} VAR ok:BOOL; END_VAR BEGIN END_DATA_BLOCK").into_bytes()
}
#[test]
fn qa1_replaced_import_never_commits() {
    let (s, mut input) = qa1_case();
    let preview = |v| source_import::preview(&s, v).unwrap().preview.unwrap();
    let confirm = |p: &ds_runtime::services::configuration::Preview| {
        s.confirm("import", &p.token, &p.expected_etag, &p.candidate_sha256)
    };
    let a = preview(input.clone());
    input.files[0].bytes = qa1_bytes("other:INT;");
    let b = preview(input.clone());
    assert!(confirm(&a).is_err());
    assert_eq!(s.get().unwrap().etag, input.expected_etag);
    source_import::analyze(&s, input.clone()).unwrap();
    assert!(confirm(&b).is_err());
    let c = preview(input.clone());
    let mut invalid = input.clone();
    invalid.files[0].bytes = qa1_bytes("x:ARRAY[0..256] OF STRING;");
    assert!(source_import::preview(&s, invalid).is_err());
    assert!(confirm(&c).is_err());
    confirm(&preview(input)).unwrap();
    assert_eq!(
        s.get().unwrap().workspace.instances[0].dbs[0].points[0].source_path,
        "other"
    );
}
#[test]
fn qa1_abandoned_imports_bounded_and_cancelled() {
    let (s, input) = qa1_case();
    let other = s
        .preview(
            "names",
            &input.expected_etag,
            s.get().unwrap().workspace,
            json!({}),
        )
        .unwrap();
    for _ in 0..12 {
        source_import::preview(&s, input.clone()).unwrap();
    }
    for _ in 0..12 {
        let p = source_import::preview(&s, input.clone())
            .unwrap()
            .preview
            .unwrap();
        s.finish_preview(&p.token);
        assert!(s
            .confirm("import", &p.token, &p.expected_etag, &p.candidate_sha256)
            .is_err());
    }
    assert!(s
        .pending_candidate(
            "names",
            &other.token,
            &other.expected_etag,
            &other.candidate_sha256
        )
        .is_ok());
    assert_eq!(s.get().unwrap().etag, input.expected_etag);
}
#[test]
fn qa1_scan_and_preview_locate_overflow_and_allow_clean_sibling() {
    for (field, code, path) in [
        (
            "x:ARRAY[0..1023] OF STRUCT y:ARRAY[1..5] OF INT; END_STRUCT;",
            "leaf_limits",
            "x[0].y",
        ),
        ("x:ARRAY[0..256] OF STRING;", "layout_overflow", "x[256]"),
    ] {
        let (s, mut input) = qa1_case();
        input.files[0].bytes = qa1_bytes(field);
        let scan = source_import::analyze(&s, input.clone()).unwrap();
        let issue = &scan.declarations[0]["dependencyIssues"][0];
        assert_eq!(issue["code"], code);
        assert_eq!(issue["file"], "test.db");
        assert_eq!(issue["line"], 2);
        assert_eq!(issue["path"], path);
        let err = source_import::preview(&s, input.clone()).err().unwrap();
        assert!(
            err.starts_with(code) && err.contains("test.db") && err.contains(path),
            "{err}"
        );
        let reply = ds_runtime::config::workspace::Response::from_result(Err(err), false);
        assert_eq!(reply.error_code.as_deref(), Some(code));
        assert_eq!(reply.data.as_ref(), Some(issue));
        input.bindings[0].declaration.declaration_index = 1;
        let p = source_import::preview(&s, input).unwrap().preview.unwrap();
        assert_eq!(p.workspace.instances[0].dbs[0].name, "B");
    }
}

#[test]
fn whole_db_review_fills_only_missing_names_and_reopens_atomically() {
    use ds_runtime::services::layout::{preview, LayoutIntent};
    let root =
        PathBuf::from(std::env::var_os("DS_TEST_RUN_ROOT").unwrap()).join(configuration::uuid());
    let open = || Configuration::new(Arc::new(Store::open(&root).unwrap()));
    let service = open();
    let mut state = service.get().unwrap();
    let id = configuration::uuid();
    state
        .workspace
        .instances
        .push(serde_json::from_value(json!({"id":id,"name":"Review","port":30102})).unwrap());
    service.store.save(&state.etag, state.workspace).unwrap();
    let input = r#"TYPE Unit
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
    let imported = source_import::preview(
        &service,
        ImportIntent {
            instance_id: id.clone(),
            expected_etag: service.get().unwrap().etag,
            files: vec![ImportFile {
                input_id: "batch".into(),
                name: "review.db".into(),
                bytes: input.as_bytes().to_vec(),
                lineage_id: None,
            }],
            bindings: vec![BindingIntent {
                number: None,
                ..binding(None, 1, 40)
            }],
        },
    )
    .unwrap()
    .preview
    .unwrap();
    service
        .confirm(
            "import",
            &imported.token,
            &imported.expected_etag,
            &imported.candidate_sha256,
        )
        .unwrap();
    let mut numbered = service.get().unwrap();
    numbered.workspace.instances[0].dbs[0].number = Some(40);
    service
        .save(SaveIntent {
            expected_etag: numbered.etag,
            workspace: numbered.workspace,
            confirm_points: vec![],
        })
        .unwrap();
    let original = service.get().unwrap();
    let db = &original.workspace.instances[0].dbs[0];
    assert_eq!((db.length, db.points.len()), (5052, 778));
    assert_eq!(db.points.iter().filter(|p| p.name.is_empty()).count(), 775);
    let intent = |etag: &str, method: &str, reason: &str| LayoutIntent {
        expected_etag: etag.into(),
        instance_id: id.clone(),
        db_id: db.id.clone(),
        method: method.into(),
        reason: reason.into(),
    };
    for method in ["standard", "missing_names", "review"] {
        assert!(preview(&service, intent(&original.etag, method, " ")).is_err());
    }
    let p = preview(&service, intent(&original.etag, "review", "fixture")).unwrap();
    assert_eq!(p.details["generated"].as_object().unwrap().len(), 775);
    assert_eq!(p.details["theoreticalLength"], 5052);
    assert_eq!(service.get().unwrap().workspace, original.workspace);
    let instance = &p.workspace.instances[0];
    assert!(instance.names_confirmation.is_some());
    let after = &instance.dbs[0];
    let mut names = std::collections::BTreeSet::new();
    for (old, new) in db.points.iter().zip(&after.points) {
        let mut expected = old.clone();
        if old.name.is_empty() {
            let suffix = match old.data_type.as_str() {
                "BOOL" => "Bool",
                "INT" => "Int",
                "REAL" => "Real",
                "STRING[254]" => "String",
                _ => unreachable!(),
            };
            let bit = old.bit.map(|n| format!("_{n}")).unwrap_or_default();
            expected.name = format!("DB40_B{}{bit}_{suffix}", old.byte.unwrap());
        }
        assert_eq!(new, &expected);
        assert!(names.insert(&new.name));
    }
    assert_eq!(
        after.address_confirmation.as_ref().unwrap().reason,
        "fixture"
    );
    assert!(service
        .confirm("layout", &p.token, &p.expected_etag, "wrong")
        .is_err());
    service
        .confirm("layout", &p.token, &p.expected_etag, &p.candidate_sha256)
        .unwrap();
    assert!(service
        .confirm("layout", &p.token, &p.expected_etag, &p.candidate_sha256)
        .is_err());
    service.store.shutdown().unwrap();
    drop(service);
    let service = open();
    let mut v = service.get().unwrap();
    assert_eq!(v.workspace, p.workspace);
    assert!(preview(&service, intent(&v.etag, "review", "again")).is_err());
    assert!(preview(&service, intent(&v.etag, "missing_names", "")).is_err());
    // 从旧的人工确认入口进入，仅补名也必须得到相同点表和原始核对依据。
    service
        .store
        .save(&v.etag, original.workspace.clone())
        .unwrap();
    let manual = preview(
        &service,
        intent(&service.get().unwrap().etag, "manual", "fixture"),
    )
    .unwrap();
    service
        .confirm(
            "layout",
            &manual.token,
            &manual.expected_etag,
            &manual.candidate_sha256,
        )
        .unwrap();
    let fill = preview(
        &service,
        intent(&service.get().unwrap().etag, "missing_names", ""),
    )
    .unwrap();
    assert_eq!(fill.details["generated"].as_object().unwrap().len(), 775);
    assert_eq!(fill.workspace, p.workspace);
    service
        .confirm(
            "layout",
            &fill.token,
            &fill.expected_etag,
            &fill.candidate_sha256,
        )
        .unwrap();
    v = service.get().unwrap();
    assert_eq!(v.workspace, p.workspace);
    // 已走旧版整块人工确认的导入草稿，独立补名不重写地址、原依据或人工名。
    let i = &mut v.workspace.instances[0];
    i.names_confirmation = None;
    let pts = &mut i.dbs[0].points;
    pts[0].name.clear();
    pts[1].name = "RetainedName".into();
    pts[1].manual_name = true;
    service.store.save(&v.etag, v.workspace).unwrap();
    let v = service.get().unwrap();
    let p = preview(&service, intent(&v.etag, "missing_names", "")).unwrap();
    let mut expected = v.workspace.instances[0].dbs[0].clone();
    expected.points[0].name = after.points[0].name.clone();
    assert_eq!(p.workspace.instances[0].dbs[0], expected);
    let mut conflict = v.workspace.clone();
    conflict.instances[0].dbs[0].points[1].name = after.points[0].name.clone();
    service.store.save(&v.etag, conflict).unwrap();
    assert!(service
        .confirm("layout", &p.token, &p.expected_etag, &p.candidate_sha256)
        .is_err());
    let saved = service.get().unwrap();
    assert!(preview(&service, intent(&saved.etag, "missing_names", "")).is_err());
    assert_eq!(service.get().unwrap().etag, saved.etag);
    service.store.shutdown().unwrap();
}

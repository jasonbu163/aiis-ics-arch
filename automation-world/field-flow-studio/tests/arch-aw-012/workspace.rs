//! ARCH-AW-012 原始流程、隔离导入和审计来源的无外部 I/O 回归。
use super::*;
use crate::services::ca_node_test::{preview, run, FakeOutcome, Intent};
use std::{fs, time::Duration};

const FLOW: &[u8] = include_bytes!("../arch-aw-009/status-gate-native-export.json");
const DS: &[u8] = include_bytes!("../../src-tauri/tests/fixtures/arch-aw-009/DS-raw.json");

struct Fixture(PathBuf);
impl Fixture {
    fn new() -> Self {
        let root = std::env::temp_dir().join(format!("aw012-{}", Uuid::new_v4()));
        fs::create_dir(&root).unwrap();
        Self(root)
    }

    fn file(&self, name: &str, bytes: &[u8]) -> PathBuf {
        let path = self.0.join(name);
        fs::write(&path, bytes).unwrap();
        path
    }
}
impl Drop for Fixture {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn import_catalog(workspace: &Workspace, fixture: &Fixture) {
    let preview = workspace
        .preview_catalog(fixture.file("ds.json", DS), DS)
        .unwrap();
    workspace
        .import_catalog(preview["token"].as_str().unwrap(), "plc_line_a")
        .unwrap();
}

fn bind_point(workspace: &Workspace, source: &str, reference: &str) {
    let point_id = workspace.snapshot().unwrap().catalogs[0]
        .point(source)
        .unwrap()
        .1
        .id
        .clone();
    workspace
        .bind(Binding::Point {
            id: "plc_line_a".into(),
            point_id,
            alias: reference.into(),
        })
        .unwrap();
}

fn bind_http(workspace: &Workspace) {
    workspace
        .bind(Binding::Http {
            id: "backend_api".into(),
            target: HttpBinding {
                base_url: "https://fixture.invalid".into(),
                headers: BTreeMap::new(),
            },
        })
        .unwrap();
}

fn reasons(workspace: &Workspace, doc: &Document) -> Vec<&'static str> {
    workspace
        .validate(doc)
        .unwrap()
        .into_iter()
        .filter_map(|issue| issue.resource_reason)
        .collect()
}

#[test]
fn import_uses_latest_bindings_and_original_preview() {
    let fixture = Fixture::new();
    let workspace = Workspace::open(fixture.0.clone(), true).unwrap();
    let doc: Document = checked_json(FLOW).unwrap();
    let path = fixture.file("flow.json", FLOW);
    let pending = workspace.preview_flow(path.clone(), FLOW).unwrap();
    assert_eq!(pending["file_sha256"], sha(FLOW));
    assert_eq!(reasons(&workspace, &doc), ["missing_plc", "missing_http"]);

    import_catalog(&workspace, &fixture);
    assert_eq!(reasons(&workspace, &doc), ["missing_point", "missing_http"]);
    let mut wrong = doc.clone();
    let NodeBody::Read(node) = &mut wrong.flow.nodes[0].body else {
        panic!("first node is the fixture read")
    };
    node.point_ref = "Ready".into();
    assert_eq!(
        reasons(&workspace, &wrong),
        ["point_type_mismatch", "missing_http"]
    );

    bind_point(&workspace, "Count", "task_status");
    assert_eq!(reasons(&workspace, &doc), ["missing_http"]);
    bind_http(&workspace);
    assert!(workspace.validate(&doc).unwrap().is_empty());
    let original = workspace
        .import_flow(pending["token"].as_str().unwrap(), None)
        .unwrap();
    assert_eq!(original.bytes(), FLOW);
    let duplicate = workspace.preview_flow(path.clone(), FLOW).unwrap();
    assert_eq!(duplicate["status"], "identical");
    workspace
        .import_flow(duplicate["token"].as_str().unwrap(), None)
        .unwrap();
    assert_eq!(workspace.snapshot().unwrap().flows.len(), 1);

    let pending = workspace.preview_flow(path.clone(), FLOW).unwrap();
    fs::write(&path, br#"{}"#).unwrap();
    assert_eq!(
        workspace
            .import_flow(pending["token"].as_str().unwrap(), None)
            .err()
            .as_deref(),
        Some("source_changed")
    );
    fs::write(&path, FLOW).unwrap();
    let pending = workspace.preview_flow(path, FLOW).unwrap();
    let token = pending["token"].as_str().unwrap();
    workspace.tokens.lock().unwrap().get_mut(token).unwrap().0 =
        Instant::now() - Duration::from_secs(301);
    assert_eq!(
        workspace.import_flow(token, None).err().as_deref(),
        Some("preview_expired")
    );
}

#[test]
fn conflicting_source_requires_unused_id_for_copy() {
    let fixture = Fixture::new();
    let workspace = Workspace::open(fixture.0.clone(), true).unwrap();
    import_catalog(&workspace, &fixture);
    bind_point(&workspace, "Count", "task_status");
    bind_http(&workspace);
    let original = workspace
        .preview_flow(fixture.file("original.json", FLOW), FLOW)
        .unwrap();
    workspace
        .import_flow(original["token"].as_str().unwrap(), None)
        .unwrap();
    let mut changed: Document = checked_json(FLOW).unwrap();
    changed.flow.trigger.interval_ms = 1100;
    let changed_bytes = serde_json::to_vec(&changed).unwrap();
    let path = fixture.file("conflicting.json", &changed_bytes);
    for (copy_id, message) in [
        (None, "flow_revision_conflict"),
        (Some("status_gate".into()), "flow_identity_conflict"),
    ] {
        let conflict = workspace
            .preview_flow(path.clone(), &changed_bytes)
            .unwrap();
        assert_eq!(conflict["status"], "conflict");
        assert_eq!(
            workspace
                .import_flow(conflict["token"].as_str().unwrap(), copy_id)
                .err()
                .as_deref(),
            Some(message)
        );
    }
    let conflict = workspace
        .preview_flow(path.clone(), &changed_bytes)
        .unwrap();
    let copy = workspace
        .import_flow(
            conflict["token"].as_str().unwrap(),
            Some("status_gate_copy".into()),
        )
        .unwrap();
    assert_eq!(copy.document.flow.flow_id, "status_gate_copy");
    assert_eq!(copy.document.flow.revision, 1);
    assert_eq!(copy.document.flow.trigger.interval_ms, 1100);
    assert_eq!(workspace.get_flow("status_gate", 1).unwrap().bytes(), FLOW);

    let conflict = workspace.preview_flow(path, &changed_bytes).unwrap();
    assert_eq!(
        workspace
            .import_flow(
                conflict["token"].as_str().unwrap(),
                Some("status_gate_copy".into())
            )
            .err()
            .as_deref(),
        Some("flow_identity_conflict")
    );
    let original = workspace
        .preview_flow(fixture.file("original.json", FLOW), FLOW)
        .unwrap();
    assert_eq!(original["status"], "identical");
    workspace
        .import_flow(original["token"].as_str().unwrap(), None)
        .unwrap();
    assert_eq!(workspace.snapshot().unwrap().flows.len(), 2);
}

fn simulated_read(doc: Document) -> Intent {
    Intent {
        flow_id: doc.flow.flow_id.clone(),
        revision: doc.flow.revision,
        node: doc.flow.nodes[0].clone(),
        document: doc,
        real: false,
        timeout_ms: 3000,
        inputs: BTreeMap::new(),
        sample: Some(serde_json::from_value(json!({"type":"int16","value":1})).unwrap()),
        fake_outcome: Some(FakeOutcome::Success),
    }
}

#[test]
fn test_receipt_freezes_version_source_and_rejects_stale_preview() {
    let fixture = Fixture::new();
    let workspace = Workspace::open(fixture.0.clone(), true).unwrap();
    import_catalog(&workspace, &fixture);
    bind_point(&workspace, "Count", "task_status");
    bind_http(&workspace);
    let doc: Document = checked_json(FLOW).unwrap();

    let unsaved = preview(&workspace, simulated_read(doc.clone())).unwrap();
    assert_eq!(unsaved["version_source"], "unsaved");
    workspace.save_flow(doc.clone(), 0).unwrap();
    assert_eq!(
        run(&workspace, unsaved["token"].as_str().unwrap(), false),
        Err("preview_stale".into())
    );
    let saved = preview(&workspace, simulated_read(doc.clone())).unwrap();
    let receipt = run(&workspace, saved["token"].as_str().unwrap(), false).unwrap();
    assert_eq!(receipt["version_source"], "saved");
    assert_eq!(receipt["output"]["value"], 1);
    assert_eq!(receipt["actual_io"], false);

    let mut changed = doc;
    changed.flow.trigger.interval_ms = 1200;
    let draft = preview(&workspace, simulated_read(changed.clone())).unwrap();
    let receipt = run(&workspace, draft["token"].as_str().unwrap(), false).unwrap();
    assert_eq!(receipt["version_source"], "based_on_revision");
    assert_eq!(receipt["revision"], 1);
    workspace.save_flow(changed, 1).unwrap();
    let mut new_identity = workspace.get_flow("status_gate", 1).unwrap().document;
    new_identity.flow.flow_id = "renamed_draft".into();
    let draft = preview(&workspace, simulated_read(new_identity)).unwrap();
    let renamed = run(&workspace, draft["token"].as_str().unwrap(), false).unwrap();
    assert_eq!(renamed["flow_id"], "renamed_draft");
    assert_eq!(renamed["version_source"], "unsaved");
    let old_receipt = json!({"id":"old-result","flow_id":"status_gate","revision":1,
        "node_id":"read_status","mode":"simulate","status":"completed","actual_io":false});
    workspace
        .update(|data| {
            data.tests.insert(0, old_receipt.clone());
            Ok(())
        })
        .unwrap();
    drop(workspace);
    let reopened = Workspace::open(fixture.0.clone(), true).unwrap();
    let data = reopened.snapshot().unwrap();
    assert_eq!(data.tests.len(), 4);
    assert_eq!(data.tests[0], old_receipt);
    assert!(data.tests[0].get("version_source").is_none());
    assert_eq!(data.tests[2], receipt);
    assert_eq!(data.tests[3], renamed);
}

//! 第二版与预先固定的合成清单逐叶对照，初值永不执行。
use aiis_tia_import_core::*;
fn catalog(text: &str) -> (SourceCatalog, DeclarationRef) {
    let c = scan_sources(
        &[SourceInput {
            input_id: "1".into(),
            name: "fixture.db".into(),
            bytes: text.as_bytes().to_vec(),
        }],
        ImportProfile::TiaSubsetV2,
    )
    .unwrap();
    let db = c.declarations.iter().find(|(_, d)| d.db).unwrap().0.clone();
    (c, db)
}
fn source(fields: &str, body: &str) -> (SourceCatalog, DeclarationRef) {
    catalog(&format!("DATA_BLOCK \"Test\" {{ S7_Optimized_Access := 'FALSE' }} VAR\n{fields}\nEND_VAR BEGIN {body} END_DATA_BLOCK"))
}
#[test]
fn full_manifest() {
    let (c, db) = catalog(include_str!("../fixtures/synthetic778.db"));
    let plan = resolve_udt_dependencies(&c, &db, &[]).unwrap();
    assert_eq!(plan.closure.len(), 3);
    let x = expand_db(&c, &db, &plan.closure).unwrap();
    assert!(requires_layout_review(&x.tree));
    assert_eq!(x.leaves.len(), 778);
    assert_eq!(
        x.leaves
            .iter()
            .filter(|l| l.default_string_capacity)
            .count(),
        10
    );
    for (ty, count) in [("BOOL", 34), ("INT", 481), ("REAL", 251), ("STRING", 12)] {
        assert_eq!(
            x.leaves
                .iter()
                .filter(|l| l.data_type.starts_with(ty))
                .count(),
            count
        );
    }
    let plan = layout_standard(&x, LayoutProfile::SiemensStep7V20StandardWordV2).unwrap();
    assert_eq!(plan.length, 4564);
    let mut manifest = String::new();
    for (l, a) in x.leaves.iter().zip(plan.leaves) {
        assert_eq!(l.path, a.path);
        manifest += &format!(
            "{}\t{}\t{}\t{}\t{}\n",
            l.path,
            l.data_type,
            a.byte,
            a.bit.map_or("-".into(), |b| b.to_string()),
            width(&l.data_type).unwrap()
        );
    }
    assert_eq!(manifest, include_str!("../fixtures/synthetic778.tsv"));
}
#[test]
fn safe_values_only() {
    let fields = "a:INT:=-4; b:STRING[3]:='ok'; flags:ARRAY[-1..1] OF BOOL; c:REAL;";
    let (c, db) = source(fields, "a:=3; flags[-1]:=true;");
    let v = preview_initials(&c, &db, &[]).unwrap();
    assert_eq!(
        v.iter()
            .map(|x| (x.value.as_str(), x.origin))
            .collect::<Vec<_>>(),
        [
            ("3", "assignment"),
            ("ok", "declaration"),
            ("true", "assignment"),
            ("false", "default"),
            ("false", "default"),
            ("0", "default")
        ]
    );
    for body in [
        "a:=1; a:=2;",
        "a:=32768;",
        "a:=call(1);",
        "a:=1+2;",
        "b:='abcd';",
        "b:='中文';",
        "flags[2]:=true;",
        "c:=NaN;",
        "a:=1",
        "nope;",
    ] {
        let (c, db) = source(fields, body);
        assert!(expand_db(&c, &db, &[]).is_ok());
        assert!(preview_initials(&c, &db, &[]).is_err(), "{body}");
    }
}
#[test]
fn preflight_and_locations() {
    for fields in [
        "x:ARRAY[0..2,0..1] OF INT;",
        "x:ARRAY[1..1024] OF STRUCT y:ARRAY[1..5] OF INT; END_STRUCT;",
        "x:STRING[255];",
        "x:ARRAY[0..1024] OF INT;",
    ] {
        let (c, db) = source(fields, "");
        let e = &expand_db(&c, &db, &[]).unwrap_err()[0];
        assert_eq!(e.file, "fixture.db");
        assert_eq!(e.line, 2);
        assert!(e.path.contains("x"));
    }
    let (c, db) = source("x:\"Missing\";", "");
    let e = &resolve_udt_dependencies(&c, &db, &[]).unwrap().issues[0].diagnostic;
    assert_eq!((&*e.file, e.line, &*e.path), ("fixture.db", 2, "x"));
}
#[test]
fn layout_boundary_and_word_padding() {
    for (count, expected) in [(256, Some(65536)), (257, None)] {
        let (c, db) = source(&format!("s:ARRAY[1..{count}] OF STRING;"), "");
        let x = expand_db(&c, &db, &[]).unwrap();
        assert_eq!(
            layout_standard(&x, LayoutProfile::SiemensStep7V20StandardWordV2)
                .ok()
                .map(|p| p.length),
            expected
        );
        assert!(layout_standard(&x, LayoutProfile::SiemensStep7V20StandardWordV1).is_err());
    }
    let (c, db) = source("a:BOOL; b:INT; c:REAL; d:STRING[10]; e:BOOL;", "");
    let x = expand_db(&c, &db, &[]).unwrap();
    let p = layout_standard(&x, LayoutProfile::SiemensStep7V20StandardWordV2).unwrap();
    assert_eq!(p.length, 22);
    assert_eq!(
        p.leaves.iter().map(|l| l.byte).collect::<Vec<_>>(),
        [0, 2, 4, 8, 20]
    );
}
#[test]
fn quoted_names_and_nested_struct_initial() {
    let (c,db)=source("items:ARRAY[1..2] OF STRUCT \"END_STRUCT\":INT:=2; \"内-层\":ARRAY[-1..1] OF STRING[254]; END_STRUCT;", "items[2].\"内-层\"[-1]:='abc';");
    let x = expand_db(&c, &db, &[]).unwrap();
    assert!(x.leaves.iter().all(|l| !l.default_string_capacity));
    let values = preview_initials(&c, &db, &[]).unwrap();
    assert_eq!(values[4].value, "2");
    assert_eq!(values[5].value, "abc");
}
#[test]
fn exported_struct_with_version_bom_crlf_and_symbol_paths() {
    let text = r#"TYPE "Inner"
VERSION : 0.1
 STRUCT
   "温度#/%" { S7_SetPoint := 'True' } : REAL := -1.25;
 END_STRUCT;
END_TYPE
TYPE "Outer"
VERSION : 0.1
 STRUCT
   items : ARRAY[-1..1] OF "Inner";
 END_STRUCT;
END_TYPE
DATA_BLOCK "示例"
{ S7_Optimized_Access := 'FALSE' }
VERSION : 0.1
 STRUCT
   groups : ARRAY[2..3] OF "Outer";
 END_STRUCT;
BEGIN
 groups[3].items[-1]."温度#/%" := 12.75;
END_DATA_BLOCK
"#;
    let (c, db) = catalog(&format!("\u{feff}{}", text.replace('\n', "\r\n")));
    let deps = resolve_udt_dependencies(&c, &db, &[]).unwrap();
    let values = preview_initials(&c, &db, &deps.closure).unwrap();
    assert_eq!(values.len(), 6);
    assert_eq!(values[0].value, "-1.25");
    assert_eq!(values[3].path, "groups[3].items[-1].温度#/%");
    assert_eq!(values[3].value, "12.75");
}

#[test]
fn budget_diagnostics_retain_file_line_and_nested_path() {
    let (c, db) = source(
        "x:ARRAY[0..1023] OF STRUCT y:ARRAY[1..5] OF INT; END_STRUCT;",
        "",
    );
    let e = &expand_db(&c, &db, &[]).unwrap_err()[0];
    assert_eq!(
        (&*e.code, &*e.file, e.line, &*e.path),
        ("leaf_limits", "fixture.db", 2, "x[0].y")
    );
    let (c, db) = source("x:ARRAY[0..256] OF STRING;", "");
    let layout = |x: &ExpandedDb| {
        layout_standard(x, LayoutProfile::SiemensStep7V20StandardWordV2)
            .unwrap_err()
            .remove(0)
    };
    let e = layout(&expand_db(&c, &db, &[]).unwrap());
    assert_eq!(
        (&*e.code, &*e.file, e.line, &*e.path),
        (
            "layout_overflow:path=x[256]:line=2",
            "fixture.db",
            2,
            "x[256]"
        )
    );
    let c=scan_sources(&[
 SourceInput{input_id:"0".into(),name:"main.db".into(),bytes:b"DATA_BLOCK A { S7_Optimized_Access := 'FALSE' } VAR x:ARRAY[-1..255] OF Item; END_VAR BEGIN END_DATA_BLOCK".to_vec()},
 SourceInput{input_id:"1".into(),name:"item.udt".into(),bytes:b"TYPE Item\nSTRUCT\n \"y:line=v\":STRING; END_STRUCT; END_TYPE".to_vec()}],ImportProfile::TiaSubsetV2).unwrap();
    let x = expand_db(&c, &c.declarations[0].0, &[c.declarations[1].0.clone()]).unwrap();
    let e = layout(&x);
    assert_eq!(
        (&*e.file, e.line, &*e.path),
        ("item.udt", 3, "x[255].y:line=v")
    );
}

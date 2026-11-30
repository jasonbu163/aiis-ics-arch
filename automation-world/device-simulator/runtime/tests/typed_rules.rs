//! 独立手写golden bytes及确定规则边界，不以encode自身生成期望。
use ds_runtime::domain::{
    rule::{evaluate, RuleKind, RuleSpec},
    typed_value::{decode, default_value, encode},
};
use serde_json::{json, Value};

#[test]
fn scalar_golden_and_rejections() {
    let vectors: Vec<(&str, Value, Vec<u8>)> = vec![
        ("BOOL", json!(true), vec![1]),
        ("BYTE", json!(255), vec![255]),
        ("USINT", json!(0), vec![0]),
        ("CHAR", json!("A"), vec![65]),
        ("CHAR", json!("\0"), vec![0]),
        ("WORD", json!(65535), vec![255, 255]),
        ("UINT", json!(256), vec![1, 0]),
        ("INT", json!(-32768), vec![128, 0]),
        ("INT", json!(-1), vec![255, 255]),
        ("DWORD", json!(4294967295_u64), vec![255; 4]),
        ("UDINT", json!(65536), vec![0, 1, 0, 0]),
        ("DINT", json!(-2147483648_i64), vec![128, 0, 0, 0]),
        ("REAL", json!(1.5), vec![63, 192, 0, 0]),
        (
            "LREAL",
            json!(1.2345678901234567),
            vec![0x3f, 0xf3, 0xc0, 0xca, 0x42, 0x8c, 0x59, 0xfb],
        ),
        ("STRING[1]", json!("A"), vec![1, 1, 65]),
        (
            "STRING[8]",
            json!("ABC"),
            vec![8, 3, 65, 66, 67, 0, 0, 0, 0, 0],
        ),
    ];
    for (kind, value, expected) in vectors {
        assert_eq!(encode(kind, &value).unwrap(), expected);
        assert_eq!(decode(kind, &expected).unwrap(), value);
    }
    for (kind, value) in [
        ("BOOL", json!(1)),
        ("BYTE", json!(-1)),
        ("USINT", json!(256)),
        ("INT", json!(-32769)),
        ("UINT", json!(65536)),
        ("DINT", json!(2147483648_i64)),
        ("UDINT", json!(4294967296_u64)),
        ("REAL", json!(1e100)),
        ("CHAR", json!("汉")),
        ("CHAR", json!("AB")),
        ("STRING[1]", json!("AA")),
        ("STRING[8]", json!("é")),
    ] {
        assert!(encode(kind, &value).is_err(), "{kind} {value}");
    }
    for kind in ["STRING[0]", "STRING[255]", "WSTRING[4]", "ARRAY", "DATE"] {
        assert!(default_value(kind).is_err());
    }
    for bytes in [
        vec![0x7f, 0x80, 0, 0],
        vec![0xff, 0x80, 0, 0],
        vec![0x7f, 0xc0, 0, 1],
    ] {
        assert!(decode("REAL", &bytes).is_err());
    }
    assert!(decode("INT", &[0]).is_err());
    assert!(decode("BOOL", &[2]).is_err());
    assert!(decode("LREAL", &f64::INFINITY.to_be_bytes()).is_err());
    assert!(decode("LREAL", &f64::NAN.to_be_bytes()).is_err());
    assert!(decode("LREAL", &1.5_f32.to_be_bytes()).is_err());
    for bytes in [
        vec![1, 0, 0],
        vec![8, 9, 0, 0, 0, 0, 0, 0, 0, 0],
        vec![8, 1, 255, 0, 0, 0, 0, 0, 0, 0],
        vec![8, 0, 0, 0, 0, 0, 0, 0, 0, 1],
    ] {
        assert!(decode("STRING[8]", &bytes).is_err());
    }
    let full = "Z".repeat(254);
    let mut expected = vec![254, 254];
    expected.extend([90; 254]);
    assert_eq!(encode("STRING[254]", &json!(full)).unwrap(), expected);
    for kind in [
        "BOOL",
        "BYTE",
        "USINT",
        "CHAR",
        "WORD",
        "UINT",
        "INT",
        "DWORD",
        "UDINT",
        "DINT",
        "REAL",
        "LREAL",
        "STRING[1]",
        "STRING[254]",
    ] {
        let v = default_value(kind).unwrap();
        let b = encode(kind, &v).unwrap();
        assert_eq!(decode(kind, &b).unwrap(), v);
    }
}

fn rule(kind: RuleKind) -> RuleSpec {
    RuleSpec {
        kind,
        fixed_value: json!(7),
        min: -3.,
        max: 3.,
        period_ms: 1000,
        phase: 0.,
        seed: "test".into(),
        half_period_ms: 500,
        decimal_places: None,
    }
}

#[test]
fn lreal_double_rules_keep_fractional_precision_and_finite_extreme_bounds() {
    let fixed_value = 1.2345678901234567_f64;
    let mut fixed = rule(RuleKind::Fixed);
    fixed.fixed_value = json!(fixed_value);
    let fixed = serde_json::from_slice(&serde_json::to_vec(&fixed).unwrap()).unwrap();
    assert_eq!(
        evaluate("LREAL", &fixed, "i", "p", 0).unwrap(),
        fixed_value.to_be_bytes()
    );

    let mut ramp = RuleSpec {
        min: 0.125,
        max: 0.375,
        ..rule(RuleKind::Ramp)
    };
    assert_eq!(
        evaluate("LREAL", &ramp, "i", "p", 500_000_000).unwrap(),
        0.25_f64.to_be_bytes()
    );
    ramp.min = -f64::MAX;
    ramp.max = f64::MAX;
    assert_eq!(
        evaluate("LREAL", &ramp, "i", "p", 0).unwrap(),
        (-f64::MAX).to_be_bytes()
    );
    assert_eq!(
        evaluate("LREAL", &ramp, "i", "p", 500_000_000).unwrap(),
        0_f64.to_be_bytes()
    );
    ramp.kind = RuleKind::Sine;
    assert_eq!(
        evaluate("LREAL", &ramp, "i", "p", 250_000_000).unwrap(),
        f64::MAX.to_be_bytes()
    );
    ramp.kind = RuleKind::Random;
    let a = evaluate("LREAL", &ramp, "i", "p", 0).unwrap();
    assert!(decode("LREAL", &a).unwrap().as_f64().unwrap().is_finite());
    assert_eq!(evaluate("LREAL", &ramp, "i", "p", 999_999_999).unwrap(), a);
}

#[test]
fn lreal_decimal_places_round_before_double_encoding() {
    let mut fixed = rule(RuleKind::Fixed);
    for (input, places, expected) in [
        (12.3456, 2, 12.35_f64),
        (-13.345666, 2, -13.35),
        (12.5, 0, 13.),
        (f64::MAX, 6, f64::MAX),
    ] {
        fixed.fixed_value = json!(input);
        fixed.decimal_places = Some(places);
        assert_eq!(
            evaluate("LREAL", &fixed, "i", "p", 0).unwrap(),
            expected.to_be_bytes()
        );
    }

    let mut ramp = RuleSpec {
        min: 0.064,
        max: 0.126,
        decimal_places: Some(2),
        ..rule(RuleKind::Ramp)
    };
    for (time, expected) in [(0, 0.07_f64), (999_999_999, 0.12_f64)] {
        assert_eq!(
            evaluate("LREAL", &ramp, "i", "p", time).unwrap(),
            expected.to_be_bytes()
        );
    }
    ramp.min = -f64::MAX;
    ramp.max = f64::MAX;
    ramp.decimal_places = Some(6);
    assert_eq!(
        evaluate("LREAL", &ramp, "i", "p", 0).unwrap(),
        (-f64::MAX).to_be_bytes()
    );
    assert_eq!(
        evaluate("LREAL", &ramp, "i", "p", 500_000_000).unwrap(),
        0_f64.to_be_bytes()
    );
}

#[test]
fn real_decimal_places_are_opt_in_and_round_before_encoding() {
    let legacy = r#"{"kind":"fixed","fixedValue":23.456,"min":-3.0,"max":3.0,"periodMs":1000,"phase":0.0,"seed":"test","halfPeriodMs":500}"#;
    let mut fixed: RuleSpec = serde_json::from_str(legacy).unwrap();
    assert_eq!(serde_json::to_string(&fixed).unwrap(), legacy);
    assert_eq!(
        evaluate("REAL", &fixed, "i", "p", 0).unwrap(),
        23.456_f32.to_be_bytes()
    );

    fixed.decimal_places = Some(2);
    assert_eq!(
        evaluate("REAL", &fixed, "i", "p", 0).unwrap(),
        23.46_f32.to_be_bytes()
    );
    fixed.decimal_places = Some(0);
    fixed.fixed_value = json!(-2.5);
    assert_eq!(
        evaluate("REAL", &fixed, "i", "p", 0).unwrap(),
        (-3_f32).to_be_bytes()
    );
    assert_eq!(
        evaluate("INT", &fixed, "i", "p", 0).unwrap_err(),
        "rule_decimal_places"
    );
    fixed.decimal_places = Some(7);
    assert_eq!(
        evaluate("REAL", &fixed, "i", "p", 0).unwrap_err(),
        "rule_decimal_places"
    );
}

#[test]
fn real_decimal_places_keep_dynamic_values_inside_the_configured_range() {
    let mut ramp = RuleSpec {
        min: 0.064,
        max: 0.126,
        decimal_places: Some(2),
        ..rule(RuleKind::Ramp)
    };
    for (time, value) in [(0, 0.07_f32), (999_999_999, 0.12_f32)] {
        assert_eq!(
            evaluate("REAL", &ramp, "i", "p", time).unwrap(),
            value.to_be_bytes()
        );
    }
    ramp.min = 0.07;
    ramp.max = 0.07;
    assert_eq!(
        evaluate("REAL", &ramp, "i", "p", 0).unwrap(),
        0.07_f32.to_be_bytes()
    );
    ramp.min = 0.061;
    ramp.max = 0.069;
    assert_eq!(
        evaluate("REAL", &ramp, "i", "p", 0).unwrap_err(),
        "rule_decimal_range"
    );
}

#[test]
fn deterministic_rules_two_cycles_floor_and_bounds() {
    let id = "00000000-0000-4000-8000-000000000001";
    let p = "00000000-0000-4000-8000-000000000002";
    let ramp = rule(RuleKind::Ramp);
    for (t, expected) in [
        (0, -3),
        (250_000_000, -2),
        (500_000_000, 0),
        (750_000_000, 1),
        (1_000_000_000, -3),
        (2_000_000_000, -3),
    ] {
        assert_eq!(
            decode("INT", &evaluate("INT", &ramp, id, p, t).unwrap()).unwrap(),
            json!(expected)
        );
    }
    let sine = rule(RuleKind::Sine);
    assert_eq!(
        decode(
            "REAL",
            &evaluate("REAL", &sine, id, p, 250_000_000).unwrap()
        )
        .unwrap(),
        json!(3.)
    );
    assert_eq!(
        evaluate("REAL", &sine, id, p, 0).unwrap(),
        evaluate("REAL", &sine, id, p, 1_000_000_000).unwrap()
    );
    let fixed = rule(RuleKind::Fixed);
    assert_eq!(evaluate("DINT", &fixed, id, p, 0).unwrap(), [0, 0, 0, 7]);
    assert_eq!(
        evaluate("DINT", &fixed, id, p, 2_000_000_000).unwrap(),
        [0, 0, 0, 7]
    );
    let toggle = rule(RuleKind::Toggle);
    assert_eq!(evaluate("BOOL", &toggle, id, p, 0).unwrap(), [0]);
    assert_eq!(evaluate("BOOL", &toggle, id, p, 500_000_000).unwrap(), [1]);
    assert_eq!(
        evaluate("BOOL", &toggle, id, p, 1_000_000_000).unwrap(),
        [0]
    );
    let random = rule(RuleKind::Random);
    for t in [0, 1_000_000_000, 2_000_000_000] {
        let a = evaluate("INT", &random, id, p, t).unwrap();
        assert_eq!(a, evaluate("INT", &random, id, p, t + 999_999_999).unwrap());
        let n = decode("INT", &a).unwrap().as_i64().unwrap();
        assert!((-3..=3).contains(&n));
    }
    let mut bad = rule(RuleKind::Ramp);
    bad.period_ms = 99;
    assert!(evaluate("INT", &bad, id, p, 0).is_err());
    bad.period_ms = 100;
    bad.min = -32769.;
    assert!(evaluate("INT", &bad, id, p, 0).is_err());
    assert!(evaluate("STRING[8]", &random, id, p, 0).is_err());
}

#[test]
fn full_handwritten_type_extremes_and_independent_random_messages() {
    let table: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/typed-vectors.json")).unwrap();
    for row in table["vectors"].as_array().unwrap() {
        let kind = row["type"].as_str().unwrap();
        let expected = row["hex"]
            .as_str()
            .unwrap()
            .as_bytes()
            .chunks(2)
            .map(|pair| u8::from_str_radix(std::str::from_utf8(pair).unwrap(), 16).unwrap())
            .collect::<Vec<_>>();
        assert_eq!(encode(kind, &row["value"]).unwrap(), expected, "{kind}");
        if kind == "REAL" {
            assert_eq!(
                (decode(kind, &expected).unwrap().as_f64().unwrap() as f32).to_bits(),
                u32::from_be_bytes(expected.as_slice().try_into().unwrap())
            );
        } else {
            assert_eq!(decode(kind, &expected).unwrap(), row["value"], "{kind}");
        }
    }
    let table: Value =
        serde_json::from_str(include_str!("../../tests/fixtures/rules-vectors.json")).unwrap();
    let random = rule(RuleKind::Random);
    for row in table["random"].as_array().unwrap() {
        let time = row["bucket"].as_u64().unwrap() * 1_000_000_000;
        let bytes = evaluate(
            "INT",
            &random,
            table["instance"].as_str().unwrap(),
            table["point"].as_str().unwrap(),
            time,
        )
        .unwrap();
        assert_eq!(decode("INT", &bytes).unwrap(), row["intRangeMinus3To3"]);
        let bytes = evaluate(
            "REAL",
            &random,
            table["instance"].as_str().unwrap(),
            table["point"].as_str().unwrap(),
            time,
        )
        .unwrap();
        let expected = row["realRangeMinus3To3"].as_f64().unwrap() as f32;
        assert_eq!(bytes, expected.to_be_bytes());
    }
}

#[test]
fn real_rule_endpoints_match_finite_f32_codec_after_json_roundtrip() {
    use ds_runtime::domain::rule::{self, RuleSpec};
    let encoded = format!(
        "{{\"kind\":\"ramp\",\"min\":{},\"max\":{},\"periodMs\":1000}}",
        -(f32::MAX as f64),
        f32::MAX as f64
    );
    let r: RuleSpec = serde_json::from_str(&encoded).unwrap();
    assert!(ds_runtime::domain::typed_value::encode("REAL", &serde_json::json!(r.min)).is_ok());
    assert!(ds_runtime::domain::typed_value::encode("REAL", &serde_json::json!(r.max)).is_ok());
    rule::validate("REAL", &r).unwrap();
    let mut overflow = r;
    overflow.max = 1e40;
    assert_eq!(rule::validate("REAL", &overflow).unwrap_err(), "rule_range");
}

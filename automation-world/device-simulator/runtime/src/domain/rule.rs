//! 五类确定规则：输入模拟时间，不读取UI或wall clock，不拥有第二份image。
use super::typed_value;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};

const MAX_FLOAT_DECIMAL_PLACES: u8 = 6;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum RuleKind {
    Fixed,
    Ramp,
    Sine,
    Random,
    Toggle,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct RuleSpec {
    pub kind: RuleKind,
    #[serde(default)]
    pub fixed_value: Value,
    #[serde(default)]
    pub min: f64,
    #[serde(default = "one")]
    pub max: f64,
    #[serde(default = "period")]
    pub period_ms: u32,
    #[serde(default)]
    pub phase: f64,
    #[serde(default)]
    pub seed: String,
    #[serde(default = "half")]
    pub half_period_ms: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub decimal_places: Option<u8>,
}
fn one() -> f64 {
    1.
}
fn period() -> u32 {
    1000
}
fn half() -> u32 {
    500
}

fn decimal_steps(value: f64, scale: f64) -> (f64, f64) {
    // 大数只缩放小数部分，避免整数步失去精度或 LREAL 溢出。
    let whole = if value.abs() >= (1_u64 << 52) as f64 / scale {
        value.trunc()
    } else {
        0.
    };
    (whole, ((value - whole) * scale).round())
}

fn round_decimal(value: f64, scale: f64) -> f64 {
    let (whole, steps) = decimal_steps(value, scale);
    let rounded = steps / scale;
    if whole == 0. {
        rounded
    } else {
        whole + rounded
    }
}

fn decimal_bounds(min: f64, max: f64, scale: f64) -> (f64, f64) {
    let (min_whole, lower) = decimal_steps(min, scale);
    let (max_whole, upper) = decimal_steps(max, scale);
    // 比较还原后的值，避免 0.07 * 100 略大于 7 时误排除合法边界。
    let first = if min_whole + lower / scale < min {
        lower + 1.
    } else {
        lower
    };
    let last = if max_whole + upper / scale > max {
        upper - 1.
    } else {
        upper
    };
    (min_whole + first / scale, max_whole + last / scale)
}

fn interpolate(min: f64, max: f64, fraction: f64) -> f64 {
    let span = max - min;
    if span.is_finite() {
        min + span * fraction
    } else {
        // LREAL 的两个有限端点也可能相距大于 f64::MAX。
        min * (1. - fraction) + max * fraction
    }
}

pub fn validate(kind: &str, rule: &RuleSpec) -> Result<(), String> {
    if rule.period_ms < 100
        || rule.half_period_ms < 100
        || !rule.phase.is_finite()
        || rule.seed.len() > 100
    {
        return Err("rule_parameters".into());
    }
    if rule.decimal_places.is_some_and(|places| {
        !matches!(kind, "REAL" | "LREAL")
            || rule.kind == RuleKind::Toggle
            || places > MAX_FLOAT_DECIMAL_PLACES
    }) {
        return Err("rule_decimal_places".into());
    }
    if rule.kind == RuleKind::Fixed {
        typed_value::encode(kind, &rule.fixed_value)?;
        return Ok(());
    }
    if rule.kind == RuleKind::Toggle {
        return if kind == "BOOL" {
            Ok(())
        } else {
            Err("rule_type".into())
        };
    }
    let (min, max) = typed_value::numeric_bounds(kind).ok_or("rule_type")?;
    if !rule.min.is_finite()
        || !rule.max.is_finite()
        || rule.min > rule.max
        || rule.min < min
        || rule.max > max
    {
        return Err("rule_range".into());
    }
    if !matches!(kind, "REAL" | "LREAL") && (rule.min.fract() != 0. || rule.max.fract() != 0.) {
        return Err("rule_range".into());
    }
    if let Some(places) = rule.decimal_places {
        let (first, last) = decimal_bounds(rule.min, rule.max, 10_f64.powi(places.into()));
        if first > last {
            return Err("rule_decimal_range".into());
        }
    }
    Ok(())
}

pub fn evaluate(
    kind: &str,
    rule: &RuleSpec,
    instance: &str,
    point: &str,
    simulated_ns: u64,
) -> Result<Vec<u8>, String> {
    validate(kind, rule)?;
    let scale = rule.decimal_places.map(|places| 10_f64.powi(places.into()));
    if rule.kind == RuleKind::Fixed {
        if let Some(scale) = scale {
            let value = rule.fixed_value.as_f64().ok_or("value_type")?;
            return typed_value::encode(kind, &json!(round_decimal(value, scale)));
        }
        return typed_value::encode(kind, &rule.fixed_value);
    }
    if rule.kind == RuleKind::Toggle {
        return typed_value::encode(
            kind,
            &json!((simulated_ns / (rule.half_period_ms as u64 * 1_000_000)) % 2 != 0),
        );
    }
    let period_ns = rule.period_ms as u64 * 1_000_000;
    let bucket = simulated_ns / period_ns;
    let value = match rule.kind {
        RuleKind::Ramp => interpolate(
            rule.min,
            rule.max,
            (simulated_ns % period_ns) as f64 / period_ns as f64,
        ),
        RuleKind::Sine => {
            let phase = if kind == "LREAL" {
                rule.phase.rem_euclid(1.)
            } else {
                rule.phase
            };
            let angle = std::f64::consts::TAU
                * ((simulated_ns % period_ns) as f64 / period_ns as f64 + phase);
            interpolate(rule.min, rule.max, 0.5 + 0.5 * angle.sin())
        }
        RuleKind::Random => {
            let mut h = Sha256::new();
            for field in [instance, point, &rule.seed, &bucket.to_string()] {
                h.update(field.as_bytes());
                h.update([0]);
            }
            let digest = h.finalize();
            if kind == "REAL" {
                let high = u32::from_be_bytes([0, digest[0], digest[1], digest[2]]);
                rule.min + (rule.max - rule.min) * high as f64 / 16777215.
            } else {
                let integer = u64::from_be_bytes(digest[..8].try_into().unwrap());
                if kind == "LREAL" {
                    let fraction = (integer >> 11) as f64 / ((1_u64 << 53) - 1) as f64;
                    interpolate(rule.min, rule.max, fraction)
                } else {
                    rule.min + (integer % ((rule.max - rule.min + 1.) as u64)) as f64
                }
            }
        }
        _ => unreachable!(),
    }
    .clamp(rule.min, rule.max);
    let value = if let Some(scale) = scale {
        let (first, last) = decimal_bounds(rule.min, rule.max, scale);
        round_decimal(value, scale).clamp(first, last)
    } else {
        value
    };
    let value = if kind == "REAL" {
        json!(value as f32)
    } else if kind == "LREAL" {
        json!(value)
    } else if kind == "BOOL" {
        json!(value.floor() != 0.)
    } else {
        json!(value.floor() as i64)
    };
    typed_value::encode(kind, &value)
}

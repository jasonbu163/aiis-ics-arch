//! 本地类型化大端解码：有限 REAL/LREAL、ASCII CHAR/STRING、错误null与明确质量；不格式化丢精度。
use crate::domain::local_configuration::{acquisition_width, Point};
use serde_json::{json, Value};
pub(crate) fn decode(p: &Point, b: &[u8]) -> Result<Value, String> {
    let n = acquisition_width(&p.data_type).ok_or("unsupported_type")? as usize;
    if b.len() != n {
        return Err("bad_length".into());
    }
    Ok(match p.data_type.as_str() {
        "BOOL" => json!(
            (b[0]
                & (1 << p
                    .address
                    .as_ref()
                    .and_then(|a| a.bit)
                    .ok_or("bad_address")?))
                != 0
        ),
        "BYTE" | "USINT" => json!(b[0]),
        "CHAR" => {
            if b[0] > 127 {
                return Err("bad_encoding".into());
            }
            json!((b[0] as char).to_string())
        }
        "INT" => json!(i16::from_be_bytes([b[0], b[1]])),
        "WORD" | "UINT" => json!(u16::from_be_bytes([b[0], b[1]])),
        "DINT" => json!(i32::from_be_bytes(b.try_into().unwrap())),
        "DWORD" | "UDINT" => json!(u32::from_be_bytes(b.try_into().unwrap())),
        "REAL" => {
            let v = f32::from_be_bytes(b.try_into().unwrap());
            if !v.is_finite() {
                return Err("bad_non_finite".into());
            }
            json!(v as f64)
        }
        "LREAL" => {
            let v = f64::from_be_bytes(b.try_into().unwrap());
            if !v.is_finite() {
                return Err("bad_non_finite".into());
            }
            Value::from(v)
        }
        _ => {
            let declared = n - 2;
            let len = b[1] as usize;
            if b[0] as usize != declared || len > declared {
                return Err("bad_string_length".into());
            }
            if b[2..2 + len].iter().any(|b| *b > 127) {
                return Err("bad_encoding".into());
            }
            json!(std::str::from_utf8(&b[2..2 + len]).map_err(|_| "bad_encoding")?)
        }
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lreal_decodes_binary64_and_rejects_invalid_wire_values() {
        let mut point: Point = serde_json::from_value(json!({
            "id":"fixture","plcId":"fixture","dbId":"fixture","groupId":null,
            "sourcePath":"fixture","name":"fixture","dataType":"LREAL","comment":"",
            "enabled":true,"address":null
        })).unwrap();
        for bits in [0x3ff3c0ca428c59fb, 1, 0x8000000000000000, 0x7fefffffffffffff] {
            let value = decode(&point, &u64::to_be_bytes(bits)).unwrap();
            assert_eq!(value.as_number().unwrap().as_str().parse::<f64>().unwrap().to_bits(), bits);
        }
        for value in [f64::NAN, f64::INFINITY, f64::NEG_INFINITY] {
            assert_eq!(decode(&point, &value.to_be_bytes()).unwrap_err(), "bad_non_finite");
        }
        assert_eq!(decode(&point, &[]).unwrap_err(), "bad_length");
        assert_eq!(decode(&point, &[0; 7]).unwrap_err(), "bad_length");
        point.data_type = "REAL".into();
        assert_eq!(decode(&point, &[0; 8]).unwrap_err(), "bad_length");
        assert_eq!(decode(&point, &0x3fa00000_u32.to_be_bytes()).unwrap(), json!(1.25));
    }
}

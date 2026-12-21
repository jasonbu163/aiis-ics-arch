//! V20标准word纯布局；不确认地址、不接触来源或SQLite。
use crate::model::*;
pub fn aligned(bits: u32) -> LocalResult<u32> {
    bits.checked_add(15)
        .map(|n| n / 16 * 16)
        .ok_or("layout_overflow".into())
}
pub fn layout_nodes(
    nodes: &[FieldNode],
    cursor: &mut u32,
    out: &mut Vec<(String, u32, Option<u8>)>,
    depth: usize,
) -> LocalResult<()> {
    walk(nodes, cursor, out, depth, false)
}
pub fn layout_nodes_v2(
    nodes: &[FieldNode],
    cursor: &mut u32,
    out: &mut Vec<(String, u32, Option<u8>)>,
    depth: usize,
) -> LocalResult<()> {
    walk(nodes, cursor, out, depth, true)
}
fn walk(
    nodes: &[FieldNode],
    cursor: &mut u32,
    out: &mut Vec<(String, u32, Option<u8>)>,
    depth: usize,
    v2: bool,
) -> LocalResult<()> {
    if depth > 8 {
        return Err("expansion_depth".into());
    }
    for n in nodes {
        let result = (|| -> LocalResult<()> {
            if !n.children.is_empty() {
                *cursor = aligned(*cursor)?;
                if n.data_type == "ARRAY" {
                    let lo = n.lower.ok_or("array_bounds")?;
                    let hi = n.upper.ok_or("array_bounds")?;
                    let count = i64::from(hi) - i64::from(lo) + 1;
                    if !(1..=1024).contains(&count) || n.children.len() != count as usize {
                        return Err("array_bounds".into());
                    }
                    if !v2 && has_array(&n.children) {
                        return Err("nested_array".into());
                    }
                }
                walk(&n.children, cursor, out, depth + 1, v2)?;
                *cursor = aligned(*cursor)?;
            } else {
                if !v2 && n.data_type.starts_with("STRING[")
                    || n.data_type == "ARRAY"
                    || n.data_type == "STRUCT"
                {
                    return Err("offset_inference_unsupported".into());
                }
                let width = width(&n.data_type).ok_or("unsupported_type")?;
                let (byte, bit) = if n.data_type == "BOOL" {
                    let at = (*cursor / 8, Some((*cursor % 8) as u8));
                    *cursor = cursor.checked_add(1).ok_or("layout_overflow")?;
                    at
                } else {
                    let mut byte = cursor.checked_add(7).ok_or("layout_overflow")? / 8;
                    if width >= 2 {
                        byte = byte.checked_add(1).ok_or("layout_overflow")? / 2 * 2;
                    }
                    *cursor = byte
                        .checked_add(width)
                        .and_then(|b| b.checked_mul(8))
                        .ok_or("layout_overflow")?;
                    (byte, None)
                };
                out.push((n.path.clone(), byte, bit));
            }
            if *cursor > 65536 * 8 {
                return Err("layout_overflow".into());
            }
            Ok(())
        })();
        result.map_err(|e| {
            if v2 && e.contains(":path=") {
                return e;
            }
            format!(
                "{}:path={}:line={}",
                e.split(':').next().unwrap_or("layout_invalid"),
                n.path,
                n.line
            )
        })?;
    }
    Ok(())
}
fn has_array(nodes: &[FieldNode]) -> bool {
    nodes
        .iter()
        .any(|n| n.data_type == "ARRAY" || has_array(&n.children))
}

pub fn layout_standard(
    db: &ExpandedDb,
    profile: LayoutProfile,
) -> Result<LayoutPlan, Vec<Diagnostic>> {
    if !db.standard {
        return Err(vec![diagnostic("optimized_access_unknown")]);
    }
    let mut cursor = 0;
    let mut rows = vec![];
    walk(
        &db.tree,
        &mut cursor,
        &mut rows,
        0,
        matches!(profile, LayoutProfile::SiemensStep7V20StandardWordV2),
    )
    .map_err(|code| {
        let mut issue = diagnostic(&code);
        if let Some((path, line)) = code
            .split_once(":path=")
            .and_then(|(_, s)| s.rsplit_once(":line="))
        {
            issue.path = path.into();
            issue.line = line.parse().unwrap_or_default();
            if let Some(leaf) = db
                .leaves
                .iter()
                .find(|l| l.path == path && l.line == issue.line)
            {
                issue.file = leaf.source_file.clone();
            }
        }
        vec![issue]
    })?;
    let length = aligned(cursor).map_err(|e| vec![diagnostic(&e)])? / 8;
    if length == 0 || length > 65536 {
        return Err(vec![diagnostic("layout_db_length")]);
    }
    Ok(LayoutPlan {
        leaves: rows
            .into_iter()
            .map(|(path, byte, bit)| LayoutLeaf { path, byte, bit })
            .collect(),
        length,
    })
}

/// 新布局可预览，但尚缺少独立 TIA 地址样本。
pub fn requires_layout_review(nodes: &[FieldNode]) -> bool {
    nodes.iter().any(|n| {
        n.data_type.starts_with("STRING[")
            || (n.data_type == "ARRAY" && has_array(&n.children))
            || requires_layout_review(&n.children)
    })
}

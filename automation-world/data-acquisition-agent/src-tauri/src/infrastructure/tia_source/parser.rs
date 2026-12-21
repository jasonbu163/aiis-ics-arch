//! 共享TIA纯解析的薄适配；DAA来源身份与不可变版本保持本地，不复制算法。
use crate::domain::local_configuration::*;
use aiis_tia_import_core as core;
pub(super) use core::parser::Field;
use std::collections::{BTreeMap, BTreeSet};
#[derive(Clone)]
pub(super) struct Block {
    v2: bool,
    pub fields: Vec<Field>,
    pub source: SourceDocument,
    pub standard: bool,
}
#[derive(Clone)]
pub(super) struct Declaration {
    pub source: SourceDocument,
    pub name: String,
    pub db: bool,
    pub line: usize,
    pub block: Option<Block>,
    pub issues: Vec<Issue>,
}
pub(crate) fn tree_from_core(nodes: &[core::FieldNode]) -> Vec<FieldNode> {
    nodes
        .iter()
        .map(|n| FieldNode {
            name: n.name.clone(),
            path: n.path.clone(),
            data_type: n.data_type.clone(),
            line: n.line,
            comment: n.comment.clone(),
            lower: n.lower,
            upper: n.upper,
            children: tree_from_core(&n.children),
        })
        .collect()
}
pub(crate) fn tree_to_core(nodes: &[FieldNode]) -> Vec<core::FieldNode> {
    nodes
        .iter()
        .map(|n| core::FieldNode {
            name: n.name.clone(),
            path: n.path.clone(),
            data_type: n.data_type.clone(),
            line: n.line,
            comment: n.comment.clone(),
            lower: n.lower,
            upper: n.upper,
            children: tree_to_core(&n.children),
        })
        .collect()
}
fn issue(i: core::Diagnostic) -> Issue {
    Issue {
        code: i.code,
        path: i.path,
        line: i.line,
        file: i.file,
    }
}
pub(super) fn scan_profile(src: &SourceDocument, v2: bool) -> LocalResult<Vec<Declaration>> {
    let scan = if v2 {
        core::parser::scan_v2_with_lreal
    } else {
        core::parser::scan_with_lreal
    };
    scan(&core::SourceDocument {
        name: src.name.clone(),
        content: src.content.clone(),
    })
    .map(|ds| {
        ds.into_iter()
            .map(|d| Declaration {
                source: src.clone(),
                name: d.name,
                db: d.db,
                line: d.line,
                block: d.block.map(|b| Block {
                    v2,
                    fields: b.fields,
                    source: src.clone(),
                    standard: b.standard,
                }),
                issues: d.issues.into_iter().map(issue).collect(),
            })
            .collect()
    })
}
pub(super) fn expand(
    block: &Block,
    udts: &BTreeMap<String, Vec<Field>>,
    leaves: &mut Vec<(String, String, usize, String)>,
) -> Result<Vec<FieldNode>, Issue> {
    let tree = core::parser::expand(&block.fields, "", udts, &mut vec![], 0, false, leaves)
        .map_err(issue)?;
    if !block.v2 {
        return Ok(tree_from_core(&tree));
    }
    // 在转换到持久化 DTO 前核对布局，此时仍能定位到跨文件 UDT 的原始声明。
    let expanded = core::ExpandedDb {
        name: String::new(),
        leaves: core::parser::source_leaves(&tree, &block.fields, udts),
        tree,
        standard: block.standard,
    };
    core::layout_standard(
        &expanded,
        core::LayoutProfile::SiemensStep7V20StandardWordV2,
    )
    .map_err(|mut errors| {
        let mut error = errors.remove(0);
        if let Some((code, _)) = error.code.split_once(":path=") {
            error.code = code.into();
        }
        issue(error)
    })?;
    Ok(tree_from_core(&expanded.tree))
}
pub(super) fn referenced(fields: &[Field], names: &mut BTreeSet<String>) {
    core::parser::referenced(fields, names)
}

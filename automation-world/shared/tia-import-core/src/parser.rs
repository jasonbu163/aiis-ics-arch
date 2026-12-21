//! TIA有界词法、逐声明安全分界及完整树展开；不执行初值。
use crate::model::*;
use std::collections::{BTreeMap, BTreeSet};
#[derive(Clone, Debug)]
pub struct Token {
    value: String,
    line: usize,
    quoted: bool,
    literal: bool,
}
#[derive(Clone, Debug)]
pub enum Type {
    Scalar(String),
    Reference(String),
    Struct(Vec<Field>),
    Array(i32, i32, Box<Type>),
}
#[derive(Clone, Debug)]
pub struct Field {
    pub name: String,
    pub(crate) kind: Type,
    pub(crate) line: usize,
    pub(crate) file: String,
    v2: bool,
    initial: Option<Vec<Token>>,
    comment: String,
}
#[derive(Clone)]
pub struct Block {
    pub fields: Vec<Field>,
    pub source: SourceDocument,
    pub standard: bool,
    body: Vec<Token>,
}
pub struct Parser {
    tokens: Vec<Token>,
    at: usize,
    file: String,
    path: Vec<String>,
    nesting: usize,
    allow_lreal: bool,
    v2: bool,
}
impl Parser {
    fn peek(&self, s: &str) -> bool {
        self.tokens
            .get(self.at)
            .map(|t| (!self.v2 || !t.quoted) && t.value.eq_ignore_ascii_case(s))
            .unwrap_or(false)
    }
    fn take(&mut self) -> LocalResult<Token> {
        let t = self.tokens.get(self.at).cloned().ok_or_else(|| {
            format!(
                "source_syntax:{}:{}",
                self.file,
                self.tokens.last().map(|t| t.line).unwrap_or(1)
            )
        })?;
        self.at += 1;
        Ok(t)
    }
    fn expect(&mut self, s: &str) -> LocalResult<()> {
        if !self.peek(s) {
            return Err(format!(
                "source_syntax:{}:{}:expected_{s}",
                self.file,
                self.tokens.get(self.at).map(|t| t.line).unwrap_or(1)
            ));
        }
        self.at += 1;
        Ok(())
    }
    fn number(&mut self) -> LocalResult<String> {
        let token = self.take()?;
        if self.v2 && token.quoted {
            return Err("source_syntax".into());
        }
        Ok(token.value)
    }
    fn kind(&mut self, in_array: bool) -> LocalResult<Type> {
        if self.peek("STRUCT") {
            if self.nesting >= 8 {
                return Err("expansion_depth".into());
            }
            self.at += 1;
            self.nesting += 1;
            let fields = self.fields("END_STRUCT")?;
            self.nesting -= 1;
            self.expect("END_STRUCT")?;
            return Ok(Type::Struct(fields));
        }
        if self.peek("ARRAY") {
            if in_array {
                return Err("nested_array".into());
            }
            self.at += 1;
            self.expect("[")?;
            let lo = self.number()?.parse::<i32>().map_err(|_| "array_bounds")?;
            self.expect("..")?;
            let hi = self.number()?.parse::<i32>().map_err(|_| "array_bounds")?;
            self.expect("]")?;
            self.expect("OF")?;
            if hi < lo || i64::from(hi) - i64::from(lo) + 1 > 1024 {
                return Err("array_limits".into());
            }
            let kind = self.kind(true)?;
            return Ok(Type::Array(lo, hi, Box::new(kind)));
        }
        let token = self.take()?;
        if self.v2 && token.quoted {
            if token.literal || token.value.is_empty() {
                return Err("source_syntax".into());
            }
            return Ok(Type::Reference(token.value));
        }
        let v = token.value;
        let u = v.to_ascii_uppercase();
        if u == "STRING" {
            if self.v2 && !self.peek("[") {
                return Ok(Type::Scalar("STRING".into()));
            }
            self.expect("[")?;
            let n = self.number()?.parse::<u32>().map_err(|_| "string_length")?;
            self.expect("]")?;
            let name = format!("STRING[{n}]");
            if width(&name).is_none() {
                return Err("string_length".into());
            }
            return Ok(Type::Scalar(name));
        }
        if width(&u).is_some() && (u != "LREAL" || self.allow_lreal) {
            return Ok(Type::Scalar(u));
        }
        if [
            "AT", "POINTER", "ANY", "VARIANT", "TIME", "DATE", "LREAL", "LINT", "ULINT", "WSTRING",
            "WCHAR", "S5TIME",
        ]
        .contains(&u.as_str())
            || u.starts_with("FB")
        {
            return Err(format!("unsupported_type:{u}"));
        }
        Ok(Type::Reference(v))
    }
    fn fields(&mut self, end: &str) -> LocalResult<Vec<Field>> {
        let mut out = vec![];
        let mut names = BTreeSet::new();
        while !self.peek(end) {
            let t = self.take()?;
            if !t.quoted && t.value.starts_with("//") {
                continue;
            }
            if self.v2
                && (t.literal
                    || (!t.quoted && !t.value.chars().all(|c| c.is_alphanumeric() || c == '_')))
            {
                return Err("source_syntax".into());
            }
            if out.len() >= 4096
                || t.value.is_empty()
                || !names.insert(t.value.to_ascii_lowercase())
            {
                return Err("duplicate_or_excess_fields".into());
            }
            if self.peek("{") {
                self.at += 1;
                self.expect("S7_SetPoint")?;
                self.expect(":=")?;
                let v = self.take()?.value;
                if !v.eq_ignore_ascii_case("false") && !v.eq_ignore_ascii_case("true") {
                    return Err("field_attribute_value".into());
                }
                self.expect("}")?;
            }
            self.expect(":")?;
            self.path.push(t.value.clone());
            let kind = self.kind(false).map_err(|e| {
                if e.contains(":path=") {
                    e
                } else {
                    format!(
                        "{}:line={}:path={}",
                        e.split(':').next().unwrap_or("source_syntax"),
                        self.tokens.get(self.at).map(|t| t.line).unwrap_or(t.line),
                        self.path.join(".")
                    )
                }
            })?;
            let mut initial = None;
            if self.peek(":=") {
                self.at += 1;
                let start = self.at;
                while !self.peek(";") {
                    let init = self.take()?;
                    if !init.quoted && init.value.eq_ignore_ascii_case(end) {
                        return Err("source_syntax".into());
                    }
                }
                initial = Some(self.tokens[start..self.at].to_vec());
            }
            self.expect(";")?;
            self.path.pop();
            let comment = if self
                .tokens
                .get(self.at)
                .map(|t| !t.quoted && t.value.starts_with("//"))
                .unwrap_or(false)
            {
                self.take()?.value[2..].trim().into()
            } else {
                String::new()
            };
            out.push(Field {
                name: t.value,
                initial,
                v2: self.v2,
                kind,
                line: t.line,
                file: self.file.clone(),
                comment,
            })
        }
        Ok(out)
    }
    fn blocks(&mut self, src: &SourceDocument) -> LocalResult<Vec<Block>> {
        let mut out = vec![];
        while self.at < self.tokens.len() {
            if self.peek(";") {
                self.at += 1;
                continue;
            }
            if self.tokens[self.at].value.starts_with("//") {
                self.at += 1;
                continue;
            }
            let db = self.peek("DATA_BLOCK");
            if !db && !self.peek("TYPE") {
                return Err(format!(
                    "source_syntax:{}:{}",
                    self.file, self.tokens[self.at].line
                ));
            }
            self.at += 1;
            let name = self.take()?;
            if self.v2 && (name.literal || name.value.is_empty()) {
                return Err("source_syntax".into());
            }
            if !name.quoted && name.value.parse::<u32>().is_ok() {
                return Err("numeric_db_declaration".into());
            }
            let name = name.value;
            self.path.push(name.clone());
            let mut standard = !db;
            let mut seen_opt = false;
            while !self.peek("STRUCT") && !self.peek("VAR") {
                if self.peek("{") {
                    self.at += 1;
                    if self.v2 && seen_opt {
                        return Err("duplicate_access_attribute".into());
                    }
                    seen_opt = true;
                    self.expect("S7_Optimized_Access")?;
                    self.expect(":=")?;
                    let opt = self.take()?.value;
                    standard = opt.eq_ignore_ascii_case("FALSE");
                    self.expect("}")?;
                    if !standard {
                        return Err("optimized_access".into());
                    }
                } else if self.peek("NON_RETAIN") || self.peek("RETAIN") {
                    self.at += 1;
                } else if self
                    .tokens
                    .get(self.at)
                    .map(|t| !t.quoted && t.value.starts_with("//"))
                    .unwrap_or(false)
                {
                    self.at += 1;
                } else if self.peek("VERSION") {
                    self.at += 1;
                    self.expect(":")?;
                    let v = self.take()?.value;
                    if v.parse::<f64>().is_err() {
                        return Err("source_version".into());
                    }
                } else if !db && self.peek(":") {
                    self.at += 1;
                } else {
                    return Err(format!(
                        "unsupported_header:{}:{}",
                        self.file,
                        self.tokens.get(self.at).map(|t| t.line).unwrap_or(1)
                    ));
                }
            }
            let var = self.peek("VAR");
            self.at += 1;
            let end = if var { "END_VAR" } else { "END_STRUCT" };
            let fields = self.fields(end)?;
            self.expect(end)?;
            if self.peek(";") {
                self.at += 1;
            }
            let mut body = vec![];
            if db {
                if !standard {
                    return Err("optimized_access_unknown".into());
                }
                self.expect("BEGIN")?;
                while !self.peek("END_DATA_BLOCK") {
                    body.push(self.take()?);
                }
                self.expect("END_DATA_BLOCK")?;
            } else {
                self.expect("END_TYPE")?;
            }
            if self.peek(";") {
                self.at += 1;
            }
            out.push(Block {
                fields,
                source: src.clone(),
                standard,
                body,
            });
            self.path.pop();
        }
        Ok(out)
    }
}
fn lex(text: &str, v2: bool) -> LocalResult<Vec<Token>> {
    let mut chars = text.trim_start_matches('\u{feff}').chars().peekable();
    let mut line = 1;
    let mut out = vec![];
    while let Some(c) = chars.next() {
        if c == '\n' {
            line += 1;
            continue;
        }
        if c.is_whitespace() {
            continue;
        }
        let start = line;
        if c == '/' && chars.peek() == Some(&'/') {
            chars.next();
            let mut s = String::from("//");
            while let Some(c) = chars.peek() {
                if *c == '\n' {
                    break;
                }
                s.push(chars.next().unwrap())
            }
            out.push(Token {
                value: s,
                line: start,
                quoted: false,
                literal: false,
            });
            continue;
        }
        if c == '(' && chars.peek() == Some(&'*') {
            chars.next();
            let mut closed = false;
            while let Some(c) = chars.next() {
                if c == '\n' {
                    line += 1
                }
                if c == '*' && chars.peek() == Some(&')') {
                    chars.next();
                    closed = true;
                    break;
                }
            }
            if !closed {
                return Err("unterminated_comment".into());
            }
            continue;
        }
        let mut s = String::new();
        if c == '"' || c == '\'' {
            let quote = c;
            let mut closed = false;
            while let Some(c) = chars.next() {
                if c == quote {
                    closed = true;
                    break;
                }
                if c == '\n' {
                    return Err("unterminated_string".into());
                }
                s.push(c)
            }
            if !closed {
                return Err("unterminated_string".into());
            }
        } else if c.is_alphanumeric() || c == '_' || c == '-' {
            s.push(c);
            while let Some(c) = chars.peek() {
                if c.is_alphanumeric() || *c == '_' {
                    s.push(chars.next().unwrap())
                } else if *c == '.' {
                    let mut copy = chars.clone();
                    copy.next();
                    if copy.peek().map(|c| c.is_ascii_digit()).unwrap_or(false) {
                        s.push(chars.next().unwrap())
                    } else {
                        break;
                    }
                } else {
                    break;
                }
            }
        } else if c == '.' && chars.peek() == Some(&'.') {
            chars.next();
            s = "..".into()
        } else if c == ':' && chars.peek() == Some(&'=') {
            chars.next();
            s = ":=".into()
        } else if "[]{}:;,.".contains(c) || (v2 && c.is_ascii_punctuation()) {
            s.push(c)
        } else {
            return Err(format!("source_character:{line}"));
        }
        out.push(Token {
            value: s,
            line: start,
            literal: c as u32 == 39,
            quoted: c == '"' || c == '\'',
        });
        if out.len() > 100000 {
            return Err("source_limits".into());
        }
    }
    Ok(out)
}
pub fn expand(
    fields: &[Field],
    prefix: &str,
    udts: &BTreeMap<String, Vec<Field>>,
    stack: &mut Vec<String>,
    depth: usize,
    in_array: bool,
    leaves: &mut Vec<(String, String, usize, String)>,
) -> Result<Vec<FieldNode>, Issue> {
    let mut out = vec![];
    if depth == 0 && fields.iter().any(|f| f.v2) {
        preflight(fields, udts)?;
    }
    for f in fields {
        let path = if prefix.is_empty() {
            f.name.clone()
        } else {
            format!("{prefix}.{}", f.name)
        };
        out.push(expand_kind(
            &f.kind,
            &f.name,
            &path,
            f.line,
            &f.file,
            &f.comment,
            udts,
            stack,
            depth,
            in_array && !f.v2,
            leaves,
        )?)
    }
    Ok(out)
}
fn expand_kind(
    t: &Type,
    name: &str,
    path: &str,
    line: usize,
    file: &str,
    comment: &str,
    udts: &BTreeMap<String, Vec<Field>>,
    stack: &mut Vec<String>,
    depth: usize,
    in_array: bool,
    leaves: &mut Vec<(String, String, usize, String)>,
) -> Result<FieldNode, Issue> {
    let failure = |code: &str| Issue {
        code: code.into(),
        path: path.into(),
        line,
        file: file.into(),
    };
    if depth > 8 || (depth == 8 && !matches!(t, Type::Scalar(_))) {
        return Err(failure("expansion_depth"));
    }
    let node_type;
    let (mut children, mut lower, mut upper) = (vec![], None, None);
    match t {
        Type::Scalar(t) => {
            node_type = if t == "STRING" {
                "STRING[254]".into()
            } else {
                t.clone()
            };
            leaves.push((path.into(), node_type.clone(), line, comment.into()));
            if leaves.len() > 4096 {
                return Err(failure("leaf_limits"));
            }
        }
        Type::Struct(fs) => {
            node_type = "STRUCT".into();
            children = expand(fs, path, udts, stack, depth + 1, in_array, leaves)?
        }
        Type::Reference(r) => {
            if stack.contains(&r.to_ascii_lowercase()) {
                return Err(failure("udt_cycle"));
            }
            let fs = udts
                .get(&r.to_ascii_lowercase())
                .ok_or_else(|| failure("udt_missing"))?;
            stack.push(r.to_ascii_lowercase());
            node_type = r.clone();
            children = expand(fs, path, udts, stack, depth + 1, in_array, leaves)?;
            stack.pop();
        }
        Type::Array(lo, hi, kind) => {
            if in_array {
                return Err(failure("nested_array"));
            }
            node_type = "ARRAY".into();
            lower = Some(*lo);
            upper = Some(*hi);
            for n in *lo..=*hi {
                let p = format!("{path}[{n}]");
                children.push(expand_kind(
                    kind,
                    &format!("[{n}]"),
                    &p,
                    line,
                    file,
                    comment,
                    udts,
                    stack,
                    depth + 1,
                    true,
                    leaves,
                )?)
            }
        }
    }
    Ok(FieldNode {
        name: name.into(),
        path: path.into(),
        data_type: node_type,
        line,
        comment: comment.into(),
        lower,
        upper,
        children,
    })
}
#[derive(Clone)]
pub struct Declaration {
    pub source: SourceDocument,
    pub name: String,
    pub db: bool,
    pub line: usize,
    pub block: Option<Block>,
    pub issues: Vec<Issue>,
}
pub fn scan(src: &SourceDocument) -> LocalResult<Vec<Declaration>> {
    scan_with_types(src, false, false)
}

/// DAA 标准 DB 导入识别 LREAL，原扫描入口沿用原有类型范围。
pub fn scan_with_lreal(src: &SourceDocument) -> LocalResult<Vec<Declaration>> {
    scan_with_types(src, true, false)
}

pub fn scan_v2_with_lreal(src: &SourceDocument) -> LocalResult<Vec<Declaration>> {
    scan_with_types(src, true, true)
}
pub(crate) fn scan_with_types(
    src: &SourceDocument,
    allow_lreal: bool,
    v2: bool,
) -> LocalResult<Vec<Declaration>> {
    let tokens = lex(&src.content, v2)?;
    let mut at = 0;
    let mut out = vec![];
    while at < tokens.len() {
        if tokens[at].value.starts_with("//") || tokens[at].value == ";" {
            at += 1;
            continue;
        }
        let db = tokens[at].value.eq_ignore_ascii_case("DATA_BLOCK") && !tokens[at].quoted;
        if !db && !(tokens[at].value.eq_ignore_ascii_case("TYPE") && !tokens[at].quoted) {
            return Err(format!("source_boundary:{}:{}", src.name, tokens[at].line));
        }
        let start = at;
        let name = tokens.get(at + 1).ok_or("source_boundary")?.value.clone();
        let line = tokens[at].line;
        at += 2;
        let end = if db { "END_DATA_BLOCK" } else { "END_TYPE" };
        while at < tokens.len()
            && !(tokens[at].value.eq_ignore_ascii_case(end) && !tokens[at].quoted)
        {
            if !tokens[at].quoted
                && ["DATA_BLOCK", "TYPE", "END_DATA_BLOCK", "END_TYPE"]
                    .iter()
                    .any(|v| tokens[at].value.eq_ignore_ascii_case(v))
            {
                return Err(format!("source_boundary:{}:{}", src.name, tokens[at].line));
            }
            at += 1;
        }
        if at == tokens.len() {
            return Err(format!("source_boundary:{}:{}", src.name, line));
        }
        at += 1;
        let mut parser = Parser {
            tokens: tokens[start..at].to_vec(),
            at: 0,
            file: src.name.clone(),
            path: vec![],
            nesting: 0,
            allow_lreal,
            v2,
        };
        let result = parser.blocks(src);
        let (block, issues) = match result {
            Ok(mut v) if v.len() == 1 => (v.pop(), vec![]),
            Ok(_) => return Err("source_boundary".into()),
            Err(e) => (
                None,
                vec![Issue {
                    code: e.split(':').next().unwrap_or("source_syntax").into(),
                    file: src.name.clone(),
                    line: parser.tokens.get(parser.at).map(|t| t.line).unwrap_or(line),
                    path: parser.path.join("."),
                }],
            ),
        };
        out.push(Declaration {
            source: src.clone(),
            name,
            db,
            line,
            block,
            issues,
        });
        if out.len() > 4096
            || (v2 && out.len().saturating_mul(src.content.len()) > 16 * 1024 * 1024)
        {
            return Err("source_limits".into());
        }
    }
    if out.is_empty() {
        return Err("source_empty".into());
    }
    Ok(out)
}
pub fn referenced(fields: &[Field], names: &mut BTreeSet<String>) {
    fn kind(t: &Type, names: &mut BTreeSet<String>) {
        match t {
            Type::Reference(r) => {
                names.insert(r.to_ascii_lowercase());
            }
            Type::Struct(fs) => referenced(fs, names),
            Type::Array(_, _, t) => kind(t, names),
            _ => {}
        }
    }
    for f in fields {
        kind(&f.kind, names);
    }
}

// 数组按乘数计费，仅访问一次元素声明，不先创建展开树。
fn preflight(fields: &[Field], udts: &BTreeMap<String, Vec<Field>>) -> Result<(), Issue> {
    struct Budget {
        nodes: usize,
        leaves: usize,
        bytes: usize,
    }
    impl Budget {
        fn visit(
            &mut self,
            fields: &[Field],
            types: &BTreeMap<String, Vec<Field>>,
            prefix: &str,
            stack: &mut Vec<String>,
            depth: usize,
            factor: usize,
        ) -> Result<(), Issue> {
            for f in fields {
                let mut path = if prefix.is_empty() {
                    f.name.clone()
                } else {
                    format!("{prefix}.{}", f.name)
                };
                let mut mult = factor;
                let mut level = depth;
                let mut kind = &f.kind;
                loop {
                    let fail = |code: &str| Issue {
                        code: code.into(),
                        file: f.file.clone(),
                        line: f.line,
                        path: path.clone(),
                    };
                    if level > 8 || (level == 8 && !matches!(kind, Type::Scalar(_))) {
                        return Err(fail("expansion_depth"));
                    }
                    self.nodes += mult;
                    if self.nodes > 4096 * 9 {
                        return Err(fail("node_limits"));
                    }
                    self.bytes = self
                        .bytes
                        .saturating_add((path.len() + f.comment.len()).saturating_mul(mult));
                    if self.bytes > 16 * 1024 * 1024 {
                        return Err(fail("source_limits"));
                    }
                    match kind {
                        Type::Array(lo, hi, inner) => {
                            mult = mult
                                .checked_mul((i64::from(*hi) - i64::from(*lo) + 1) as usize)
                                .ok_or_else(|| fail("array_limits"))?;
                            if mult > 4096 {
                                return Err(fail("leaf_limits"));
                            }
                            path.push_str(&format!("[{lo}]"));
                            kind = inner;
                            level += 1;
                            continue;
                        }
                        Type::Scalar(_) => {
                            self.leaves += mult;
                            if self.leaves > 4096 {
                                return Err(fail("leaf_limits"));
                            }
                        }
                        Type::Struct(fs) => {
                            if fs.is_empty() {
                                return Err(fail("empty_structure"));
                            }
                            self.visit(fs, types, &path, stack, level + 1, mult)?;
                        }
                        Type::Reference(name) => {
                            let key = name.to_ascii_lowercase();
                            if stack.contains(&key) {
                                return Err(fail("udt_cycle"));
                            }
                            let fs = types.get(&key).ok_or_else(|| fail("udt_missing"))?;
                            if fs.is_empty() {
                                return Err(fail("empty_structure"));
                            }
                            stack.push(key);
                            self.visit(fs, types, &path, stack, level + 1, mult)?;
                            stack.pop();
                        }
                    }
                    break;
                }
            }
            Ok(())
        }
    }
    Budget {
        nodes: 0,
        leaves: 0,
        bytes: 0,
    }
    .visit(fields, udts, "", &mut vec![], 0, 1)
}

#[derive(Clone, Debug, PartialEq)]
pub struct InitialValue {
    pub path: String,
    pub value: String,
    pub origin: &'static str,
}

fn scalar_value(ty: &str, tokens: &[Token]) -> Option<String> {
    let [t] = tokens else { return None };
    let s = &t.value;
    if ty.starts_with("STRING[") || ty == "CHAR" {
        let valid = if ty == "CHAR" {
            s.len() == 1
        } else {
            s.len() <= width(ty)? as usize - 2
        };
        return (t.literal && valid && s.bytes().all(|b| (32..=126).contains(&b) && b != b'$'))
            .then(|| s.clone());
    }
    if t.quoted {
        return None;
    }
    match ty {
        "BOOL" => s
            .to_ascii_lowercase()
            .parse::<bool>()
            .ok()
            .map(|v| v.to_string()),
        "INT" => s.parse::<i16>().ok().map(|v| v.to_string()),
        "WORD" | "UINT" => s.parse::<u16>().ok().map(|v| v.to_string()),
        "BYTE" | "USINT" => s.parse::<u8>().ok().map(|v| v.to_string()),
        "DWORD" | "UDINT" => s.parse::<u32>().ok().map(|v| v.to_string()),
        "DINT" => s.parse::<i32>().ok().map(|v| v.to_string()),
        "REAL" => s
            .parse::<f32>()
            .ok()
            .filter(|v| v.is_finite())
            .map(|v| v.to_string()),
        _ => None,
    }
}

pub fn preview_initials(
    catalog: &SourceCatalog,
    db: &DeclarationRef,
    closure: &[DeclarationRef],
) -> Result<Vec<InitialValue>, Vec<Diagnostic>> {
    let expanded = crate::expand_db(catalog, db, closure)?;
    let get = |r: &DeclarationRef| {
        catalog
            .declarations
            .iter()
            .find(|(k, _)| k == r)
            .unwrap()
            .1
            .block
            .as_ref()
            .unwrap()
    };
    let block = get(db);
    let types: BTreeMap<_, _> = catalog
        .declarations
        .iter()
        .filter(|(r, _)| closure.contains(r))
        .map(|(r, d)| (d.name.to_ascii_lowercase(), get(r)))
        .collect();
    let mut values = vec![];
    for leaf in &expanded.leaves {
        let mut fields = &block.fields;
        let mut init = None;
        for segment in &leaf.segments {
            if let PathSegment::Field(name) = segment {
                let f = fields.iter().find(|f| f.name == *name).unwrap();
                let mut kind = &f.kind;
                if let Some(tokens) = &f.initial {
                    let fail = || {
                        vec![Diagnostic {
                            code: "initial_literal".into(),
                            file: f.file.clone(),
                            line: f.line,
                            path: leaf.path.clone(),
                        }]
                    };
                    if !matches!(kind, Type::Scalar(_)) {
                        return Err(fail());
                    }
                    init = Some(scalar_value(&leaf.data_type, tokens).ok_or_else(fail)?)
                }
                if let Type::Array(_, _, inner) = kind {
                    kind = inner
                }
                match kind {
                    Type::Reference(r) => fields = &types[&r.to_ascii_lowercase()].fields,
                    Type::Struct(fs) => fields = fs,
                    _ => {}
                }
            }
        }
        let origin = if init.is_some() {
            "declaration"
        } else {
            "default"
        };
        let value = init.unwrap_or_else(|| {
            match leaf.data_type.as_str() {
                "BOOL" => "false",
                "CHAR" => "\0",
                s if s.starts_with("STRING[") => "",
                _ => "0",
            }
            .into()
        });
        values.push(InitialValue {
            path: leaf.path.clone(),
            value,
            origin,
        })
    }
    let tokens: Vec<_> = block
        .body
        .iter()
        .filter(|t| t.quoted || !t.value.starts_with("//"))
        .collect();
    let mut rest = tokens.as_slice();
    while !rest.is_empty() {
        let mut path = String::new();
        let line = rest[0].line;
        let fail = |path: &str| {
            vec![Diagnostic {
                code: "initial_assignment".into(),
                file: block.source.name.clone(),
                line,
                path: path.into(),
            }]
        };
        let mut segments = vec![];
        loop {
            let Some((field, tail)) = rest.split_first() else {
                return Err(fail(&path));
            };
            if field.literal
                || (!field.quoted && !field.value.chars().all(|c| c.is_alphanumeric() || c == '_'))
            {
                return Err(fail(&path));
            }
            if !path.is_empty() {
                path.push('.')
            }
            path.push_str(&field.value);
            segments.push(PathSegment::Field(field.value.clone()));
            rest = tail;
            if let [open, num, close, tail @ ..] = rest {
                if !open.quoted
                    && open.value == "["
                    && !num.quoted
                    && !close.quoted
                    && close.value == "]"
                {
                    let index = num.value.parse::<i32>().map_err(|_| fail(&path))?;
                    segments.push(PathSegment::Index(index));
                    path.push_str(&format!("[{index}]"));
                    rest = tail;
                }
            }
            if rest.first().is_some_and(|t| !t.quoted && t.value == ".") {
                rest = &rest[1..]
            } else {
                break;
            }
        }
        let [op, t, end, tail @ ..] = rest else {
            return Err(fail(&path));
        };
        if op.quoted || op.value != ":=" || end.quoted || end.value != ";" {
            return Err(fail(&path));
        }
        let i = expanded
            .leaves
            .iter()
            .position(|l| l.segments == segments)
            .ok_or_else(|| fail(&path))?;
        if values[i].origin == "assignment" {
            return Err(fail(&path));
        }
        values[i].value = scalar_value(&expanded.leaves[i].data_type, std::slice::from_ref(*t))
            .ok_or_else(|| fail(&path))?;
        values[i].origin = "assignment";
        rest = tail;
    }
    Ok(values)
}

/// 根据结构化字段段回查声明，保留跨文件 UDT 中真正的字段来源。
pub fn source_leaves(
    tree: &[FieldNode],
    fields: &[Field],
    types: &BTreeMap<String, Vec<Field>>,
) -> Vec<ExpandedLeaf> {
    let mut leaves = structured_leaves(tree);
    for leaf in &mut leaves {
        let mut fs = fields;
        for segment in &leaf.segments {
            if let PathSegment::Field(name) = segment {
                let Some(field) = fs.iter().find(|f| f.name == *name) else {
                    break;
                };
                let mut kind = &field.kind;
                if let Type::Array(_, _, inner) = kind {
                    kind = inner
                }
                match kind {
                    Type::Reference(r) => {
                        let Some(children) = types.get(&r.to_ascii_lowercase()) else {
                            break;
                        };
                        fs = children;
                    }
                    Type::Struct(children) => fs = children,
                    Type::Scalar(s) => {
                        leaf.source_file = field.file.clone();
                        leaf.default_string_capacity = s == "STRING";
                        break;
                    }
                    _ => break,
                }
            }
        }
    }
    leaves
}

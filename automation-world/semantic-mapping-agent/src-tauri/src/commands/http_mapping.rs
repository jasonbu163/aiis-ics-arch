//! SMA HTTP 命令适配器：显式采集、独立调度及预览令牌确认。
use crate::{
    contracts::http_mapping::*,
    services::{
        http_mapping::{HttpMappingService, RuntimeStatus},
        http_scheduler::{SchedulerSide, SchedulerStatus},
    },
};
use serde_json::Value;
use std::collections::BTreeMap;
use tauri::State;

#[tauri::command]
pub(crate) async fn sma_catalog_choices(
    app: tauri::AppHandle,
) -> Result<Option<Vec<Value>>, String> {
    use std::io::Read;
    use tauri_plugin_dialog::DialogExt;
    let Some(file) = app
        .dialog()
        .file()
        .add_filter("JSON", &["json"])
        .blocking_pick_file()
    else {
        return Ok(None);
    };
    let path = file.into_path().map_err(|_| "catalog_invalid")?;
    if !path.is_file() {
        return Err("catalog_invalid".into());
    }
    const MAX: u64 = 16 * 1024 * 1024;
    let mut data = Vec::new();
    std::fs::File::open(path)
        .and_then(|f| f.take(MAX + 1).read_to_end(&mut data))
        .map_err(|_| "catalog_invalid")?;
    if data.len() as u64 > MAX {
        return Err("catalog_capacity".into());
    }
    crate::domain::http_mapping::catalog::choices(&data).map(Some)
}

#[tauri::command]
pub(crate) async fn sma_test_source(
    state: State<'_, HttpMappingService>,
    source_key: String,
) -> Result<SourceTest, String> {
    state.test_source(&source_key).await
}

#[tauri::command]
pub(crate) fn sma_latest_sources(
    state: State<'_, HttpMappingService>,
) -> Result<Vec<SourceState>, String> {
    state.latest()
}

#[tauri::command]
pub(crate) fn sma_preview_mapping(
    state: State<'_, HttpMappingService>,
    mapping_id: String,
    expected_revision: u64,
) -> Result<PostPreview, String> {
    state.preview_mapping(&mapping_id, expected_revision)
}

#[tauri::command]
pub(crate) fn sma_preview_target(
    state: State<'_, HttpMappingService>,
    target_api_id: String,
    expected_revision: u64,
    values: BTreeMap<String, Value>,
) -> Result<PostPreview, String> {
    state.preview_target(&target_api_id, expected_revision, values)
}

#[tauri::command]
pub(crate) async fn sma_confirm_post(
    state: State<'_, HttpMappingService>,
    token: String,
) -> Result<PostResult, String> {
    state.confirm_post(&token).await
}

#[tauri::command]
pub(crate) fn sma_cancel_post(state: State<'_, HttpMappingService>, token: String) {
    state.cancel_post(&token);
}

#[tauri::command]
pub(crate) async fn sma_start_runtime(
    state: State<'_, HttpMappingService>,
    side: SchedulerSide,
) -> Result<SchedulerStatus, String> {
    state.start(side)
}

#[tauri::command]
pub(crate) fn sma_stop_runtime(
    state: State<'_, HttpMappingService>,
    side: SchedulerSide,
) -> SchedulerStatus {
    state.stop(side)
}

#[tauri::command]
pub(crate) fn sma_runtime_status(state: State<'_, HttpMappingService>) -> RuntimeStatus {
    state.status()
}

#[tauri::command]
pub(crate) fn sma_load_http_startup(
    profile: State<'_, crate::config::ResolvedProfile>,
) -> Result<crate::config::runtime_startup::HttpStartupPreferences, String> {
    crate::config::runtime_startup::HttpStartupPreferences::load(
        &profile.http_startup_preferences_path(),
    )
}

#[tauri::command]
pub(crate) fn sma_save_http_startup(
    profile: State<'_, crate::config::ResolvedProfile>,
    preferences: crate::config::runtime_startup::HttpStartupPreferences,
) -> Result<crate::config::runtime_startup::HttpStartupPreferences, String> {
    preferences.save(&profile.http_startup_preferences_path())
}

//! 目录导入与解除绑定的桌面 IPC，文件选择由原生对话框完成。
use super::*;
use ds_runtime::services::catalog_import::{
    self, CancelIntent, ConfirmIntent, DetachIntent, PreviewIntent,
};
use tauri_plugin_dialog::DialogExt;
#[derive(serde::Deserialize)]
#[serde(deny_unknown_fields)]
pub struct ChooseIntent {}
#[tauri::command]
pub async fn ds_catalog_import_choose(
    host: tauri::AppHandle,
    s: State<'_, Desktop>,
    request: dto::Operation<ChooseIntent>,
) -> Result<Reply, String> {
    Ok(operation(
        s.runtime.clone(),
        request,
        false,
        "ds_catalog_import_choose",
        move |app, _| {
            let Some(file) = host
                .dialog()
                .file()
                .add_filter("JSON", &["json"])
                .blocking_pick_file()
            else {
                return runtime_queries::value("cancelled");
            };
            let path = file.into_path().map_err(|_| "catalog_file_unavailable")?;
            catalog_import::choose(app, &path)
        },
    )
    .await)
}
#[tauri::command]
pub async fn ds_catalog_import_preview(
    s: State<'_, Desktop>,
    request: dto::Operation<PreviewIntent>,
) -> Result<Reply, String> {
    Ok(operation(
        s.runtime.clone(),
        request,
        false,
        "ds_catalog_import_preview",
        |app, p| runtime_queries::value(catalog_import::preview(app, p)?),
    )
    .await)
}
#[tauri::command]
pub async fn ds_catalog_import_confirm(
    s: State<'_, Desktop>,
    request: dto::Operation<ConfirmIntent>,
) -> Result<Reply, String> {
    Ok(operation(
        s.runtime.clone(),
        request,
        true,
        "ds_catalog_import_confirm",
        |app, p| runtime_queries::value(catalog_import::confirm(app, p)?),
    )
    .await)
}
#[tauri::command]
pub async fn ds_catalog_import_cancel(
    s: State<'_, Desktop>,
    request: dto::Operation<CancelIntent>,
) -> Result<Reply, String> {
    Ok(operation(
        s.runtime.clone(),
        request,
        false,
        "ds_catalog_import_cancel",
        catalog_import::cancel,
    )
    .await)
}

#[tauri::command]
pub async fn ds_catalog_detach_preview(
    s: State<'_, Desktop>,
    request: dto::Operation<DetachIntent>,
) -> Result<Reply, String> {
    Ok(operation(
        s.runtime.clone(),
        request,
        false,
        "ds_catalog_detach_preview",
        |app, p| runtime_queries::value(catalog_import::preview_detach(&app.configuration, p)?),
    )
    .await)
}

#[tauri::command]
pub async fn ds_catalog_detach_confirm(
    s: State<'_, Desktop>,
    request: dto::Operation<dto::Confirmation>,
) -> Result<Reply, String> {
    Ok(operation(
        s.runtime.clone(),
        request,
        true,
        "ds_catalog_detach_confirm",
        |app, p| {
            runtime_queries::value(app.configuration.confirm(
                "catalog_detach",
                &p.token,
                &p.expected_etag,
                &p.candidate_sha256,
            )?)
        },
    )
    .await)
}

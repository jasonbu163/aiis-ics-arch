//! File Path: /field-flow-studio/src-tauri/src/main.rs
//! Description: Native executable entrypoint for Field Flow Studio
//! Main Features:
//!   - Hides the console window in Windows release builds
//!   - Delegates startup to the shared Tauri library module

#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    aiis_ics_control_agent_lib::run()
}

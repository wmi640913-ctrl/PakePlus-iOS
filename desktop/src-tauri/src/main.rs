#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{webview::NewWindowResponse, Manager, WebviewWindowBuilder};

fn is_local(url: &tauri::Url) -> bool {
    matches!(
        (url.scheme(), url.host_str()),
        ("tauri", Some("localhost")) | ("http", Some("tauri.localhost"))
    )
}

fn is_web_url(url: &tauri::Url) -> bool {
    matches!(url.scheme(), "http" | "https")
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let config = &app.config().app.windows[0];
            let handle = app.handle().clone();
            let label = config.label.clone();
            WebviewWindowBuilder::from_config(app, config)?
                .on_navigation(|url| is_local(url) || is_web_url(url))
                .on_new_window(move |url, _| {
                    if is_web_url(&url) {
                        let handle = handle.clone();
                        let label = label.clone();
                        tauri::async_runtime::spawn(async move {
                            if let Some(window) = handle.get_webview_window(&label) {
                                if let Err(error) = window.navigate(url) {
                                    eprintln!("Could not load link in Calculator: {error}");
                                }
                            }
                        });
                    }
                    NewWindowResponse::Deny
                })
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Could not run Calculator");
}

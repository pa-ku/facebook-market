#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::webview::NewWindowResponse;
use tauri::{Url, WebviewUrl, WebviewWindowBuilder};

const START_URL: &str = "https://www.facebook.com/marketplace/";
const USER_AGENT: &str = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36";
const CLEANUP_SCRIPT: &str = include_str!("../../cleanup.js");

// Rutas de Facebook permitidas, además de /marketplace/...
// Solo las imprescindibles para iniciar sesión y verificar la cuenta.
const ALLOWED_PATHS: &[&str] = &[
    "/marketplace",
    "/login",
    "/checkpoint",
    "/two_step_verification",
    "/recover",
];

fn is_allowed(url: &Url) -> bool {
    match url.scheme() {
        "http" | "https" => {}
        _ => return false,
    }

    let host = url.host_str().unwrap_or("").to_ascii_lowercase();
    let is_facebook = matches!(
        host.as_str(),
        "facebook.com" | "www.facebook.com" | "m.facebook.com" | "web.facebook.com"
    );
    if !is_facebook {
        return false;
    }

    let path = url.path();
    ALLOWED_PATHS.iter().any(|prefix| {
        path == *prefix
            || path
                .strip_prefix(prefix)
                .map_or(false, |rest| rest.starts_with('/'))
    })
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let start: Url = START_URL.parse().expect("URL inicial inválida");
            WebviewWindowBuilder::new(app, "main", WebviewUrl::External(start))
                .title("Facebook Marketplace")
                .inner_size(1280.0, 900.0)
                .min_inner_size(800.0, 600.0)
                .center()
                .user_agent(USER_AGENT)
                .initialization_script(CLEANUP_SCRIPT)
                .on_navigation(|url| is_allowed(url))
                .on_new_window(|_url, _features| NewWindowResponse::Deny)
                .build()?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error al iniciar Facebook Marketplace");
}

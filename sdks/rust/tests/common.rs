#![allow(dead_code, missing_docs)]

use std::path::PathBuf;

pub fn repo(parts: &[&str]) -> PathBuf {
    let mut p = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("..")
        .join("..");
    for part in parts {
        p.push(part);
    }
    p
}

pub fn read_json(parts: &[&str]) -> serde_json::Value {
    serde_json::from_str(&std::fs::read_to_string(repo(parts)).expect("fixture")).expect("json")
}

pub fn sign(body: &str, t: u64, secret: &str) -> String {
    use hmac::{Hmac, Mac};
    let mut mac = Hmac::<sha2::Sha256>::new_from_slice(secret.as_bytes()).unwrap();
    mac.update(format!("{t}.{body}").as_bytes());
    format!("t={t},v1={}", hex::encode(mac.finalize().into_bytes()))
}

pub fn now() -> u64 {
    std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_secs()
}

pub const AUTOMATION: &str = r#"{"id":"5b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e","name":"Free guide","platform":"INSTAGRAM","status":"ACTIVE","triggerCount":3,"sentCount":3,"failCount":0,"trigger":{"type":"COMMENT"},"action":null}"#;

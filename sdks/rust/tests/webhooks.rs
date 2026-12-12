#![allow(missing_docs)]
mod common;

use autodm_sdk::webhooks::{EVENT_TYPES, VerifyOptions, WebhookError, WebhookEvent, verify};
use common::{now, read_json, sign};
use std::time::Duration;

#[test]
fn shared_signature_vectors() {
    let file = read_json(&["fixtures", "webhooks", "signatures.json"]);
    let secret = file["secret"].as_str().unwrap();
    let tolerance = Duration::from_secs(file["toleranceSeconds"].as_u64().unwrap());
    for case in file["cases"].as_array().unwrap() {
        let name = case["name"].as_str().unwrap();
        let payload = case["payload"].as_str().unwrap();
        let options = VerifyOptions {
            tolerance: Some(tolerance),
            now: Some(case["now"].as_u64().unwrap()),
        };
        let result = verify(payload.as_bytes(), case["header"].as_str(), secret, options);
        if case["expect"] == "ok" {
            let event = result.unwrap_or_else(|e| panic!("{name}: {e}"));
            let expected: serde_json::Value = serde_json::from_str(payload).unwrap();
            assert_eq!(event.id(), expected["id"], "{name}");
            assert_eq!(event.event_type(), expected["type"], "{name}");
        } else {
            let err = result
                .err()
                .unwrap_or_else(|| panic!("{name}: expected an error"));
            assert_eq!(err.code(), case["expect"]["error"], "{name}");
        }
    }
}

#[test]
fn every_event_fixture_becomes_its_variant() {
    let types = read_json(&["fixtures", "webhooks", "events", "index.json"]);
    let types: Vec<&str> = types
        .as_array()
        .unwrap()
        .iter()
        .map(|t| t.as_str().unwrap())
        .collect();
    let mut known: Vec<&str> = EVENT_TYPES.to_vec();
    known.sort();
    let mut fixtures = types.clone();
    fixtures.sort();
    assert_eq!(
        known, fixtures,
        "src/webhooks.rs must list exactly the spec's event types"
    );

    for event_type in types {
        let body = read_json(&[
            "fixtures",
            "webhooks",
            "events",
            &format!("{event_type}.json"),
        ])
        .to_string();
        let event = verify(
            body.as_bytes(),
            Some(&sign(&body, now(), "whsec_fixture")),
            "whsec_fixture",
            VerifyOptions::default(),
        )
        .unwrap_or_else(|e| panic!("{event_type}: {e}"));
        assert!(
            !matches!(event, WebhookEvent::Unknown(_)),
            "{event_type} did not decode into its struct"
        );
        assert_eq!(event.event_type(), event_type);
        assert!(event.id().starts_with("evt_"));
    }
}

#[test]
fn typed_data_is_readable() {
    let body =
        read_json(&["fixtures", "webhooks", "events", "shop.order.refunded.json"]).to_string();
    match verify(
        body.as_bytes(),
        Some(&sign(&body, now(), "s")),
        "s",
        VerifyOptions::default(),
    )
    .unwrap()
    {
        WebhookEvent::ShopOrderRefunded(e) => {
            assert!(e.data.amount_minor > 0);
            assert_eq!(e.data.order.currency, "INR");
        }
        other => panic!("unexpected {other:?}"),
    }
}

#[test]
fn unknown_type_is_generic() {
    let body =
        r#"{"id":"evt_1","type":"brand.new","createdAt":"2026-12-12T00:00:00Z","data":{"x":1}}"#;
    match verify(
        body.as_bytes(),
        Some(&sign(body, now(), "s")),
        "s",
        VerifyOptions::default(),
    )
    .unwrap()
    {
        WebhookEvent::Unknown(e) => {
            assert_eq!(e.event_type, "brand.new");
            assert_eq!(e.data["x"], 1);
        }
        other => panic!("unexpected {other:?}"),
    }
}

#[test]
fn invalid_payloads_and_secrets() {
    for body in ["[1]", "\"x\"", ""] {
        let err = verify(
            body.as_bytes(),
            Some(&sign(body, now(), "s")),
            "s",
            VerifyOptions::default(),
        )
        .unwrap_err();
        assert_eq!(err, WebhookError::InvalidPayload, "{body}");
    }
    assert_eq!(
        verify(b"{}", Some("t=1,v1=00"), "", VerifyOptions::default()).unwrap_err(),
        WebhookError::MissingSecret
    );
    let huge = format!("t=99999999999999999999999,v1={}", "0".repeat(64));
    assert_eq!(
        verify(b"{}", Some(&huge), "s", VerifyOptions::default()).unwrap_err(),
        WebhookError::MalformedHeader
    );
    assert_eq!(
        verify(b"{}", None, "s", VerifyOptions::default()).unwrap_err(),
        WebhookError::MalformedHeader
    );
}

#[test]
fn client_webhooks_read_the_header_map() {
    let file = read_json(&["fixtures", "webhooks", "signatures.json"]);
    let case = &file["cases"][0];
    let client = autodm_sdk::Client::builder()
        .api_key("k")
        .webhook_secret(file["secret"].as_str().unwrap())
        .build()
        .unwrap();
    let mut headers = reqwest::header::HeaderMap::new();
    headers.insert(
        "autodm-signature",
        case["header"].as_str().unwrap().parse().unwrap(),
    );
    let options = VerifyOptions {
        tolerance: None,
        now: case["now"].as_u64(),
    };
    let event = client
        .webhooks()
        .verify_with(
            case["payload"].as_str().unwrap().as_bytes(),
            &headers,
            options,
        )
        .unwrap();
    assert!(matches!(event, WebhookEvent::ContactCreated(_)));

    unsafe_free_env_check();
}

fn unsafe_free_env_check() {
    let client = autodm_sdk::Client::builder().api_key("k").build().unwrap();
    if std::env::var("AUTODM_WEBHOOK_SECRET").is_err() {
        let err = client
            .webhooks()
            .verify(b"{}", &reqwest::header::HeaderMap::new())
            .unwrap_err();
        assert_eq!(err, WebhookError::MissingSecret);
    }
}

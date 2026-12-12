#![allow(missing_docs)]
mod common;

use std::sync::{Arc, Mutex};
use std::time::Duration;

use autodm_sdk::models::{
    AutomationCreate, TemplateCreate, WhatsAppContactUpdate, WhatsAppMessageSend,
};
use autodm_sdk::{ApiErrorKind, Client, ContactListParams, Error, ListParams, MessageListParams};
use common::AUTOMATION;
use futures_util::StreamExt;
use wiremock::matchers::{method, path};
use wiremock::{Mock, MockServer, Request, Respond, ResponseTemplate};

struct Seq(Mutex<Vec<ResponseTemplate>>);
impl Respond for Seq {
    fn respond(&self, _: &Request) -> ResponseTemplate {
        let mut v = self.0.lock().unwrap();
        if v.len() > 1 {
            v.remove(0)
        } else {
            v[0].clone()
        }
    }
}

fn json(status: u16, body: &str) -> ResponseTemplate {
    ResponseTemplate::new(status)
        .insert_header("content-type", "application/json")
        .set_body_string(body)
}

async fn server(replies: Vec<ResponseTemplate>) -> MockServer {
    let server = MockServer::start().await;
    Mock::given(wiremock::matchers::any())
        .respond_with(Seq(Mutex::new(replies)))
        .mount(&server)
        .await;
    server
}

fn client(server: &MockServer) -> Client {
    Client::builder()
        .api_key("adpk_test")
        .base_url(format!("{}/public/v1", server.uri()))
        .sleep_fn(|_| async {})
        .build()
        .unwrap()
}

async fn requests(server: &MockServer) -> Vec<Request> {
    server.received_requests().await.unwrap()
}

fn page(key: &str, items: &str, page: u32, total_pages: u32) -> ResponseTemplate {
    json(
        200,
        &format!(
            r#"{{"{key}":{items},"total":3,"page":{page},"limit":2,"totalPages":{total_pages}}}"#
        ),
    )
}

#[tokio::test]
async fn request_shape() {
    let s = server(vec![page("automations", "[]", 1, 1)]).await;
    let c = Client::builder()
        .api_key("adpk_test")
        .base_url(format!("{}/public/v1", s.uri()))
        .header("x-team".parse().unwrap(), "growth".parse().unwrap())
        .build()
        .unwrap();
    c.automations()
        .list(ListParams {
            page: Some(2),
            limit: Some(50),
        })
        .await
        .unwrap();
    let r = &requests(&s).await[0];
    assert_eq!(r.url.path(), "/public/v1/automations");
    assert_eq!(r.url.query(), Some("page=2&limit=50"));
    assert_eq!(r.headers["authorization"], "Bearer adpk_test");
    assert_eq!(
        r.headers["x-autodm-sdk"],
        concat!("rust/", env!("CARGO_PKG_VERSION"))
    );
    assert_eq!(
        r.headers["user-agent"],
        concat!("autodm-sdk-rust/", env!("CARGO_PKG_VERSION"))
    );
    assert_eq!(r.headers["x-team"], "growth");
    assert!(!r.headers.contains_key("content-type"));
}

#[tokio::test]
async fn path_escaping_and_body() {
    let s = server(vec![json(200, "{}")]).await;
    let update = WhatsAppContactUpdate {
        name: Some(Some("Jane".into())),
        ..Default::default()
    };
    client(&s)
        .whatsapp()
        .contacts()
        .update("a/b", &update)
        .await
        .unwrap();
    let r = &requests(&s).await[0];
    assert_eq!(r.method.as_str(), "PATCH");
    assert_eq!(r.url.path(), "/public/v1/whatsapp/contacts/a%2Fb");
    assert_eq!(
        serde_json::from_slice::<serde_json::Value>(&r.body).unwrap(),
        serde_json::json!({"name": "Jane"})
    );
    assert_eq!(r.headers["content-type"], "application/json");

    let s2 = server(vec![json(200, "{}")]).await;
    let clear = WhatsAppContactUpdate {
        name: Some(None),
        ..Default::default()
    };
    client(&s2)
        .whatsapp()
        .contacts()
        .update("c1", &clear)
        .await
        .unwrap();
    assert_eq!(
        serde_json::from_slice::<serde_json::Value>(&requests(&s2).await[0].body).unwrap(),
        serde_json::json!({"name": null})
    );
}

#[tokio::test]
async fn missing_key() {
    if std::env::var("AUTODM_API_KEY").is_err() {
        assert!(matches!(Client::new(), Err(Error::Config(m)) if m.contains("AUTODM_API_KEY")));
    }
}

#[tokio::test]
async fn error_mapping() {
    for (status, kind) in [
        (400, ApiErrorKind::BadRequest),
        (401, ApiErrorKind::Authentication),
        (403, ApiErrorKind::PermissionDenied),
        (404, ApiErrorKind::NotFound),
        (409, ApiErrorKind::Conflict),
        (422, ApiErrorKind::UnprocessableEntity),
        (500, ApiErrorKind::Server),
        (418, ApiErrorKind::Other),
    ] {
        let s = server(vec![json(
            status,
            r#"{"message":["name is required","bad id"]}"#,
        )])
        .await;
        let err = client(&s)
            .with_max_retries(0)
            .automations()
            .retrieve("x")
            .await
            .unwrap_err();
        let api = err.api().expect("api error");
        assert_eq!(api.kind(), kind);
        assert_eq!(api.status, status);
        assert_eq!(
            err.to_string(),
            format!("{status}: name is required; bad id")
        );
    }
}

#[tokio::test]
async fn error_bodies() {
    for (reply, want) in [
        (
            ResponseTemplate::new(418).set_body_string("teapot"),
            "418: teapot",
        ),
        (ResponseTemplate::new(418), "418: request failed"),
        (json(418, r#"{"message":"plain"}"#), "418: plain"),
    ] {
        let s = server(vec![reply]).await;
        let err = client(&s)
            .templates()
            .list(ListParams::default())
            .await
            .unwrap_err();
        assert_eq!(err.to_string(), want);
    }
}

#[tokio::test]
async fn rate_limit_details() {
    let s = server(vec![
        json(429, r#"{"message":"Too many"}"#)
            .insert_header("retry-after", "42")
            .insert_header("ratelimit-remaining", "0")
            .insert_header("ratelimit-limit", "60")
            .insert_header("ratelimit-reset", "x"),
    ])
    .await;
    let err = client(&s)
        .with_max_retries(0)
        .automations()
        .list(ListParams::default())
        .await
        .unwrap_err();
    let api = err.api().unwrap();
    assert_eq!(api.kind(), ApiErrorKind::RateLimited);
    assert_eq!(api.retry_after(), Some(Duration::from_secs(42)));
    assert_eq!(
        (
            api.rate_limit.limit,
            api.rate_limit.remaining,
            api.rate_limit.reset_seconds
        ),
        (Some(60), Some(0), None)
    );
}

#[tokio::test]
async fn retries_get_on_503_and_429() {
    let s = server(vec![
        json(503, "{}").insert_header("retry-after", "0"),
        json(429, "{}").insert_header("retry-after", "0"),
        json(200, r#"{"accounts":[]}"#),
    ])
    .await;
    assert!(client(&s).whatsapp().accounts().await.unwrap().is_empty());
    let counts: Vec<String> = requests(&s)
        .await
        .iter()
        .map(|r| {
            r.headers["x-autodm-retry-count"]
                .to_str()
                .unwrap()
                .to_owned()
        })
        .collect();
    assert_eq!(counts, ["0", "1", "2"]);
}

#[tokio::test]
async fn long_retry_after_falls_back_to_backoff() {
    let s = server(vec![
        json(503, "{}").insert_header("retry-after", "3600"),
        json(200, r#"{"accounts":[]}"#),
    ])
    .await;
    let waits = Arc::new(Mutex::new(Vec::new()));
    let w = waits.clone();
    let c = Client::builder()
        .api_key("k")
        .base_url(format!("{}/public/v1", s.uri()))
        .sleep_fn(move |d| {
            w.lock().unwrap().push(d);
            async {}
        })
        .build()
        .unwrap();
    c.whatsapp().accounts().await.unwrap();
    let first = waits.lock().unwrap()[0];
    assert!(
        first > Duration::ZERO && first <= Duration::from_millis(500),
        "{first:?}"
    );
}

#[tokio::test]
async fn no_retry_for_non_idempotent_post() {
    let s = server(vec![
        json(500, "{}").insert_header("retry-after", "0"),
        json(201, AUTOMATION),
    ])
    .await;
    let err = client(&s)
        .automations()
        .create(&AutomationCreate::default())
        .await
        .unwrap_err();
    assert_eq!(err.api().unwrap().kind(), ApiErrorKind::Server);
    assert_eq!(requests(&s).await.len(), 1);

    let down = Client::builder()
        .api_key("k")
        .base_url("http://127.0.0.1:1")
        .sleep_fn(|_| async {})
        .build()
        .unwrap();
    let err = down
        .templates()
        .create(&TemplateCreate::default())
        .await
        .unwrap_err();
    assert!(matches!(err, Error::Connection(_)), "{err:?}");
}

#[tokio::test]
async fn post_retried_on_429() {
    let s = server(vec![
        json(429, "{}").insert_header("retry-after", "0"),
        json(201, AUTOMATION),
    ])
    .await;
    let created = client(&s)
        .automations()
        .create(&AutomationCreate::default())
        .await
        .unwrap();
    assert_eq!(created.name, "Free guide");
    assert!(created.action.is_none());
    assert_eq!(requests(&s).await.len(), 2);
}

#[tokio::test]
async fn idempotency_key_added_once_and_kept() {
    let s = server(vec![
        json(503, "{}").insert_header("retry-after", "0"),
        json(201, "{}"),
    ])
    .await;
    let send = WhatsAppMessageSend {
        to: Some("15551234567".into()),
        ..Default::default()
    };
    client(&s).whatsapp().messages().send(&send).await.unwrap();
    let keys: Vec<String> = requests(&s)
        .await
        .iter()
        .map(|r| {
            serde_json::from_slice::<serde_json::Value>(&r.body).unwrap()["idempotencyKey"]
                .as_str()
                .unwrap()
                .to_owned()
        })
        .collect();
    assert_eq!(keys[0].len(), 36);
    assert_eq!(keys[0], keys[1]);

    let s2 = server(vec![json(201, "{}")]).await;
    let own = WhatsAppMessageSend {
        idempotency_key: Some("order-42".into()),
        ..Default::default()
    };
    client(&s2).whatsapp().messages().send(&own).await.unwrap();
    let body: serde_json::Value = serde_json::from_slice(&requests(&s2).await[0].body).unwrap();
    assert_eq!(body["idempotencyKey"], "order-42");
}

#[tokio::test]
async fn timeout_and_decode_errors() {
    let s = server(vec![json(200, "{}").set_delay(Duration::from_millis(500))]).await;
    let err = client(&s)
        .with_timeout(Duration::from_millis(50))
        .with_max_retries(0)
        .automations()
        .list(ListParams::default())
        .await
        .unwrap_err();
    assert!(matches!(err, Error::Timeout(_)), "{err:?}");

    let s2 = server(vec![json(200, r#"{"automations":"nope"}"#)]).await;
    let err = client(&s2)
        .automations()
        .list(ListParams::default())
        .await
        .unwrap_err();
    assert!(
        matches!(&err, Error::Decode { body, .. } if body.contains("nope")),
        "{err:?}"
    );
}

#[tokio::test]
async fn list_all_walks_pages() {
    let two = format!("[{AUTOMATION},{AUTOMATION}]");
    let s = server(vec![
        page("automations", &two, 1, 2),
        page("automations", &format!("[{AUTOMATION}]"), 2, 2),
    ])
    .await;
    let c = client(&s);
    let items: Vec<_> = c
        .automations()
        .list_all(ListParams {
            page: None,
            limit: Some(2),
        })
        .collect()
        .await;
    assert_eq!(items.len(), 3);
    assert!(items.iter().all(Result::is_ok));

    let tpl = r#"[{"id":"5b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e","name":"T","format":"TEXT","messages":[]}]"#;
    let s2 = server(vec![page("templates", tpl, 1, 1)]).await;
    let c2 = client(&s2);
    assert_eq!(
        c2.templates()
            .list_all(ListParams::default())
            .collect::<Vec<_>>()
            .await
            .len(),
        1
    );

    let s3 = server(vec![
        page("contacts", "[{},{}]", 1, 2),
        page("contacts", "[{}]", 2, 2),
    ])
    .await;
    let c3 = client(&s3);
    let params = ContactListParams {
        account_id: "a".into(),
        tag: Some("lead".into()),
        ..Default::default()
    };
    assert_eq!(
        c3.whatsapp()
            .contacts()
            .list_all(params)
            .collect::<Vec<_>>()
            .await
            .len(),
        3
    );
    assert_eq!(
        requests(&s3).await[0].url.query(),
        Some("accountId=a&tag=lead&page=1")
    );

    let s4 = server(vec![
        page("messages", "[{}]", 3, 9),
        page("messages", "[]", 4, 9),
    ])
    .await;
    let c4 = client(&s4);
    let mp = MessageListParams {
        status: Some("READ".into()),
        page: ListParams {
            page: Some(3),
            limit: None,
        },
        ..Default::default()
    };
    assert_eq!(
        c4.whatsapp()
            .messages()
            .list_all(mp)
            .collect::<Vec<_>>()
            .await
            .len(),
        1
    );
}

#[tokio::test]
async fn list_all_stops_on_error() {
    let s = server(vec![json(404, "{}")]).await;
    let c = client(&s);
    let items: Vec<_> = c
        .automations()
        .list_all(ListParams::default())
        .collect()
        .await;
    assert_eq!(items.len(), 1);
    assert!(items[0].is_err());
}

#[tokio::test]
async fn delete_returns_bool() {
    let s = server(vec![json(200, r#"{"deleted":true}"#)]).await;
    assert!(client(&s).whatsapp().contacts().delete("c1").await.unwrap());
    let s2 = server(vec![ResponseTemplate::new(204)]).await;
    assert!(
        !client(&s2)
            .whatsapp()
            .contacts()
            .delete("c1")
            .await
            .unwrap()
    );
}

#[allow(dead_code)]
fn unused_matchers() {
    let _ = (method("GET"), path("/"));
}

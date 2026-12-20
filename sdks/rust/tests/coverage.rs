#![allow(missing_docs)]
mod common;

use autodm_sdk::models::{
    AutomationCreate, TemplateCreate, WhatsAppContactCreate, WhatsAppContactUpdate,
    WhatsAppMessageSend,
};
use autodm_sdk::{Client, ContactListParams, ListParams, MessageListParams};
use common::{AUTOMATION, read_json};
use wiremock::{Mock, MockServer, Request, Respond, ResponseTemplate};

struct Generic;
impl Respond for Generic {
    fn respond(&self, r: &Request) -> ResponseTemplate {
        let mut body: serde_json::Value = serde_json::from_str(AUTOMATION).unwrap();
        let path = r.url.path();
        let list_key = [
            "/whatsapp/contacts",
            "/whatsapp/messages",
            "/whatsapp/accounts",
            "/whatsapp/templates",
            "/whatsapp/flows",
            "/templates",
            "/automations",
        ]
        .iter()
        .find(|p| path.ends_with(*p))
        .map(|p| p.rsplit('/').next().unwrap());
        let extra =
            serde_json::json!({"format":"TEXT","total":0,"page":1,"limit":25,"totalPages":1});
        body.as_object_mut()
            .unwrap()
            .extend(extra.as_object().unwrap().clone());
        body["messages"] = serde_json::json!([]);
        if let Some(key) = list_key {
            body[key] = serde_json::json!([]);
        }
        if path.contains("/whatsapp/messages") {
            body["status"] = "ACCEPTED".into();
        }
        ResponseTemplate::new(200)
            .insert_header("content-type", "application/json")
            .set_body_json(body)
    }
}

#[tokio::test]
async fn every_operation_in_the_spec_has_a_method() {
    let spec = read_json(&["spec", "openapi.json"]);
    let mut expected: Vec<String> = Vec::new();
    for (p, ops) in spec["paths"].as_object().unwrap() {
        for (m, op) in ops.as_object().unwrap() {
            if op["operationId"] != "getOpenApi" {
                expected.push(format!("{} {}", m.to_uppercase(), p));
            }
        }
    }

    let server = MockServer::start().await;
    Mock::given(wiremock::matchers::any())
        .respond_with(Generic)
        .mount(&server)
        .await;
    let c = Client::builder()
        .api_key("k")
        .base_url(format!("{}/public/v1", server.uri()))
        .build()
        .unwrap();
    let id = "{id}";
    c.automations().list(ListParams::default()).await.unwrap();
    c.automations()
        .create(&AutomationCreate::default())
        .await
        .unwrap();
    c.automations().retrieve(id).await.unwrap();
    c.automations().pause(id).await.unwrap();
    c.automations().resume(id).await.unwrap();
    c.automations().stats(id).await.unwrap();
    c.templates().list(ListParams::default()).await.unwrap();
    c.templates()
        .create(&TemplateCreate::default())
        .await
        .unwrap();
    c.templates().retrieve(id).await.unwrap();
    c.whatsapp().accounts().await.unwrap();
    c.whatsapp().templates("a").await.unwrap();
    c.whatsapp().flows("a").await.unwrap();
    c.whatsapp()
        .contacts()
        .list(&ContactListParams {
            account_id: "a".into(),
            ..Default::default()
        })
        .await
        .unwrap();
    c.whatsapp()
        .contacts()
        .create(&WhatsAppContactCreate::default())
        .await
        .unwrap();
    c.whatsapp().contacts().retrieve(id).await.unwrap();
    c.whatsapp()
        .contacts()
        .update(id, &WhatsAppContactUpdate::default())
        .await
        .unwrap();
    c.whatsapp().contacts().delete(id).await.unwrap();
    c.whatsapp()
        .messages()
        .send(&WhatsAppMessageSend::default())
        .await
        .unwrap();
    c.whatsapp()
        .messages()
        .list(&MessageListParams::default())
        .await
        .unwrap();
    c.whatsapp().messages().retrieve(id).await.unwrap();

    let mut called: Vec<String> = server
        .received_requests()
        .await
        .unwrap()
        .iter()
        .map(|r| {
            let p = percent(r.url.path());
            format!("{} {}", r.method, &p["/public/v1".len()..])
        })
        .collect();
    called.sort();
    called.dedup();
    expected.sort();
    assert_eq!(called, expected);
}

fn percent(s: &str) -> String {
    url::form_urlencoded::parse(format!("x={}", s.replace('+', "%2B")).as_bytes())
        .next()
        .unwrap()
        .1
        .into_owned()
}

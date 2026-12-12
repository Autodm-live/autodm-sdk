#![allow(missing_docs)]
//! Calls the real API with a read-only key: AUTODM_LIVE_API_KEY=... cargo test --test live

use autodm_sdk::{ApiErrorKind, Client, ContactListParams, ListParams, MessageListParams};

fn client(key: &str) -> Client {
    let mut b = Client::builder().api_key(key).max_retries(3);
    if let Ok(base) = std::env::var("AUTODM_LIVE_BASE_URL") {
        if !base.is_empty() {
            b = b.base_url(base);
        }
    }
    b.build().unwrap()
}

#[tokio::test]
async fn read_endpoints_decode_into_the_models() {
    let Ok(key) = std::env::var("AUTODM_LIVE_API_KEY") else {
        return;
    };
    if key.is_empty() {
        return;
    }
    let c = client(&key);
    let page = c
        .automations()
        .list(ListParams {
            page: None,
            limit: Some(5),
        })
        .await
        .unwrap();
    if let Some(first) = page.automations.first() {
        let id = first.id.to_string();
        c.automations().retrieve(&id).await.unwrap();
        c.automations().stats(&id).await.unwrap();
    }
    c.templates()
        .list(ListParams {
            page: None,
            limit: Some(5),
        })
        .await
        .unwrap();
    match c.whatsapp().accounts().await {
        Ok(accounts) => {
            if let Some(id) = accounts.first().and_then(|a| a.id) {
                let account_id = id.to_string();
                c.whatsapp().templates(&account_id).await.unwrap();
                let params = ContactListParams {
                    account_id: account_id.clone(),
                    page: ListParams {
                        page: None,
                        limit: Some(5),
                    },
                    ..Default::default()
                };
                c.whatsapp().contacts().list(&params).await.unwrap();
                let mp = MessageListParams {
                    account_id: Some(account_id),
                    page: ListParams {
                        page: None,
                        limit: Some(5),
                    },
                    ..Default::default()
                };
                c.whatsapp().messages().list(&mp).await.unwrap();
            }
        }
        Err(e) if e.api().map(|a| a.kind()) == Some(ApiErrorKind::PermissionDenied) => {}
        Err(e) => panic!("{e}"),
    }
    let missing = c
        .automations()
        .retrieve("00000000-0000-4000-8000-000000000000")
        .await
        .unwrap_err();
    assert_eq!(
        missing.api().map(|a| a.kind()),
        Some(ApiErrorKind::NotFound)
    );
    let bad = client("adpk_invalid")
        .with_max_retries(0)
        .automations()
        .list(ListParams::default())
        .await
        .unwrap_err();
    assert_eq!(
        bad.api().map(|a| a.kind()),
        Some(ApiErrorKind::Authentication)
    );
}

//! One type per API area. Get them from the [`Client`].

use std::collections::VecDeque;

use futures_util::Stream;
use reqwest::Method;
use serde::Deserialize;

use crate::client::Client;
use crate::error::Error;
use crate::models::{
    Automation, AutomationCreate, AutomationPage, AutomationStats, Template, TemplateCreate,
    TemplatePage, WhatsAppAccount, WhatsAppContact, WhatsAppContactCreate, WhatsAppContactUpdate,
    WhatsAppFlow, WhatsAppMessage, WhatsAppMessageSend, WhatsAppTemplate,
};

fn seg(id: &str) -> String {
    url::form_urlencoded::byte_serialize(id.as_bytes())
        .collect::<String>()
        .replace('+', "%20")
}

/// Selects a page. `None` uses the API defaults (page 1, 25 rows, at most 100).
#[derive(Debug, Clone, Copy, Default)]
pub struct ListParams {
    /// Page number, from 1.
    pub page: Option<u32>,
    /// Rows per page, up to 100.
    pub limit: Option<u32>,
}

impl ListParams {
    fn query(&self) -> Vec<(&'static str, String)> {
        let mut q = Vec::new();
        if let Some(p) = self.page {
            q.push(("page", p.to_string()));
        }
        if let Some(l) = self.limit {
            q.push(("limit", l.to_string()));
        }
        q
    }
}

/// One page of a list.
#[derive(Debug, Clone, Deserialize)]
#[non_exhaustive]
pub struct Page<T> {
    /// The rows on this page.
    pub items: Vec<T>,
    /// Rows in the whole list.
    pub total: u64,
    /// This page number.
    pub page: u32,
    /// Rows per page.
    pub limit: u32,
    /// Number of pages.
    #[serde(rename = "totalPages")]
    pub total_pages: u32,
}

#[derive(Deserialize)]
struct RawContacts {
    contacts: Vec<WhatsAppContact>,
    total: u64,
    page: u32,
    limit: u32,
    #[serde(rename = "totalPages")]
    total_pages: u32,
}

#[derive(Deserialize)]
struct RawMessages {
    messages: Vec<WhatsAppMessage>,
    total: u64,
    page: u32,
    limit: u32,
    #[serde(rename = "totalPages")]
    total_pages: u32,
}

fn paginate<'a, T, F, Fut>(start: u32, fetch: F) -> impl Stream<Item = Result<T, Error>> + 'a
where
    T: 'a,
    F: Fn(u32) -> Fut + 'a,
    Fut: std::future::Future<Output = Result<(Vec<T>, u32, u32), Error>> + 'a,
{
    struct State<T, F> {
        page: u32,
        buffer: VecDeque<T>,
        done: bool,
        fetch: F,
    }
    let state = State {
        page: start.max(1),
        buffer: VecDeque::new(),
        done: false,
        fetch,
    };
    futures_util::stream::unfold(state, |mut s| async move {
        loop {
            if let Some(item) = s.buffer.pop_front() {
                return Some((Ok(item), s));
            }
            if s.done {
                return None;
            }
            match (s.fetch)(s.page).await {
                Ok((items, page, total_pages)) => {
                    s.done = page >= total_pages || items.is_empty();
                    s.buffer.extend(items);
                    s.page += 1;
                }
                Err(e) => {
                    s.done = true;
                    return Some((Err(e), s));
                }
            }
        }
    })
}

/// `/automations`
#[derive(Debug, Clone, Copy)]
pub struct Automations<'a> {
    pub(crate) client: &'a Client,
}

impl<'a> Automations<'a> {
    /// One page of automations.
    pub async fn list(&self, params: ListParams) -> Result<AutomationPage, Error> {
        self.client
            .request(Method::GET, "/automations", &params.query(), None, true)
            .await
    }

    /// Every automation, fetching pages as you poll the stream.
    pub fn list_all(
        &self,
        params: ListParams,
    ) -> impl Stream<Item = Result<Automation, Error>> + 'a {
        let this = *self;
        paginate(params.page.unwrap_or(1), move |page| async move {
            let r = this
                .list(ListParams {
                    page: Some(page),
                    limit: params.limit,
                })
                .await?;
            Ok((r.automations, r.page as u32, r.total_pages as u32))
        })
    }

    /// Creates an automation. Never retried after a server error, so it cannot be created twice.
    pub async fn create(&self, params: &AutomationCreate) -> Result<Automation, Error> {
        self.client
            .request(Method::POST, "/automations", &[], Some(params), false)
            .await
    }

    /// One automation.
    pub async fn retrieve(&self, id: &str) -> Result<Automation, Error> {
        self.client
            .request(
                Method::GET,
                &format!("/automations/{}", seg(id)),
                &[],
                None,
                true,
            )
            .await
    }

    /// Sets the status to `DISABLED`.
    pub async fn pause(&self, id: &str) -> Result<Automation, Error> {
        self.client
            .request(
                Method::POST,
                &format!("/automations/{}/pause", seg(id)),
                &[],
                None,
                true,
            )
            .await
    }

    /// Sets the status back to `ACTIVE`.
    pub async fn resume(&self, id: &str) -> Result<Automation, Error> {
        self.client
            .request(
                Method::POST,
                &format!("/automations/{}/resume", seg(id)),
                &[],
                None,
                true,
            )
            .await
    }

    /// Trigger, sent and failed counts.
    pub async fn stats(&self, id: &str) -> Result<AutomationStats, Error> {
        self.client
            .request(
                Method::GET,
                &format!("/automations/{}/stats", seg(id)),
                &[],
                None,
                true,
            )
            .await
    }
}

/// `/templates`
#[derive(Debug, Clone, Copy)]
pub struct Templates<'a> {
    pub(crate) client: &'a Client,
}

impl<'a> Templates<'a> {
    /// One page of message templates.
    pub async fn list(&self, params: ListParams) -> Result<TemplatePage, Error> {
        self.client
            .request(Method::GET, "/templates", &params.query(), None, true)
            .await
    }

    /// Every template, fetching pages as you poll the stream.
    pub fn list_all(&self, params: ListParams) -> impl Stream<Item = Result<Template, Error>> + 'a {
        let this = *self;
        paginate(params.page.unwrap_or(1), move |page| async move {
            let r = this
                .list(ListParams {
                    page: Some(page),
                    limit: params.limit,
                })
                .await?;
            Ok((r.templates, r.page as u32, r.total_pages as u32))
        })
    }

    /// Creates a template. Never retried after a server error.
    pub async fn create(&self, params: &TemplateCreate) -> Result<Template, Error> {
        self.client
            .request(Method::POST, "/templates", &[], Some(params), false)
            .await
    }

    /// One template.
    pub async fn retrieve(&self, id: &str) -> Result<Template, Error> {
        self.client
            .request(
                Method::GET,
                &format!("/templates/{}", seg(id)),
                &[],
                None,
                true,
            )
            .await
    }
}

/// `/whatsapp/*`
#[derive(Debug, Clone, Copy)]
pub struct WhatsApp<'a> {
    pub(crate) client: &'a Client,
}

impl<'a> WhatsApp<'a> {
    /// Connected numbers.
    pub async fn accounts(&self) -> Result<Vec<WhatsAppAccount>, Error> {
        #[derive(Deserialize)]
        struct Out {
            accounts: Vec<WhatsAppAccount>,
        }
        let out: Out = self
            .client
            .request(Method::GET, "/whatsapp/accounts", &[], None, true)
            .await?;
        Ok(out.accounts)
    }

    /// Approved templates of one number, with their variables in order.
    pub async fn templates(&self, account_id: &str) -> Result<Vec<WhatsAppTemplate>, Error> {
        #[derive(Deserialize)]
        struct Out {
            templates: Vec<WhatsAppTemplate>,
        }
        let q = [("accountId", account_id.to_owned())];
        let out: Out = self
            .client
            .request(Method::GET, "/whatsapp/templates", &q, None, true)
            .await?;
        Ok(out.templates)
    }

    /// Published native Flows for one number.
    pub async fn flows(&self, account_id: &str) -> Result<Vec<WhatsAppFlow>, Error> {
        #[derive(Deserialize)]
        struct Out {
            flows: Vec<WhatsAppFlow>,
        }
        let q = [("accountId", account_id.to_owned())];
        let out: Out = self
            .client
            .request(Method::GET, "/whatsapp/flows", &q, None, true)
            .await?;
        Ok(out.flows)
    }

    /// Contacts and their marketing consent.
    pub fn contacts(&self) -> WhatsAppContacts<'a> {
        WhatsAppContacts {
            client: self.client,
        }
    }

    /// Sending messages and reading their delivery status.
    pub fn messages(&self) -> WhatsAppMessages<'a> {
        WhatsAppMessages {
            client: self.client,
        }
    }
}

/// Filters for listing contacts.
#[derive(Debug, Clone, Default)]
pub struct ContactListParams {
    /// The number, from [`WhatsApp::accounts`]. Required.
    pub account_id: String,
    /// Name or phone search.
    pub search: Option<String>,
    /// Only contacts with this tag.
    pub tag: Option<String>,
    /// Consent filter.
    pub consent: Option<String>,
    /// Page and limit.
    pub page: ListParams,
}

/// `/whatsapp/contacts`
#[derive(Debug, Clone, Copy)]
pub struct WhatsAppContacts<'a> {
    client: &'a Client,
}

impl<'a> WhatsAppContacts<'a> {
    /// One page of contacts.
    pub async fn list(&self, params: &ContactListParams) -> Result<Page<WhatsAppContact>, Error> {
        let mut q = vec![("accountId", params.account_id.clone())];
        for (k, v) in [
            ("search", &params.search),
            ("tag", &params.tag),
            ("consent", &params.consent),
        ] {
            if let Some(v) = v {
                q.push((k, v.clone()));
            }
        }
        q.extend(params.page.query());
        let raw: RawContacts = self
            .client
            .request(Method::GET, "/whatsapp/contacts", &q, None, true)
            .await?;
        Ok(Page {
            items: raw.contacts,
            total: raw.total,
            page: raw.page,
            limit: raw.limit,
            total_pages: raw.total_pages,
        })
    }

    /// Every matching contact.
    pub fn list_all(
        &self,
        params: ContactListParams,
    ) -> impl Stream<Item = Result<WhatsAppContact, Error>> + 'a {
        let this = *self;
        let start = params.page.page.unwrap_or(1);
        paginate(start, move |page| {
            let mut p = params.clone();
            p.page.page = Some(page);
            async move {
                let r = this.list(&p).await?;
                Ok((r.items, r.page, r.total_pages))
            }
        })
    }

    /// Adds a contact. Never retried after a server error.
    pub async fn create(&self, params: &WhatsAppContactCreate) -> Result<WhatsAppContact, Error> {
        self.client
            .request(Method::POST, "/whatsapp/contacts", &[], Some(params), false)
            .await
    }

    /// One contact.
    pub async fn retrieve(&self, id: &str) -> Result<WhatsAppContact, Error> {
        self.client
            .request(
                Method::GET,
                &format!("/whatsapp/contacts/{}", seg(id)),
                &[],
                None,
                true,
            )
            .await
    }

    /// Changes a contact. `tags` and `custom_fields` replace the stored values as a whole.
    pub async fn update(
        &self,
        id: &str,
        params: &WhatsAppContactUpdate,
    ) -> Result<WhatsAppContact, Error> {
        self.client
            .request(
                Method::PATCH,
                &format!("/whatsapp/contacts/{}", seg(id)),
                &[],
                Some(params),
                true,
            )
            .await
    }

    /// Deletes a contact. Returns whether the API deleted it.
    pub async fn delete(&self, id: &str) -> Result<bool, Error> {
        #[derive(Deserialize, Default)]
        struct Out {
            #[serde(default)]
            deleted: bool,
        }
        let out: Option<Out> = self
            .client
            .request(
                Method::DELETE,
                &format!("/whatsapp/contacts/{}", seg(id)),
                &[],
                None,
                true,
            )
            .await?;
        Ok(out.unwrap_or_default().deleted)
    }
}

/// Filters for listing messages.
#[derive(Debug, Clone, Default)]
pub struct MessageListParams {
    /// Only this number.
    pub account_id: Option<String>,
    /// Only this status, such as `READ`.
    pub status: Option<String>,
    /// Page and limit.
    pub page: ListParams,
}

/// `/whatsapp/messages`
#[derive(Debug, Clone, Copy)]
pub struct WhatsAppMessages<'a> {
    client: &'a Client,
}

impl<'a> WhatsAppMessages<'a> {
    /// Sends a template, text, product or Flow message. When `idempotency_key` is empty a random one is set,
    /// and every retry reuses it, so the person never gets the message twice.
    pub async fn send(&self, params: &WhatsAppMessageSend) -> Result<WhatsAppMessage, Error> {
        let mut body = params.clone();
        if body.idempotency_key.as_deref().is_none_or(str::is_empty) {
            body.idempotency_key = Some(uuid::Uuid::new_v4().to_string());
        }
        self.client
            .request(Method::POST, "/whatsapp/messages", &[], Some(&body), true)
            .await
    }

    /// One page of messages sent with the API, newest first.
    pub async fn list(&self, params: &MessageListParams) -> Result<Page<WhatsAppMessage>, Error> {
        let mut q = Vec::new();
        if let Some(a) = &params.account_id {
            q.push(("accountId", a.clone()));
        }
        if let Some(s) = &params.status {
            q.push(("status", s.clone()));
        }
        q.extend(params.page.query());
        let raw: RawMessages = self
            .client
            .request(Method::GET, "/whatsapp/messages", &q, None, true)
            .await?;
        Ok(Page {
            items: raw.messages,
            total: raw.total,
            page: raw.page,
            limit: raw.limit,
            total_pages: raw.total_pages,
        })
    }

    /// Every matching message.
    pub fn list_all(
        &self,
        params: MessageListParams,
    ) -> impl Stream<Item = Result<WhatsAppMessage, Error>> + 'a {
        let this = *self;
        let start = params.page.page.unwrap_or(1);
        paginate(start, move |page| {
            let mut p = params.clone();
            p.page.page = Some(page);
            async move {
                let r = this.list(&p).await?;
                Ok((r.items, r.page, r.total_pages))
            }
        })
    }

    /// One message and its delivery status.
    pub async fn retrieve(&self, id: &str) -> Result<WhatsAppMessage, Error> {
        self.client
            .request(
                Method::GET,
                &format!("/whatsapp/messages/{}", seg(id)),
                &[],
                None,
                true,
            )
            .await
    }
}

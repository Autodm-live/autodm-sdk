//! The API client and its builder.

use std::future::Future;
use std::pin::Pin;
use std::sync::Arc;
use std::time::Duration;

use reqwest::Method;
use reqwest::header::{HeaderMap, HeaderName, HeaderValue};
use serde::Serialize;
use serde::de::DeserializeOwned;

use crate::error::{ApiError, Error, retry_after};
use crate::resources::{Automations, Templates, WhatsApp};
use crate::webhooks::Webhooks;

/// The production API.
pub const DEFAULT_BASE_URL: &str = "https://api.autodm.live/public/v1";
const MAX_RETRY_AFTER: Duration = Duration::from_secs(60);
const RETRYABLE: [u16; 6] = [408, 429, 500, 502, 503, 504];

type SleepFn = Arc<dyn Fn(Duration) -> Pin<Box<dyn Future<Output = ()> + Send>> + Send + Sync>;

pub(crate) struct Inner {
    api_key: String,
    base_url: String,
    timeout: Duration,
    max_retries: u32,
    headers: HeaderMap,
    http: reqwest::Client,
    sleep: SleepFn,
    pub(crate) webhook_secret: Option<String>,
}

/// Client for the AutoDM public API. Cheap to clone; clones share one connection pool.
///
/// ```no_run
/// # async fn run() -> Result<(), autodm_sdk::Error> {
/// let client = autodm_sdk::Client::new()?; // reads AUTODM_API_KEY
/// let page = client.automations().list(Default::default()).await?;
/// # Ok(()) }
/// ```
#[derive(Clone)]
pub struct Client {
    pub(crate) inner: Arc<Inner>,
}

impl std::fmt::Debug for Client {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("Client")
            .field("base_url", &self.inner.base_url)
            .finish_non_exhaustive()
    }
}

/// Builds a [`Client`].
#[derive(Default)]
pub struct ClientBuilder {
    api_key: Option<String>,
    base_url: Option<String>,
    timeout: Option<Duration>,
    max_retries: Option<u32>,
    headers: HeaderMap,
    http: Option<reqwest::Client>,
    sleep: Option<SleepFn>,
    webhook_secret: Option<String>,
}

fn env(name: &str) -> Option<String> {
    std::env::var(name)
        .ok()
        .map(|v| v.trim().to_owned())
        .filter(|v| !v.is_empty())
}

impl ClientBuilder {
    /// API key from Developer settings. Defaults to `AUTODM_API_KEY`.
    pub fn api_key(mut self, key: impl Into<String>) -> Self {
        self.api_key = Some(key.into());
        self
    }
    /// Defaults to `AUTODM_BASE_URL`, then [`DEFAULT_BASE_URL`].
    pub fn base_url(mut self, url: impl Into<String>) -> Self {
        self.base_url = Some(url.into());
        self
    }
    /// Timeout for each attempt. Default 60 seconds.
    pub fn timeout(mut self, timeout: Duration) -> Self {
        self.timeout = Some(timeout);
        self
    }
    /// Retries for connection errors, timeouts, 408, 429 and 5xx. Default 2.
    pub fn max_retries(mut self, retries: u32) -> Self {
        self.max_retries = Some(retries);
        self
    }
    /// A header sent with every request.
    pub fn header(mut self, name: HeaderName, value: HeaderValue) -> Self {
        self.headers.insert(name, value);
        self
    }
    /// Your own `reqwest::Client`, for proxies or custom TLS.
    pub fn http_client(mut self, client: reqwest::Client) -> Self {
        self.http = Some(client);
        self
    }
    /// The `whsec_` secret used by [`Client::webhooks`]. Defaults to `AUTODM_WEBHOOK_SECRET`.
    pub fn webhook_secret(mut self, secret: impl Into<String>) -> Self {
        self.webhook_secret = Some(secret.into());
        self
    }
    #[doc(hidden)]
    pub fn sleep_fn<F, Fut>(mut self, f: F) -> Self
    where
        F: Fn(Duration) -> Fut + Send + Sync + 'static,
        Fut: Future<Output = ()> + Send + 'static,
    {
        self.sleep = Some(Arc::new(move |d| Box::pin(f(d))));
        self
    }

    /// Builds the client. Fails when no API key is set.
    pub fn build(self) -> Result<Client, Error> {
        let api_key = self
            .api_key
            .or_else(|| env("AUTODM_API_KEY"))
            .ok_or_else(|| {
                Error::Config("missing API key: call api_key() or set AUTODM_API_KEY".to_owned())
            })?;
        let base_url = self
            .base_url
            .or_else(|| env("AUTODM_BASE_URL"))
            .unwrap_or_else(|| DEFAULT_BASE_URL.to_owned())
            .trim_end_matches('/')
            .to_owned();
        let http = match self.http {
            Some(http) => http,
            None => reqwest::Client::builder()
                .redirect(reqwest::redirect::Policy::none())
                .build()
                .map_err(Error::Connection)?,
        };
        Ok(Client {
            inner: Arc::new(Inner {
                api_key,
                base_url,
                timeout: self.timeout.unwrap_or(Duration::from_secs(60)),
                max_retries: self.max_retries.unwrap_or(2),
                headers: self.headers,
                http,
                sleep: self
                    .sleep
                    .unwrap_or_else(|| Arc::new(|d| Box::pin(tokio::time::sleep(d)))),
                webhook_secret: self.webhook_secret.or_else(|| env("AUTODM_WEBHOOK_SECRET")),
            }),
        })
    }
}

impl Client {
    /// A client configured from the environment (`AUTODM_API_KEY` ...).
    pub fn new() -> Result<Self, Error> {
        ClientBuilder::default().build()
    }

    /// A builder for a configured client.
    pub fn builder() -> ClientBuilder {
        ClientBuilder::default()
    }

    /// A copy of this client with a different timeout, for one call or a group of calls.
    pub fn with_timeout(&self, timeout: Duration) -> Self {
        self.with(|inner| inner.timeout = timeout)
    }

    /// A copy of this client with a different retry count.
    pub fn with_max_retries(&self, retries: u32) -> Self {
        self.with(|inner| inner.max_retries = retries)
    }

    fn with(&self, change: impl FnOnce(&mut Inner)) -> Self {
        let mut inner = Inner {
            api_key: self.inner.api_key.clone(),
            base_url: self.inner.base_url.clone(),
            timeout: self.inner.timeout,
            max_retries: self.inner.max_retries,
            headers: self.inner.headers.clone(),
            http: self.inner.http.clone(),
            sleep: self.inner.sleep.clone(),
            webhook_secret: self.inner.webhook_secret.clone(),
        };
        change(&mut inner);
        Self {
            inner: Arc::new(inner),
        }
    }

    /// `/automations`
    pub fn automations(&self) -> Automations<'_> {
        Automations { client: self }
    }

    /// `/templates`
    pub fn templates(&self) -> Templates<'_> {
        Templates { client: self }
    }

    /// `/whatsapp/*`. Needs a plan with WhatsApp.
    pub fn whatsapp(&self) -> WhatsApp<'_> {
        WhatsApp { client: self }
    }

    /// Webhook verification with this client's secret.
    pub fn webhooks(&self) -> Webhooks<'_> {
        Webhooks {
            secret: self.inner.webhook_secret.as_deref(),
        }
    }

    pub(crate) async fn request<T: DeserializeOwned>(
        &self,
        method: Method,
        path: &str,
        query: &[(&str, String)],
        body: Option<&(dyn ErasedSerialize + Sync)>,
        idempotent: bool,
    ) -> Result<T, Error> {
        let inner = &self.inner;
        let url = format!("{}{}", inner.base_url, path);
        let payload = match body {
            Some(b) => Some(b.to_json().map_err(|source| Error::Decode {
                body: String::new(),
                source,
            })?),
            None => None,
        };
        let mut attempt: u32 = 0;
        loop {
            let mut req = inner
                .http
                .request(method.clone(), &url)
                .query(query)
                .timeout(inner.timeout)
                .header("Accept", "application/json")
                .header("Authorization", format!("Bearer {}", inner.api_key))
                .header(
                    "User-Agent",
                    concat!("autodm-sdk-rust/", env!("CARGO_PKG_VERSION")),
                )
                .header("X-AutoDM-SDK", concat!("rust/", env!("CARGO_PKG_VERSION")))
                .header("X-AutoDM-Retry-Count", attempt.to_string())
                .headers(inner.headers.clone());
            if let Some(p) = &payload {
                req = req
                    .header("Content-Type", "application/json")
                    .body(p.clone());
            }

            let response = match req.send().await {
                Ok(r) => r,
                Err(e) => {
                    let err = if e.is_timeout() {
                        Error::Timeout(inner.timeout)
                    } else {
                        Error::Connection(e)
                    };
                    if idempotent && attempt < inner.max_retries {
                        (inner.sleep)(backoff(attempt)).await;
                        attempt += 1;
                        continue;
                    }
                    return Err(err);
                }
            };
            let status = response.status().as_u16();
            let headers = response.headers().clone();
            let text = match response.text().await {
                Ok(t) => t,
                Err(e) if e.is_timeout() => return Err(Error::Timeout(inner.timeout)),
                Err(e) => return Err(Error::Connection(e)),
            };
            if (200..300).contains(&status) {
                let text = if text.trim().is_empty() {
                    "null"
                } else {
                    text.as_str()
                };
                return serde_json::from_str(text).map_err(|source| Error::Decode {
                    body: text.to_owned(),
                    source,
                });
            }
            let retryable = RETRYABLE.contains(&status) && (idempotent || status == 429);
            if retryable && attempt < inner.max_retries {
                let wait = retry_after(&headers)
                    .filter(|d| *d <= MAX_RETRY_AFTER)
                    .unwrap_or_else(|| backoff(attempt));
                (inner.sleep)(wait).await;
                attempt += 1;
                continue;
            }
            return Err(Error::Api(Box::new(ApiError::new(status, &text, headers))));
        }
    }
}

fn backoff(attempt: u32) -> Duration {
    let base = (0.5 * 2f64.powi(attempt.min(10) as i32)).min(8.0);
    Duration::from_secs_f64(base * (0.75 + fastrand::f64() * 0.25))
}

/// Object-safe serialization, so request bodies can be any `Serialize`.
pub(crate) trait ErasedSerialize {
    fn to_json(&self) -> Result<Vec<u8>, serde_json::Error>;
}

impl<T: Serialize> ErasedSerialize for T {
    fn to_json(&self) -> Result<Vec<u8>, serde_json::Error> {
        serde_json::to_vec(self)
    }
}

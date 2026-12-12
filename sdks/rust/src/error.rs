//! Errors returned by the SDK.

use std::time::Duration;

use reqwest::header::HeaderMap;

/// Everything that can go wrong in a call.
#[derive(Debug, thiserror::Error)]
#[non_exhaustive]
pub enum Error {
    /// The API answered with a status outside 2xx.
    #[error("{0}")]
    Api(Box<ApiError>),
    /// The request never got a response.
    #[error("could not connect to the AutoDM API: {0}")]
    Connection(#[source] reqwest::Error),
    /// An attempt took longer than the timeout.
    #[error("the request timed out after {0:?}")]
    Timeout(Duration),
    /// A 2xx body is not what the models expect. `body` is the text as received.
    #[error("could not decode the response: {source}")]
    Decode {
        /// The response body.
        body: String,
        /// The serde error.
        #[source]
        source: serde_json::Error,
    },
    /// The client is missing its API key or another setting.
    #[error("{0}")]
    Config(String),
}

impl Error {
    /// The API error, when this is one.
    pub fn api(&self) -> Option<&ApiError> {
        match self {
            Error::Api(e) => Some(e),
            _ => None,
        }
    }
}

/// What kind of API error a status code means.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[non_exhaustive]
pub enum ApiErrorKind {
    /// 400
    BadRequest,
    /// 401
    Authentication,
    /// 403
    PermissionDenied,
    /// 404
    NotFound,
    /// 409
    Conflict,
    /// 422
    UnprocessableEntity,
    /// 429
    RateLimited,
    /// 5xx
    Server,
    /// Any other status
    Other,
}

/// Rate limit state from the `RateLimit-*` response headers.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct RateLimit {
    /// Requests allowed in the window.
    pub limit: Option<u64>,
    /// Requests left in the window.
    pub remaining: Option<u64>,
    /// Seconds until the window resets.
    pub reset_seconds: Option<u64>,
}

/// An error response from the API.
#[derive(Debug, Clone)]
pub struct ApiError {
    /// HTTP status code.
    pub status: u16,
    /// The body as JSON, or a JSON string holding the text when it was not JSON.
    pub body: serde_json::Value,
    /// Response headers.
    pub headers: HeaderMap,
    /// Rate limit headers.
    pub rate_limit: RateLimit,
    message: String,
}

impl std::fmt::Display for ApiError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.message)
    }
}

impl ApiError {
    pub(crate) fn new(status: u16, text: &str, headers: HeaderMap) -> Self {
        let body = serde_json::from_str(text)
            .unwrap_or_else(|_| serde_json::Value::String(text.to_owned()));
        let message = message_from(status, &body);
        let rate_limit = RateLimit {
            limit: header_u64(&headers, "ratelimit-limit"),
            remaining: header_u64(&headers, "ratelimit-remaining"),
            reset_seconds: header_u64(&headers, "ratelimit-reset"),
        };
        Self {
            status,
            body,
            headers,
            rate_limit,
            message,
        }
    }

    /// The kind of error for this status.
    pub fn kind(&self) -> ApiErrorKind {
        match self.status {
            400 => ApiErrorKind::BadRequest,
            401 => ApiErrorKind::Authentication,
            403 => ApiErrorKind::PermissionDenied,
            404 => ApiErrorKind::NotFound,
            409 => ApiErrorKind::Conflict,
            422 => ApiErrorKind::UnprocessableEntity,
            429 => ApiErrorKind::RateLimited,
            500..=599 => ApiErrorKind::Server,
            _ => ApiErrorKind::Other,
        }
    }

    /// How long the API asked you to wait, from `Retry-After`.
    pub fn retry_after(&self) -> Option<Duration> {
        retry_after(&self.headers)
    }
}

fn message_from(status: u16, body: &serde_json::Value) -> String {
    match body.get("message") {
        Some(serde_json::Value::Array(list)) => {
            let parts: Vec<String> = list
                .iter()
                .map(|v| {
                    v.as_str()
                        .map(str::to_owned)
                        .unwrap_or_else(|| v.to_string())
                })
                .collect();
            format!("{status}: {}", parts.join("; "))
        }
        Some(serde_json::Value::String(text)) => format!("{status}: {text}"),
        _ => match body {
            serde_json::Value::String(text) if !text.is_empty() => {
                format!("{status}: {}", text.chars().take(500).collect::<String>())
            }
            _ => format!("{status}: request failed"),
        },
    }
}

fn header_u64(headers: &HeaderMap, name: &str) -> Option<u64> {
    headers
        .get(name)?
        .to_str()
        .ok()?
        .trim()
        .parse::<f64>()
        .ok()
        .map(|v| v.max(0.0) as u64)
}

pub(crate) fn retry_after(headers: &HeaderMap) -> Option<Duration> {
    let raw = headers.get("retry-after")?.to_str().ok()?.trim();
    if let Ok(seconds) = raw.parse::<f64>() {
        return Some(Duration::from_secs_f64(seconds.max(0.0)));
    }
    let when = httpdate::parse_http_date(raw).ok()?;
    Some(
        when.duration_since(std::time::SystemTime::now())
            .unwrap_or_default(),
    )
}

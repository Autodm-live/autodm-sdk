//! Verifying webhook deliveries and turning them into typed events.

use std::time::{Duration, SystemTime, UNIX_EPOCH};

use hmac::{Hmac, Mac};
use serde::Deserialize;
use sha2::Sha256;

use crate::models;

/// Header names.
pub const SIGNATURE_HEADER: &str = "AutoDM-Signature";
/// The event type header.
pub const EVENT_HEADER: &str = "AutoDM-Event";
/// The delivery (event id) header.
pub const DELIVERY_HEADER: &str = "AutoDM-Delivery";
/// How far the signed timestamp may be from now.
pub const DEFAULT_TOLERANCE: Duration = Duration::from_secs(300);

/// Why a delivery failed verification. The codes are the same in every AutoDM SDK.
#[derive(Debug, Clone, Copy, PartialEq, Eq, thiserror::Error)]
#[non_exhaustive]
pub enum WebhookError {
    /// The `AutoDM-Signature` header is missing or malformed.
    #[error("the AutoDM-Signature header is missing or malformed")]
    MalformedHeader,
    /// No `v1` signature matches the payload and secret.
    #[error("no signature matches the payload and secret")]
    NoMatchingSignature,
    /// The signed timestamp is too far from now.
    #[error("the signature timestamp is outside the tolerance")]
    TimestampOutsideTolerance,
    /// The signed body is not a JSON object.
    #[error("the signed payload is not a JSON object")]
    InvalidPayload,
    /// No secret was given.
    #[error("no webhook secret: pass one, or set AUTODM_WEBHOOK_SECRET")]
    MissingSecret,
}

impl WebhookError {
    /// The shared code, such as `no_matching_signature`.
    pub fn code(&self) -> &'static str {
        match self {
            WebhookError::MalformedHeader => "malformed_header",
            WebhookError::NoMatchingSignature => "no_matching_signature",
            WebhookError::TimestampOutsideTolerance => "timestamp_outside_tolerance",
            WebhookError::InvalidPayload => "invalid_payload",
            WebhookError::MissingSecret => "missing_secret",
        }
    }
}

/// An event this SDK version has no struct for yet. Upgrading the SDK gives you the typed variant.
#[derive(Debug, Clone, PartialEq, Deserialize)]
pub struct GenericWebhookEvent {
    /// Same on every retry.
    pub id: String,
    /// The event type.
    #[serde(rename = "type")]
    pub event_type: String,
    /// When it happened.
    #[serde(rename = "createdAt")]
    pub created_at: String,
    /// True for "Send test".
    #[serde(default)]
    pub test: bool,
    /// The payload as sent.
    #[serde(default)]
    pub data: serde_json::Value,
}

macro_rules! events {
    ($($type:literal => $variant:ident($model:ident),)*) => {
        /// A verified event. Match on it; `Unknown` covers types newer than this SDK.
        #[derive(Debug, Clone, PartialEq)]
        #[non_exhaustive]
        #[allow(clippy::large_enum_variant)]
        pub enum WebhookEvent {
            $(
                #[doc = concat!("`", $type, "`")]
                $variant(models::$model),
            )*
            /// A type this SDK version does not know, or whose payload no longer matches its struct.
            Unknown(GenericWebhookEvent),
        }

        /// Every event type this SDK version has a variant for.
        pub const EVENT_TYPES: &[&str] = &[$($type),*];

        impl WebhookEvent {
            fn from_value(value: serde_json::Value) -> Result<Self, WebhookError> {
                let event_type = value.get("type").and_then(|t| t.as_str()).unwrap_or_default().to_owned();
                let typed = match event_type.as_str() {
                    $($type => serde_json::from_value(value.clone()).map(WebhookEvent::$variant).ok(),)*
                    _ => None,
                };
                match typed {
                    Some(event) => Ok(event),
                    None => serde_json::from_value(value).map(WebhookEvent::Unknown).map_err(|_| WebhookError::InvalidPayload),
                }
            }

            /// The event id. The same on every retry, so you can skip repeats.
            pub fn id(&self) -> &str {
                match self {
                    $(WebhookEvent::$variant(e) => &e.id,)*
                    WebhookEvent::Unknown(e) => &e.id,
                }
            }

            /// The event type, such as `lead.captured`.
            pub fn event_type(&self) -> &str {
                match self {
                    $(WebhookEvent::$variant(_) => $type,)*
                    WebhookEvent::Unknown(e) => &e.event_type,
                }
            }
        }
    };
}

events! {
    "automation.sent" => AutomationSent(AutomationSentEvent),
    "comment.received" => CommentReceived(CommentReceivedEvent),
    "contact.created" => ContactCreated(ContactCreatedEvent),
    "contact.updated" => ContactUpdated(ContactUpdatedEvent),
    "lead.captured" => LeadCaptured(LeadCapturedEvent),
    "link.clicked" => LinkClicked(LinkClickedEvent),
    "message.received" => MessageReceived(MessageReceivedEvent),
    "shop.membership.ended" => ShopMembershipEnded(ShopMembershipEndedEvent),
    "shop.membership.started" => ShopMembershipStarted(ShopMembershipStartedEvent),
    "shop.order.paid" => ShopOrderPaid(ShopOrderPaidEvent),
    "shop.order.refunded" => ShopOrderRefunded(ShopOrderRefundedEvent),
    "shop.order.shipped" => ShopOrderShipped(ShopOrderShippedEvent),
    "tag.added" => TagAdded(TagAddedEvent),
    "whatsapp.consent.changed" => WhatsAppConsentChanged(WhatsAppConsentChangedEvent),
    "whatsapp.message.status" => WhatsAppMessageStatus(WhatsAppMessageStatusEvent),
    "whatsapp.order.received" => WhatsAppOrderReceived(WhatsAppOrderReceivedEvent),
}

/// Options for [`verify`].
#[derive(Debug, Clone, Copy, Default)]
pub struct VerifyOptions {
    /// Defaults to [`DEFAULT_TOLERANCE`].
    pub tolerance: Option<Duration>,
    /// Unix seconds to treat as now, for tests.
    pub now: Option<u64>,
}

/// Checks `AutoDM-Signature` against the raw request body and returns the event.
/// Pass the body exactly as received; re-encoding the JSON changes the bytes and fails the check.
pub fn verify(
    payload: &[u8],
    signature: Option<&str>,
    secret: &str,
    options: VerifyOptions,
) -> Result<WebhookEvent, WebhookError> {
    if secret.is_empty() {
        return Err(WebhookError::MissingSecret);
    }
    let (timestamp, candidates) = parse_header(signature.unwrap_or_default())?;

    let mut matched = false;
    for candidate in candidates {
        let valid_hex = candidate.len() == 64
            && candidate
                .bytes()
                .all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b));
        let Some(bytes) = valid_hex.then(|| hex::decode(candidate).ok()).flatten() else {
            continue;
        };
        let mut mac =
            Hmac::<Sha256>::new_from_slice(secret.as_bytes()).expect("HMAC accepts any key length");
        mac.update(format!("{timestamp}.").as_bytes());
        mac.update(payload);
        if mac.verify_slice(&bytes).is_ok() {
            matched = true;
        }
    }
    if !matched {
        return Err(WebhookError::NoMatchingSignature);
    }

    let tolerance = options.tolerance.unwrap_or(DEFAULT_TOLERANCE).as_secs();
    let now = options.now.unwrap_or_else(|| {
        SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .map(|d| d.as_secs())
            .unwrap_or_default()
    });
    if now.abs_diff(timestamp) > tolerance {
        return Err(WebhookError::TimestampOutsideTolerance);
    }

    let value: serde_json::Value =
        serde_json::from_slice(payload).map_err(|_| WebhookError::InvalidPayload)?;
    if !value.is_object() {
        return Err(WebhookError::InvalidPayload);
    }
    WebhookEvent::from_value(value)
}

fn parse_header(header: &str) -> Result<(u64, Vec<&str>), WebhookError> {
    let mut timestamp = None;
    let mut signatures = Vec::new();
    for part in header.split(',') {
        let Some((key, value)) = part.split_once('=') else {
            continue;
        };
        let (key, value) = (key.trim(), value.trim());
        match key {
            "t" => {
                timestamp = (!value.is_empty() && value.bytes().all(|b| b.is_ascii_digit()))
                    .then(|| value.parse().ok())
                    .flatten()
            }
            "v1" => signatures.push(value),
            _ => {}
        }
    }
    match timestamp {
        Some(t) if !signatures.is_empty() => Ok((t, signatures)),
        _ => Err(WebhookError::MalformedHeader),
    }
}

/// Webhook verification with the client's secret. Get it from [`crate::Client::webhooks`].
#[derive(Debug, Clone, Copy)]
pub struct Webhooks<'a> {
    pub(crate) secret: Option<&'a str>,
}

impl Webhooks<'_> {
    /// Verifies a delivery using the `AutoDM-Signature` header from `headers`.
    pub fn verify(
        &self,
        payload: &[u8],
        headers: &reqwest::header::HeaderMap,
    ) -> Result<WebhookEvent, WebhookError> {
        self.verify_with(payload, headers, VerifyOptions::default())
    }

    /// Like [`Webhooks::verify`], with options.
    pub fn verify_with(
        &self,
        payload: &[u8],
        headers: &reqwest::header::HeaderMap,
        options: VerifyOptions,
    ) -> Result<WebhookEvent, WebhookError> {
        let secret = self.secret.ok_or(WebhookError::MissingSecret)?;
        let signature = headers.get(SIGNATURE_HEADER).and_then(|v| v.to_str().ok());
        verify(payload, signature, secret, options)
    }
}

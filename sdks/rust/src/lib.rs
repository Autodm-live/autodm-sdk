//! Official Rust SDK for the [AutoDM](https://autodm.live) public API and webhooks.
//!
//! ```no_run
//! use autodm_sdk::{Client, ListParams};
//! use futures_util::StreamExt;
//!
//! # async fn run() -> Result<(), autodm_sdk::Error> {
//! let client = Client::new()?; // reads AUTODM_API_KEY
//! let mut automations = std::pin::pin!(client.automations().list_all(ListParams::default()));
//! while let Some(automation) = automations.next().await {
//!     println!("{}", automation?.name);
//! }
//! # Ok(()) }
//! ```

mod client;
pub mod error;
#[allow(missing_docs, unused_imports, clippy::all)]
pub mod models;
mod resources;
pub mod webhooks;

pub use client::{Client, ClientBuilder, DEFAULT_BASE_URL};
/// Re-exported so you can build request ids without adding the crate yourself.
pub use uuid;

#[doc = include_str!("../README.md")]
#[cfg(doctest)]
pub struct ReadmeDoctests;
pub use error::{ApiError, ApiErrorKind, Error, RateLimit};
pub use resources::{
    Automations, ContactListParams, ListParams, MessageListParams, Page, Templates, WhatsApp,
    WhatsAppContacts, WhatsAppMessages,
};
pub use webhooks::{
    GenericWebhookEvent, VerifyOptions, WebhookError, WebhookEvent, verify as verify_webhook,
};

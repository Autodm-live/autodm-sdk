// Generated from spec/openapi.json by scripts/generate.mjs. Do not edit by hand.

export type paths = {
    "/automations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List automations
         * @description Newest automations first. Auto-DM records are not included.
         */
        get: operations["listAutomations"];
        put?: never;
        /**
         * Create an automation
         * @description Requires a write key. replyWith set to AI, and aiAnswersRest, are rejected.
         */
        post: operations["createAutomation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/automations/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get an automation */
        get: operations["getAutomation"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/automations/{id}/pause": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Pause an automation
         * @description Requires a write key. Sets the automation to DISABLED.
         */
        post: operations["pauseAutomation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/automations/{id}/resume": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Resume an automation
         * @description Requires a write key. Sets the automation to ACTIVE.
         */
        post: operations["resumeAutomation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/automations/{id}/stats": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Automation counts */
        get: operations["getAutomationStats"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/openapi.json": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * OpenAPI document
         * @description This document. No API key is required.
         */
        get: operations["getOpenApi"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/templates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List templates
         * @description Newest templates first. Discord-only templates are not included. The first read can create starter templates.
         */
        get: operations["listTemplates"];
        put?: never;
        /**
         * Create a template
         * @description Requires a write key. An account can have up to 200 templates.
         */
        post: operations["createTemplate"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/templates/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Get a template */
        get: operations["getTemplate"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/whatsapp/accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List WhatsApp numbers
         * @description The WhatsApp Business numbers connected to this account.
         */
        get: operations["listWhatsAppAccounts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/whatsapp/contacts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List WhatsApp contacts
         * @description Contacts of one number, most recently updated first.
         */
        get: operations["listWhatsAppContacts"];
        put?: never;
        /**
         * Create a WhatsApp contact
         * @description Adds a person to a number. Set marketingConsent only when the person agreed to receive marketing messages from you; it is recorded in their consent history with its source.
         */
        post: operations["createWhatsAppContact"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/whatsapp/contacts/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get a WhatsApp contact
         * @description One contact.
         */
        get: operations["getWhatsAppContact"];
        put?: never;
        post?: never;
        /**
         * Delete a WhatsApp contact
         * @description Removes the contact and its consent history.
         */
        delete: operations["deleteWhatsAppContact"];
        options?: never;
        head?: never;
        /**
         * Update a WhatsApp contact
         * @description Changes the name, tags (the whole list), custom fields (the whole object) or consent. marketingConsent false removes recorded consent. marketingOptedOut false puts a person who sent STOP back on the marketing list: only do this when they asked for it.
         */
        patch: operations["updateWhatsAppContact"];
        trace?: never;
    };
    "/whatsapp/flows": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List published WhatsApp Flows
         * @description Lists the published native Flows for a connected number. Use the returned string id as flow.flowId when sending. Manage drafts and previews in the dashboard.
         */
        get: operations["listWhatsAppFlows"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/whatsapp/messages": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List messages sent with the API
         * @description Messages sent through this API, newest first. They are kept for 90 days.
         */
        get: operations["listWhatsAppMessages"];
        put?: never;
        /**
         * Send a WhatsApp message
         * @description Sends one message and returns it with status ACCEPTED (WhatsApp took it). Status updates arrive with GET /whatsapp/messages/{id} and the whatsapp.message.status webhook. A template can be sent at any time. A marketing template needs the contact's recorded marketing consent, and is refused for people who opted out. A new phone number gets a contact. Text, products and published Flows can only be sent within 24 hours of the person's last message. For a Flow, send flow.flowId from GET /whatsapp/flows, flow.body and flow.cta. AutoDM supplies the Flow token and launch data. Send idempotencyKey (up to 200 characters) to retry safely: the same key returns the first result and never sends twice. The same key with a different body is refused. Error codes in "error": WHATSAPP_NOT_CONNECTED, CONTACT_NOT_FOUND, NO_MARKETING_CONSENT, MARKETING_OPTED_OUT, REPLY_WINDOW_CLOSED, TEMPLATE_NOT_SENDABLE, INVALID_MESSAGE, IDEMPOTENCY_KEY_REUSED, SEND_IN_PROGRESS, REJECTED_BY_WHATSAPP, TRIAL_LIMIT.
         */
        post: operations["sendWhatsAppMessage"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/whatsapp/messages/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get a message
         * @description One message sent with the API, with its delivery status.
         */
        get: operations["getWhatsAppMessage"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/whatsapp/templates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List WhatsApp templates
         * @description Templates of one number with their variables in order. Only templates with sendable true can be sent. Variables whose fillsFrom is first_name, full_name or phone are filled from the contact when you leave their value empty.
         */
        get: operations["listWhatsAppTemplates"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
};
export type webhooks = {
    "automation.sent": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** An automation sent its message. */
        post: operations["onAutomationSent"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "comment.received": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Someone commented on a connected post. */
        post: operations["onCommentReceived"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "contact.created": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A new contact was saved. */
        post: operations["onContactCreated"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "contact.updated": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A contact's tags or saved fields changed. */
        post: operations["onContactUpdated"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "lead.captured": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A contact shared an email address or phone number. */
        post: operations["onLeadCaptured"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "link.clicked": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A tracked link was clicked. */
        post: operations["onLinkClicked"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "message.received": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Someone sent a direct message. */
        post: operations["onMessageReceived"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "shop.membership.ended": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A membership ended. */
        post: operations["onShopMembershipEnded"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "shop.membership.started": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A membership started. order is its first purchase. */
        post: operations["onShopMembershipStarted"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "shop.order.paid": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A Shop order was paid. */
        post: operations["onShopOrderPaid"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "shop.order.refunded": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A Shop order was refunded in full or in part. */
        post: operations["onShopOrderRefunded"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "shop.order.shipped": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A Shop order was marked shipped. */
        post: operations["onShopOrderShipped"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "tag.added": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A tag was added to a contact. */
        post: operations["onTagAdded"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "whatsapp.consent.changed": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A contact's WhatsApp marketing consent changed. */
        post: operations["onWhatsAppConsentChanged"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "whatsapp.message.status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A WhatsApp message was sent, delivered, read, or failed. */
        post: operations["onWhatsAppMessageStatus"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "whatsapp.order.received": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** A customer sent an order from the WhatsApp catalog. */
        post: operations["onWhatsAppOrderReceived"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
};
export type components = {
    schemas: {
        Automation: {
            action: components["schemas"]["AutomationAction"] | null;
            failCount: number;
            /** Format: uuid */
            id: string;
            name: string;
            /** @enum {string} */
            platform: "INSTAGRAM" | "FACEBOOK" | "TELEGRAM" | "THREADS" | "X" | "TIKTOK" | "DISCORD" | "WHATSAPP";
            sentCount: number;
            /** @enum {string} */
            status: "ACTIVE" | "DISABLED";
            trigger: components["schemas"]["AutomationTrigger"] | null;
            triggerCount: number;
        };
        AutomationAction: {
            /** Format: uuid */
            commentReplyTemplateId?: string | null;
            commentReplyText?: string | null;
            /** Format: uuid */
            dmTemplateId?: string | null;
            message?: string | null;
            /** @enum {string|null} */
            responseType?: "DM_ONLY" | "COMMENT_ONLY" | "BOTH" | null;
        };
        AutomationCreate: {
            /** Format: uuid */
            channelId?: string;
            /** Format: uuid */
            commentReplyTemplateId?: string;
            commentReplyText?: string;
            /** Format: uuid */
            discordBotId?: string;
            /** Format: uuid */
            dmTemplateId?: string;
            /** Format: uuid */
            facebookPageId?: string;
            /** Format: uuid */
            instagramAccountId?: string;
            keyword?: string;
            /** @enum {string} */
            matchType?: "CONTAINS" | "EXACT";
            /**
             * @description NEXT_POST (Instagram, Facebook and TikTok comment automations) waits for the first post published after the automation is switched on, then turns into SPECIFIC_POST for that post. One automation per account can wait at a time; a second one is refused with 409.
             * @enum {string}
             */
            mediaTargetType?: "ALL_POSTS" | "SPECIFIC_POST" | "NEXT_POST";
            message?: string;
            name: string;
            /** @enum {string} */
            platform?: "INSTAGRAM" | "FACEBOOK" | "TELEGRAM" | "THREADS" | "X" | "TIKTOK" | "DISCORD";
            /** @enum {string} */
            responseType?: "DM_ONLY" | "COMMENT_ONLY" | "BOTH";
            specificMediaId?: string;
            /**
             * @description Use DISABLED to create a paused automation.
             * @enum {string}
             */
            status?: "ACTIVE" | "DISABLED";
            /** Format: uuid */
            telegramBotId?: string;
            /** Format: uuid */
            threadsAccountId?: string;
            /** Format: uuid */
            tiktokAccountId?: string;
            /** @enum {string} */
            triggerType?: "COMMENT" | "DIRECT_MESSAGE" | "STORY_REPLY" | "STORY_MENTION" | "START_LINK" | "MENTION" | "REACTION" | "NEW_MEMBER" | "SLASH_COMMAND" | "SERVER_BOOST" | "MEMBER_LEAVE";
            /** Format: uuid */
            xAccountId?: string;
        };
        AutomationPage: {
            automations: components["schemas"]["Automation"][];
            limit: number;
            page: number;
            total: number;
            totalPages: number;
        };
        AutomationSentData: {
            /** Format: uuid */
            accountId: string;
            automation: components["schemas"]["WebhookAutomationRef"];
            platform: string;
            recipient: components["schemas"]["WebhookPerson"];
        };
        /** @description An automation sent its message. */
        AutomationSentEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["AutomationSentData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "automation.sent";
        };
        AutomationStats: {
            failCount: number;
            /** Format: uuid */
            id: string;
            sentCount: number;
            /** @enum {string} */
            status: "ACTIVE" | "DISABLED";
            triggerCount: number;
        };
        AutomationTrigger: {
            keyword?: string | null;
            /** @enum {string|null} */
            matchType?: "CONTAINS" | "EXACT" | null;
            /**
             * @description NEXT_POST (Instagram, Facebook and TikTok comment automations) waits for the first post published after the automation is switched on, then turns into SPECIFIC_POST for that post. One automation per account can wait at a time; a second one is refused with 409.
             * @enum {string|null}
             */
            mediaTargetType?: "ALL_POSTS" | "SPECIFIC_POST" | "NEXT_POST" | null;
            /** @description The post the automation is limited to. Null for all posts, and while a NEXT_POST automation is waiting. */
            specificMediaId?: string | null;
            /** @enum {string} */
            type?: "COMMENT" | "DIRECT_MESSAGE" | "STORY_REPLY" | "STORY_MENTION" | "START_LINK" | "MENTION" | "REACTION" | "NEW_MEMBER" | "SLASH_COMMAND" | "SERVER_BOOST" | "MEMBER_LEAVE";
        };
        CarouselCard: {
            buttonTitle: string;
            buttonUrl: string;
            imageUrl: string;
            subtitle?: string;
            title: string;
        };
        CommentReceivedData: {
            /** Format: uuid */
            accountId: string;
            commentId: string | null;
            platform: string;
            postId: string | null;
            sender: components["schemas"]["WebhookPerson"];
            text: string;
        };
        /** @description Someone commented on a connected post. */
        CommentReceivedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["CommentReceivedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "comment.received";
        };
        ContactCreatedData: {
            contact: components["schemas"]["WebhookContact"];
        };
        /** @description A new contact was saved. */
        ContactCreatedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["ContactCreatedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "contact.created";
        };
        ContactUpdatedData: {
            contact: components["schemas"]["WebhookContact"];
        };
        /** @description A contact's tags or saved fields changed. */
        ContactUpdatedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["ContactUpdatedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "contact.updated";
        };
        Error: {
            error: string;
            /** @description What went wrong. A list when several fields are invalid. */
            message: string | string[];
            path: string;
            statusCode: number;
            /** Format: date-time */
            timestamp: string;
        };
        LeadCapturedData: {
            contact: components["schemas"]["WebhookContact"];
            email: string | null;
            phone: string | null;
        };
        /** @description A contact shared an email address or phone number. */
        LeadCapturedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["LeadCapturedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "lead.captured";
        };
        LinkClickedData: {
            automation: components["schemas"]["WebhookAutomationRef"] | null;
            clicks: number;
            platform: string | null;
            /** @description The person who got the DM; null for short links, where visitors are anonymous */
            recipientId: string | null;
            shortLink: {
                id: string;
                slug: string;
                title: string | null;
            } | null;
            /** @description Where the link goes */
            url: string;
        };
        /** @description A tracked link was clicked. */
        LinkClickedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["LinkClickedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "link.clicked";
        };
        MessageReceivedData: {
            /** Format: uuid */
            accountId: string;
            messageId: string | null;
            platform: string;
            sender: components["schemas"]["WebhookPerson"];
            text: string;
        };
        /** @description Someone sent a direct message. */
        MessageReceivedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["MessageReceivedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "message.received";
        };
        ShopMembershipEndedData: {
            membership: components["schemas"]["WebhookShopMembership"];
            order: components["schemas"]["WebhookShopOrder"];
            store: components["schemas"]["WebhookShopStore"];
        };
        /** @description A membership ended. */
        ShopMembershipEndedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["ShopMembershipEndedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "shop.membership.ended";
        };
        ShopMembershipStartedData: {
            membership: components["schemas"]["WebhookShopMembership"];
            order: components["schemas"]["WebhookShopOrder"];
            store: components["schemas"]["WebhookShopStore"];
        };
        /** @description A membership started. order is its first purchase. */
        ShopMembershipStartedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["ShopMembershipStartedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "shop.membership.started";
        };
        ShopOrderPaidData: {
            order: components["schemas"]["WebhookShopOrder"];
            store: components["schemas"]["WebhookShopStore"];
        };
        /** @description A Shop order was paid. */
        ShopOrderPaidEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["ShopOrderPaidData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "shop.order.paid";
        };
        ShopOrderRefundedData: {
            /** @description This refund. order.refundedMinor is the running total. */
            amountMinor: number;
            order: components["schemas"]["WebhookShopOrder"];
            store: components["schemas"]["WebhookShopStore"];
        };
        /** @description A Shop order was refunded in full or in part. */
        ShopOrderRefundedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["ShopOrderRefundedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "shop.order.refunded";
        };
        ShopOrderShippedData: {
            order: components["schemas"]["WebhookShopOrder"];
            store: components["schemas"]["WebhookShopStore"];
        };
        /** @description A Shop order was marked shipped. */
        ShopOrderShippedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["ShopOrderShippedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "shop.order.shipped";
        };
        TagAddedData: {
            contact: components["schemas"]["WebhookContact"];
            tag: string;
        };
        /** @description A tag was added to a contact. */
        TagAddedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["TagAddedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "tag.added";
        };
        Template: {
            buttons?: components["schemas"]["TemplateButton"][] | null;
            carouselCards?: components["schemas"]["CarouselCard"][] | null;
            description?: string | null;
            /** @enum {string} */
            format: "TEXT" | "CAROUSEL" | "MEDIA";
            /** Format: uuid */
            id: string;
            /** @description Stored media file: url, type (image, video, audio, or file), fileName, fileSize, mimeType. */
            mediaAttachment?: Record<string, never> | null;
            messages: components["schemas"]["TemplateMessage"][];
            name: string;
            /** @enum {string} */
            platformRestriction?: "ALL" | "INSTAGRAM_ONLY" | "FACEBOOK_ONLY" | "DISCORD_ONLY" | "NOT_DISCORD";
            /** @description Platform-specific look. Discord uses a discord embed object. */
            platformStyles?: Record<string, never> | null;
            /** @description Optional time windows for which message variation to send. */
            timeRouting?: Record<string, never> | null;
        };
        TemplateButton: {
            payload?: string;
            title: string;
            /** @enum {string} */
            type: "web_url" | "postback" | "quick_reply";
            url?: string;
        };
        TemplateCreate: {
            buttons?: components["schemas"]["TemplateButton"][];
            carouselCards?: components["schemas"]["CarouselCard"][];
            description?: string;
            /** @enum {string} */
            format?: "TEXT" | "CAROUSEL" | "MEDIA";
            mediaAttachment?: Record<string, never> | null;
            messages?: components["schemas"]["TemplateMessage"][];
            name: string;
            platformStyles?: Record<string, never> | null;
            timeRouting?: Record<string, never> | null;
        };
        TemplateMessage: {
            content: string;
            /** @enum {string} */
            type?: "DM" | "COMMENT_REPLY";
        };
        TemplatePage: {
            limit: number;
            page: number;
            templates: components["schemas"]["Template"][];
            total: number;
            totalPages: number;
        };
        WebhookAutomationRef: {
            id: string;
            name: string;
        };
        WebhookContact: {
            /** Format: uuid */
            accountId: string;
            /** Format: date-time */
            createdAt: string;
            /** @description Answers saved by flows, by field name (email, phone, name ...) */
            fields: {
                [key: string]: string;
            };
            /** Format: uuid */
            id: string;
            lastAutomationId: string | null;
            marketingConsent?: boolean;
            marketingOptedOut?: boolean;
            name?: string | null;
            phone?: string | null;
            platform: string;
            recipientId: string;
            tags: string[];
            /** Format: date-time */
            updatedAt: string;
            username: string | null;
        };
        WebhookEvent: components["schemas"]["ContactCreatedEvent"] | components["schemas"]["ContactUpdatedEvent"] | components["schemas"]["LeadCapturedEvent"] | components["schemas"]["TagAddedEvent"] | components["schemas"]["CommentReceivedEvent"] | components["schemas"]["MessageReceivedEvent"] | components["schemas"]["AutomationSentEvent"] | components["schemas"]["LinkClickedEvent"] | components["schemas"]["ShopOrderPaidEvent"] | components["schemas"]["ShopOrderShippedEvent"] | components["schemas"]["ShopOrderRefundedEvent"] | components["schemas"]["ShopMembershipStartedEvent"] | components["schemas"]["ShopMembershipEndedEvent"] | components["schemas"]["WhatsAppMessageStatusEvent"] | components["schemas"]["WhatsAppOrderReceivedEvent"] | components["schemas"]["WhatsAppConsentChangedEvent"];
        WebhookPerson: {
            /** @description The person's id on the platform */
            id: string;
            username: string | null;
        };
        WebhookShopMembership: {
            amountMinor: number;
            currency: string;
            /** Format: date-time */
            currentPeriodEnd: string | null;
            /** @description cancelled, unpaid, refunded or completed; null while active */
            endedReason: string | null;
            /** Format: uuid */
            id: string;
            /** @description MONTH or YEAR */
            interval: string;
            listingId: string;
            status: string;
            title: string;
        };
        /** @description A Shop order. Amounts are in the store currency's minor units (paise, cents). */
        WebhookShopOrder: {
            buyer: {
                email: string;
                name: string;
                phone: string | null;
            };
            couponCode: string | null;
            courierName: string | null;
            /** Format: date-time */
            createdAt: string;
            currency: string;
            discountMinor: number;
            /** Format: uuid */
            id: string;
            items: components["schemas"]["WebhookShopOrderItem"][];
            number: number;
            /** @description The buyer's order page (without its access token) */
            orderUrl: string | null;
            paidMinor: number;
            paymentMethod: string;
            paymentStatus: string;
            refundedMinor: number;
            shippingAddress: {
                [key: string]: string;
            } | null;
            shippingMinor: number;
            status: string;
            subtotalMinor: number;
            totalMinor: number;
            trackingUrl: string | null;
        };
        WebhookShopOrderItem: {
            lineTotalMinor: number;
            listingId: string | null;
            quantity: number;
            title: string;
            type: string;
            variant: string | null;
        };
        WebhookShopStore: {
            /** Format: uuid */
            id: string;
            name: string;
            slug: string;
        };
        WebhookWhatsAppOrder: {
            catalogId: string | null;
            /** Format: date-time */
            createdAt: string;
            currency: string | null;
            /** Format: uuid */
            id: string;
            items: components["schemas"]["WebhookWhatsAppOrderItem"][];
            note: string | null;
            status: string;
            total: number | null;
        };
        WebhookWhatsAppOrderItem: {
            currency: string | null;
            itemPrice: number | null;
            name: string | null;
            quantity: number;
            retailerId: string;
        };
        WhatsAppAccount: {
            catalogId?: string | null;
            /** Format: uuid */
            id?: string;
            messagingLimit?: number | null;
            name?: string | null;
            phoneNumber?: string;
            qualityRating?: string | null;
            status?: string;
        };
        WhatsAppConsentChangedData: {
            /** Format: uuid */
            accountId: string;
            /** @enum {string} */
            action: "GRANTED" | "DECLINED" | "REVOKED" | "RESTORED" | "REMOVED";
            /** Format: date-time */
            at: string;
            contact: components["schemas"]["WebhookContact"] | null;
            marketingConsent: boolean;
            source: string | null;
        };
        /** @description A contact's WhatsApp marketing consent changed. */
        WhatsAppConsentChangedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["WhatsAppConsentChangedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "whatsapp.consent.changed";
        };
        WhatsAppContact: {
            bsuid?: string | null;
            /** Format: date-time */
            createdAt?: string;
            customFields?: {
                [key: string]: string;
            };
            /** Format: uuid */
            id?: string;
            /** Format: date-time */
            lastCampaignAt?: string | null;
            /** Format: date-time */
            lastInboundAt?: string | null;
            /** Format: date-time */
            marketingConsentAt?: string | null;
            marketingConsentSource?: string | null;
            marketingOptedOut?: boolean;
            name?: string | null;
            /** Format: date-time */
            optInAskedAt?: string | null;
            /** Format: date-time */
            optInDeclinedAt?: string | null;
            phone?: string | null;
            source?: string;
            tags?: string[];
            username?: string | null;
            /** Format: uuid */
            whatsappAccountId?: string;
            /** @description True while text and products can be sent (24 hours after their last message). */
            windowOpen?: boolean;
        };
        WhatsAppContactCreate: {
            /**
             * @description Where the person agreed. Defaults to API.
             * @enum {string}
             */
            consentSource?: "CSV_IMPORT" | "MANUAL" | "WEBSITE_FORM" | "CHAT_BUTTON" | "CHAT_OPT_IN" | "IN_STORE" | "CHECKOUT" | "EXISTING_CUSTOMER" | "OTHER" | "API";
            customFields?: {
                [key: string]: string;
            };
            marketingConsent?: boolean;
            name?: string;
            /** @description With the country code, for example +91 98765 43210. */
            phone: string;
            tags?: string[];
            /** Format: uuid */
            whatsappAccountId: string;
        };
        WhatsAppContactUpdate: {
            /**
             * @description Where the person agreed. Defaults to API.
             * @enum {string}
             */
            consentSource?: "CSV_IMPORT" | "MANUAL" | "WEBSITE_FORM" | "CHAT_BUTTON" | "CHAT_OPT_IN" | "IN_STORE" | "CHECKOUT" | "EXISTING_CUSTOMER" | "OTHER" | "API";
            customFields?: {
                [key: string]: string;
            };
            marketingConsent?: boolean;
            marketingOptedOut?: boolean;
            name?: string | null;
            tags?: string[];
        };
        WhatsAppFlow: {
            categories: string[];
            /** @description Meta Flow ID. Keep it as a string. */
            id: string;
            name: string;
        };
        WhatsAppFlowMessage: {
            body: string;
            /** @description Button label without emojis or line breaks. */
            cta: string;
            /** @description Published Flow ID from GET /whatsapp/flows for this number. */
            flowId: string;
        };
        WhatsAppMessage: {
            /** Format: uuid */
            accountId?: string;
            /** Format: uuid */
            contactId?: string | null;
            /** Format: date-time */
            createdAt?: string;
            /** Format: date-time */
            deliveredAt?: string | null;
            error?: {
                code?: number | string | null;
                message?: string;
            } | null;
            /** Format: date-time */
            failedAt?: string | null;
            /** @description Meta Flow ID for Flow sends. */
            flowId?: string | null;
            /** Format: uuid */
            id?: string;
            idempotencyKey?: string | null;
            /** @description The WhatsApp message id (wamid), also sent in webhooks. */
            messageId?: string | null;
            /** Format: date-time */
            readAt?: string | null;
            /** Format: date-time */
            sentAt?: string | null;
            /** @enum {string} */
            status?: "PENDING" | "ACCEPTED" | "SENT" | "DELIVERED" | "READ" | "FAILED";
            /** Format: uuid */
            templateId?: string | null;
            to?: string;
            /** @enum {string} */
            type?: "template" | "text" | "products" | "flow";
        };
        /** @description Send one of template, text, products or flow, to a phone number (to) or an existing contact (contactId). */
        WhatsAppMessageSend: {
            /** Format: uuid */
            accountId: string;
            /** Format: uuid */
            contactId?: string;
            flow?: components["schemas"]["WhatsAppFlowMessage"];
            idempotencyKey?: string;
            products?: components["schemas"]["WhatsAppProducts"];
            template?: {
                /** Format: uuid */
                id?: string;
                /** @description Needed with name when the template exists in more than one language. */
                language?: string;
                name?: string;
                /** @description One value per variable, in order. Leave a value empty to fill it from the contact where the template says so. */
                values?: string[];
            };
            text?: string;
            /** @description Phone number with the country code. */
            to?: string;
            /**
             * @description Optional: taken from the field you send.
             * @enum {string}
             */
            type?: "template" | "text" | "products" | "flow";
        };
        WhatsAppMessageStatusData: {
            /** Format: uuid */
            accountId: string;
            apiMessageId: string | null;
            error: {
                code: number | null;
                message: string;
            } | null;
            messageId: string;
            recipientId: string | null;
            /** @enum {string} */
            status: "sent" | "delivered" | "read" | "failed";
            /** Format: date-time */
            timestamp: string;
        };
        /** @description A WhatsApp message was sent, delivered, read, or failed. */
        WhatsAppMessageStatusEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["WhatsAppMessageStatusData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "whatsapp.message.status";
        };
        WhatsAppOrderReceivedData: {
            /** Format: uuid */
            accountId: string;
            contact: components["schemas"]["WebhookContact"] | null;
            order: components["schemas"]["WebhookWhatsAppOrder"];
        };
        /** @description A customer sent an order from the WhatsApp catalog. */
        WhatsAppOrderReceivedEvent: {
            /** Format: date-time */
            createdAt: string;
            data: components["schemas"]["WhatsAppOrderReceivedData"];
            /** @description evt_ id. The same on every retry, so receivers can ignore repeats. */
            id: string;
            /** @description True for the sample sent by "Send test". */
            test?: boolean;
            /**
             * @description discriminator enum property added by openapi-typescript
             * @enum {string}
             */
            type: "whatsapp.order.received";
        };
        /** @description Products from the catalog connected to the number. catalog: a button that opens the catalog. product: one product (retailerId). product_list: up to 30 products in up to 10 sections, with a header. */
        WhatsAppProducts: {
            body: string;
            footer?: string | null;
            header?: string | null;
            /** @enum {string} */
            kind: "catalog" | "product" | "product_list";
            retailerId?: string | null;
            sections?: {
                retailerIds: string[];
                title: string;
            }[];
            thumbnailRetailerId?: string | null;
        };
        WhatsAppTemplate: {
            /** Format: uuid */
            accountId?: string;
            body?: string;
            /** @enum {string} */
            category?: "MARKETING" | "UTILITY" | "AUTHENTICATION";
            /** Format: uuid */
            id?: string;
            language?: string;
            name?: string;
            reason?: string | null;
            sendable?: boolean;
            status?: string;
            variables?: {
                cardIndex?: number | null;
                /** @enum {string} */
                fillsFrom?: "custom" | "first_name" | "full_name" | "phone";
                index?: number;
                name?: string;
                part?: string;
            }[];
        };
    };
    responses: never;
    parameters: {
        id: string;
        /** @description Page size. Defaults to 25. Values above 100 are capped at 100. Values below 1 use the default. */
        limit: number;
        /** @description Page number. Values below 1 are treated as 1. */
        page: number;
    };
    requestBodies: never;
    headers: {
        RateLimitLimit: number;
        /** @description Request limit and window, for example 60;w=60. */
        RateLimitPolicy: string;
        RateLimitRemaining: number;
        /** @description Seconds until the window resets. */
        RateLimitReset: number;
    };
    pathItems: never;
};
export type $defs = Record<string, never>;
export interface operations {
    listAutomations: {
        parameters: {
            query?: {
                /** @description Page size. Defaults to 25. Values above 100 are capped at 100. Values below 1 use the default. */
                limit?: components["parameters"]["limit"];
                /** @description Page number. Values below 1 are treated as 1. */
                page?: components["parameters"]["page"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of automations */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AutomationPage"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    createAutomation: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AutomationCreate"];
            };
        };
        responses: {
            /** @description Created automation */
            201: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Automation"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getAutomation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Automation */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Automation"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    pauseAutomation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paused automation */
            201: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Automation"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    resumeAutomation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Resumed automation */
            201: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Automation"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getAutomationStats: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Trigger, sent, and failure counts */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AutomationStats"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getOpenApi: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description OpenAPI 3 document */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": Record<string, never>;
                };
            };
        };
    };
    listTemplates: {
        parameters: {
            query?: {
                /** @description Page size. Defaults to 25. Values above 100 are capped at 100. Values below 1 use the default. */
                limit?: components["parameters"]["limit"];
                /** @description Page number. Values below 1 are treated as 1. */
                page?: components["parameters"]["page"];
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of templates */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TemplatePage"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    createTemplate: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TemplateCreate"];
            };
        };
        responses: {
            /** @description Created template */
            201: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Template"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getTemplate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Template */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Template"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, or the client IP is not allowlisted. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listWhatsAppAccounts: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Numbers */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        accounts: components["schemas"]["WhatsAppAccount"][];
                    };
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listWhatsAppContacts: {
        parameters: {
            query: {
                /** @description The WhatsApp number, from GET /whatsapp/accounts. */
                accountId: string;
                /** @description consented: agreed to marketing and did not opt out. opted_out: asked to stop marketing. */
                consent?: "all" | "consented" | "opted_out";
                /** @description Page size. Defaults to 25. Values above 100 are capped at 100. Values below 1 use the default. */
                limit?: components["parameters"]["limit"];
                /** @description Page number. Values below 1 are treated as 1. */
                page?: components["parameters"]["page"];
                /** @description Part of a name, phone number or username. */
                search?: string;
                /** @description Only contacts with this tag. */
                tag?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of contacts */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        contacts: components["schemas"]["WhatsAppContact"][];
                        limit: number;
                        page: number;
                        total: number;
                        totalPages: number;
                    };
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    createWhatsAppContact: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WhatsAppContactCreate"];
            };
        };
        responses: {
            /** @description Contact */
            201: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WhatsAppContact"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getWhatsAppContact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Contact */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WhatsAppContact"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    deleteWhatsAppContact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Deleted */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        deleted?: boolean;
                    };
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    updateWhatsAppContact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WhatsAppContactUpdate"];
            };
        };
        responses: {
            /** @description Contact */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WhatsAppContact"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listWhatsAppFlows: {
        parameters: {
            query: {
                /** @description The WhatsApp number, from GET /whatsapp/accounts. */
                accountId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Published Flows */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        flows: components["schemas"]["WhatsAppFlow"][];
                    };
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description Connected WhatsApp number not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listWhatsAppMessages: {
        parameters: {
            query?: {
                /** @description The WhatsApp number, from GET /whatsapp/accounts. */
                accountId?: string;
                /** @description Page size. Defaults to 25. Values above 100 are capped at 100. Values below 1 use the default. */
                limit?: components["parameters"]["limit"];
                /** @description Page number. Values below 1 are treated as 1. */
                page?: components["parameters"]["page"];
                /** @description Only messages with this status. */
                status?: "PENDING" | "ACCEPTED" | "SENT" | "DELIVERED" | "READ" | "FAILED";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description One page of messages */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        limit: number;
                        messages: components["schemas"]["WhatsAppMessage"][];
                        page: number;
                        total: number;
                        totalPages: number;
                    };
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    sendWhatsAppMessage: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WhatsAppMessageSend"];
            };
        };
        responses: {
            /** @description Message */
            201: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WhatsAppMessage"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The number, contact, Flow or template was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The number is not connected, or a message with this idempotencyKey is still being sent. */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The message cannot be sent: no marketing consent, opted out, the 24 hour window is closed, the template or Flow is not sendable, or WhatsApp refused it (details.message holds the stored message). */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    getWhatsAppMessage: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: components["parameters"]["id"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Message */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WhatsAppMessage"];
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The record was not found. */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    listWhatsAppTemplates: {
        parameters: {
            query: {
                /** @description The WhatsApp number, from GET /whatsapp/accounts. */
                accountId: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Templates */
            200: {
                headers: {
                    "RateLimit-Limit": components["headers"]["RateLimitLimit"];
                    "RateLimit-Policy": components["headers"]["RateLimitPolicy"];
                    "RateLimit-Remaining": components["headers"]["RateLimitRemaining"];
                    "RateLimit-Reset": components["headers"]["RateLimitReset"];
                    [name: string]: unknown;
                };
                content: {
                    "application/json": {
                        templates: components["schemas"]["WhatsAppTemplate"][];
                    };
                };
            };
            /** @description The request is invalid. */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The API key is missing, invalid, or revoked. */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key is read-only, the client IP is not allowlisted, or the plan does not include WhatsApp. */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The key exceeded its requests for this minute. */
            429: {
                headers: {
                    /** @description Seconds to wait. */
                    "Retry-After"?: number;
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
            /** @description The public API or WhatsApp is turned off for this account, or request limiting is unavailable. */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Error"];
                };
            };
        };
    };
    onAutomationSent: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "automation.sent";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AutomationSentEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onCommentReceived: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "comment.received";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CommentReceivedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onContactCreated: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "contact.created";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ContactCreatedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onContactUpdated: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "contact.updated";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ContactUpdatedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onLeadCaptured: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "lead.captured";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LeadCapturedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onLinkClicked: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "link.clicked";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LinkClickedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onMessageReceived: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "message.received";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MessageReceivedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onShopMembershipEnded: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "shop.membership.ended";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ShopMembershipEndedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onShopMembershipStarted: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "shop.membership.started";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ShopMembershipStartedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onShopOrderPaid: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "shop.order.paid";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ShopOrderPaidEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onShopOrderRefunded: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "shop.order.refunded";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ShopOrderRefundedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onShopOrderShipped: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "shop.order.shipped";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ShopOrderShippedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onTagAdded: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "tag.added";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TagAddedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onWhatsAppConsentChanged: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "whatsapp.consent.changed";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WhatsAppConsentChangedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onWhatsAppMessageStatus: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "whatsapp.message.status";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WhatsAppMessageStatusEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
    onWhatsAppOrderReceived: {
        parameters: {
            query?: never;
            header: {
                /** @description The event id. */
                "AutoDM-Delivery": string;
                "AutoDM-Event": "whatsapp.order.received";
                /** @description t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>"> keyed with the endpoint's whsec_ secret. Compare in constant time and reject timestamps older than 5 minutes. */
                "AutoDM-Signature": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["WhatsAppOrderReceivedEvent"];
            };
        };
        responses: {
            /** @description Return any 2xx within 10 seconds. Anything else is retried 7 more times, starting 1 minute later and doubling. */
            "2XX": {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
        };
    };
}

# Generated from spec/openapi.json by scripts/generate.sh. Do not edit by hand.

from __future__ import annotations

from typing import Annotated, Any, Literal
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, RootModel
from uuid import UUID


class Error(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    statusCode: int
    message: Annotated[str | list[str], Field(description="What went wrong. A list when several fields are invalid.")]
    error: str
    timestamp: AwareDatetime
    path: str


class AutomationTrigger(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    type: (
        Literal[
            "COMMENT",
            "DIRECT_MESSAGE",
            "STORY_REPLY",
            "STORY_MENTION",
            "START_LINK",
            "MENTION",
            "REACTION",
            "NEW_MEMBER",
            "SLASH_COMMAND",
            "SERVER_BOOST",
            "MEMBER_LEAVE",
        ]
        | None
    ) = None
    keyword: str | None = None
    matchType: Literal["CONTAINS", "EXACT"] | None = None
    mediaTargetType: Annotated[
        Literal["ALL_POSTS", "SPECIFIC_POST", "NEXT_POST"] | None,
        Field(
            description="NEXT_POST (Instagram, Facebook and TikTok comment automations) waits for the first post published after the automation is switched on, then turns into SPECIFIC_POST for that post. One automation per account can wait at a time; a second one is refused with 409."
        ),
    ] = None
    specificMediaId: Annotated[
        str | None,
        Field(
            description="The post the automation is limited to. Null for all posts, and while a NEXT_POST automation is waiting."
        ),
    ] = None


class AutomationAction(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    responseType: Literal["DM_ONLY", "COMMENT_ONLY", "BOTH"] | None = None
    message: str | None = None
    commentReplyText: str | None = None
    dmTemplateId: UUID | None = None
    commentReplyTemplateId: UUID | None = None


class Automation(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID
    name: str
    platform: Literal["INSTAGRAM", "FACEBOOK", "TELEGRAM", "THREADS", "X", "TIKTOK", "DISCORD", "WHATSAPP"]
    status: Literal["ACTIVE", "DISABLED"]
    triggerCount: int
    sentCount: int
    failCount: int
    trigger: AutomationTrigger | None
    action: AutomationAction | None


class AutomationPage(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    automations: list[Automation]
    total: int
    page: int
    limit: int
    totalPages: int


class AutomationStats(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID
    status: Literal["ACTIVE", "DISABLED"]
    triggerCount: int
    sentCount: int
    failCount: int


class AutomationCreate(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    name: Annotated[str, Field(max_length=80)]
    platform: Literal["INSTAGRAM", "FACEBOOK", "TELEGRAM", "THREADS", "X", "TIKTOK", "DISCORD"] | None = None
    instagramAccountId: UUID | None = None
    facebookPageId: UUID | None = None
    telegramBotId: UUID | None = None
    threadsAccountId: UUID | None = None
    xAccountId: UUID | None = None
    tiktokAccountId: UUID | None = None
    status: Annotated[
        Literal["ACTIVE", "DISABLED"] | None, Field(description="Use DISABLED to create a paused automation.")
    ] = None
    discordBotId: UUID | None = None
    channelId: UUID | None = None
    triggerType: (
        Literal[
            "COMMENT",
            "DIRECT_MESSAGE",
            "STORY_REPLY",
            "STORY_MENTION",
            "START_LINK",
            "MENTION",
            "REACTION",
            "NEW_MEMBER",
            "SLASH_COMMAND",
            "SERVER_BOOST",
            "MEMBER_LEAVE",
        ]
        | None
    ) = None
    keyword: Annotated[str | None, Field(max_length=100)] = None
    matchType: Literal["CONTAINS", "EXACT"] | None = None
    mediaTargetType: Annotated[
        Literal["ALL_POSTS", "SPECIFIC_POST", "NEXT_POST"] | None,
        Field(
            description="NEXT_POST (Instagram, Facebook and TikTok comment automations) waits for the first post published after the automation is switched on, then turns into SPECIFIC_POST for that post. One automation per account can wait at a time; a second one is refused with 409."
        ),
    ] = None
    specificMediaId: str | None = None
    responseType: Literal["DM_ONLY", "COMMENT_ONLY", "BOTH"] | None = None
    message: Annotated[str | None, Field(max_length=1000)] = None
    commentReplyText: Annotated[str | None, Field(max_length=1000)] = None
    dmTemplateId: UUID | None = None
    commentReplyTemplateId: UUID | None = None


class TemplateMessage(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    content: Annotated[str, Field(max_length=4096)]
    type: Literal["DM", "COMMENT_REPLY"] | None = None


class CarouselCard(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    title: Annotated[str, Field(max_length=80)]
    subtitle: Annotated[str | None, Field(max_length=80)] = None
    imageUrl: str
    buttonTitle: Annotated[str, Field(max_length=20)]
    buttonUrl: str


class TemplateButton(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    type: Literal["web_url", "postback", "quick_reply"]
    title: Annotated[str, Field(max_length=20)]
    url: Annotated[str | None, Field(max_length=1000)] = None
    payload: Annotated[str | None, Field(max_length=1000)] = None


class Template(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID
    name: str
    description: str | None = None
    format: Literal["TEXT", "CAROUSEL", "MEDIA"]
    platformRestriction: Literal["ALL", "INSTAGRAM_ONLY", "FACEBOOK_ONLY", "DISCORD_ONLY", "NOT_DISCORD"] | None = None
    carouselCards: list[CarouselCard] | None = None
    buttons: list[TemplateButton] | None = None
    mediaAttachment: Annotated[
        dict[str, Any] | None,
        Field(description="Stored media file: url, type (image, video, audio, or file), fileName, fileSize, mimeType."),
    ] = None
    timeRouting: Annotated[
        dict[str, Any] | None, Field(description="Optional time windows for which message variation to send.")
    ] = None
    platformStyles: Annotated[
        dict[str, Any] | None, Field(description="Platform-specific look. Discord uses a discord embed object.")
    ] = None
    messages: list[TemplateMessage]


class TemplatePage(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    templates: list[Template]
    total: int
    page: int
    limit: int
    totalPages: int


class TemplateCreate(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    name: Annotated[str, Field(max_length=80)]
    description: Annotated[str | None, Field(max_length=500)] = None
    format: Literal["TEXT", "CAROUSEL", "MEDIA"] | None = None
    messages: Annotated[list[TemplateMessage] | None, Field(max_length=5)] = None
    carouselCards: Annotated[list[CarouselCard] | None, Field(max_length=10, min_length=2)] = None
    buttons: Annotated[list[TemplateButton] | None, Field(max_length=3)] = None
    mediaAttachment: dict[str, Any] | None = None
    timeRouting: dict[str, Any] | None = None
    platformStyles: dict[str, Any] | None = None


class WhatsAppAccount(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID | None = None
    phoneNumber: str | None = None
    name: str | None = None
    status: str | None = None
    qualityRating: str | None = None
    messagingLimit: int | None = None
    catalogId: str | None = None


class Variable(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    index: int | None = None
    part: str | None = None
    name: str | None = None
    cardIndex: int | None = None
    fillsFrom: Literal["custom", "first_name", "full_name", "phone"] | None = None


class WhatsAppTemplate(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID | None = None
    accountId: UUID | None = None
    name: str | None = None
    language: str | None = None
    category: Literal["MARKETING", "UTILITY", "AUTHENTICATION"] | None = None
    status: str | None = None
    sendable: bool | None = None
    reason: str | None = None
    body: str | None = None
    variables: list[Variable] | None = None


class WhatsAppContact(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID | None = None
    whatsappAccountId: UUID | None = None
    name: str | None = None
    phone: str | None = None
    bsuid: str | None = None
    username: str | None = None
    tags: list[str] | None = None
    customFields: dict[str, str] | None = None
    source: str | None = None
    marketingConsentAt: AwareDatetime | None = None
    marketingConsentSource: str | None = None
    marketingOptedOut: bool | None = None
    lastInboundAt: AwareDatetime | None = None
    windowOpen: Annotated[
        bool | None, Field(description="True while text and products can be sent (24 hours after their last message).")
    ] = None
    lastCampaignAt: AwareDatetime | None = None
    optInAskedAt: AwareDatetime | None = None
    optInDeclinedAt: AwareDatetime | None = None
    createdAt: AwareDatetime | None = None


class WhatsAppContactCreate(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    whatsappAccountId: UUID
    phone: Annotated[str, Field(description="With the country code, for example +91 98765 43210.")]
    name: Annotated[str | None, Field(max_length=120)] = None
    tags: Annotated[list[str] | None, Field(max_length=20)] = None
    customFields: dict[str, str] | None = None
    marketingConsent: bool | None = None
    consentSource: Annotated[
        Literal[
            "CSV_IMPORT",
            "MANUAL",
            "WEBSITE_FORM",
            "CHAT_BUTTON",
            "CHAT_OPT_IN",
            "IN_STORE",
            "CHECKOUT",
            "EXISTING_CUSTOMER",
            "OTHER",
            "API",
        ]
        | None,
        Field(description="Where the person agreed. Defaults to API."),
    ] = None


class WhatsAppContactUpdate(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    name: Annotated[str | None, Field(max_length=120)] = None
    tags: Annotated[list[str] | None, Field(max_length=20)] = None
    customFields: dict[str, str] | None = None
    marketingConsent: bool | None = None
    consentSource: Annotated[
        Literal[
            "CSV_IMPORT",
            "MANUAL",
            "WEBSITE_FORM",
            "CHAT_BUTTON",
            "CHAT_OPT_IN",
            "IN_STORE",
            "CHECKOUT",
            "EXISTING_CUSTOMER",
            "OTHER",
            "API",
        ]
        | None,
        Field(description="Where the person agreed. Defaults to API."),
    ] = None
    marketingOptedOut: bool | None = None


class Section(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    title: Annotated[str, Field(max_length=24)]
    retailerIds: list[str]


class WhatsAppProducts(BaseModel):
    """
    Products from the catalog connected to the number. catalog: a button that opens the catalog. product: one product (retailerId). product_list: up to 30 products in up to 10 sections, with a header.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    kind: Literal["catalog", "product", "product_list"]
    body: Annotated[str, Field(max_length=1024)]
    footer: Annotated[str | None, Field(max_length=60)] = None
    header: Annotated[str | None, Field(max_length=60)] = None
    thumbnailRetailerId: str | None = None
    retailerId: str | None = None
    sections: Annotated[list[Section] | None, Field(max_length=10)] = None


class WhatsAppFlow(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="Meta Flow ID. Keep it as a string.")]
    name: str
    categories: list[str]


class WhatsAppFlowMessage(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    flowId: Annotated[
        str, Field(description="Published Flow ID from GET /whatsapp/flows for this number.", pattern="^[0-9]{1,32}$")
    ]
    body: Annotated[str, Field(max_length=1024, min_length=1)]
    cta: Annotated[str, Field(description="Button label without emojis or line breaks.", max_length=20, min_length=1)]


class Value(RootModel[str]):
    root: Annotated[str, Field(max_length=1024)]


class Template1(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID | None = None
    name: str | None = None
    language: Annotated[
        str | None, Field(description="Needed with name when the template exists in more than one language.")
    ] = None
    values: Annotated[
        list[Value] | None,
        Field(
            description="One value per variable, in order. Leave a value empty to fill it from the contact where the template says so."
        ),
    ] = None


class WhatsAppMessageSend(BaseModel):
    """
    Send one of template, text, products or flow, to a phone number (to) or an existing contact (contactId).
    """

    model_config = ConfigDict(
        extra="allow",
    )
    accountId: UUID
    to: Annotated[str | None, Field(description="Phone number with the country code.")] = None
    contactId: UUID | None = None
    type: Annotated[
        Literal["template", "text", "products", "flow"] | None,
        Field(description="Optional: taken from the field you send."),
    ] = None
    template: Template1 | None = None
    text: Annotated[str | None, Field(max_length=4096)] = None
    products: WhatsAppProducts | None = None
    flow: WhatsAppFlowMessage | None = None
    idempotencyKey: Annotated[str | None, Field(max_length=200)] = None


class Error1(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    code: int | str | None = None
    message: str | None = None


class WhatsAppMessage(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID | None = None
    accountId: UUID | None = None
    contactId: UUID | None = None
    to: str | None = None
    type: Literal["template", "text", "products", "flow"] | None = None
    templateId: UUID | None = None
    flowId: Annotated[str | None, Field(description="Meta Flow ID for Flow sends.")] = None
    status: Literal["PENDING", "ACCEPTED", "SENT", "DELIVERED", "READ", "FAILED"] | None = None
    messageId: Annotated[str | None, Field(description="The WhatsApp message id (wamid), also sent in webhooks.")] = (
        None
    )
    error: Error1 | None = None
    idempotencyKey: str | None = None
    createdAt: AwareDatetime | None = None
    sentAt: AwareDatetime | None = None
    deliveredAt: AwareDatetime | None = None
    readAt: AwareDatetime | None = None
    failedAt: AwareDatetime | None = None


class WebhookPerson(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="The person's id on the platform")]
    username: str | None


class WebhookAutomationRef(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: str
    name: str


class WebhookContact(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID
    platform: str
    accountId: UUID
    recipientId: str
    username: str | None
    tags: list[str]
    fields: Annotated[
        dict[str, str], Field(description="Answers saved by flows, by field name (email, phone, name ...)")
    ]
    lastAutomationId: str | None
    createdAt: AwareDatetime
    updatedAt: AwareDatetime
    name: str | None = None
    phone: str | None = None
    marketingConsent: bool | None = None
    marketingOptedOut: bool | None = None


class WebhookShopStore(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID
    name: str
    slug: str


class WebhookShopOrderItem(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    listingId: str | None
    type: str
    title: str
    variant: str | None
    quantity: int
    lineTotalMinor: int


class Buyer(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    name: str
    email: str
    phone: str | None


class WebhookShopOrder(BaseModel):
    """
    A Shop order. Amounts are in the store currency's minor units (paise, cents).
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID
    number: int
    status: str
    paymentStatus: str
    paymentMethod: str
    currency: str
    subtotalMinor: int
    discountMinor: int
    shippingMinor: int
    totalMinor: int
    paidMinor: int
    refundedMinor: int
    couponCode: str | None
    buyer: Buyer
    shippingAddress: dict[str, Any] | None
    items: list[WebhookShopOrderItem]
    courierName: str | None
    trackingUrl: str | None
    orderUrl: Annotated[str | None, Field(description="The buyer's order page (without its access token)")]
    createdAt: AwareDatetime


class WebhookShopMembership(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID
    listingId: str
    title: str
    interval: Annotated[str, Field(description="MONTH or YEAR")]
    amountMinor: int
    currency: str
    status: str
    currentPeriodEnd: AwareDatetime | None
    endedReason: Annotated[str | None, Field(description="cancelled, unpaid, refunded or completed; null while active")]


class WebhookWhatsAppOrderItem(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    retailerId: str
    name: str | None
    quantity: int
    itemPrice: float | None
    currency: str | None


class WebhookWhatsAppOrder(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: UUID
    catalogId: str | None
    items: list[WebhookWhatsAppOrderItem]
    total: float | None
    currency: str | None
    note: str | None
    status: str
    createdAt: AwareDatetime


class ContactCreatedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    contact: WebhookContact


class ContactCreatedEvent(BaseModel):
    """
    A new contact was saved.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["contact.created"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: ContactCreatedData


class ContactUpdatedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    contact: WebhookContact


class ContactUpdatedEvent(BaseModel):
    """
    A contact's tags or saved fields changed.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["contact.updated"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: ContactUpdatedData


class LeadCapturedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    contact: WebhookContact
    email: str | None
    phone: str | None


class LeadCapturedEvent(BaseModel):
    """
    A contact shared an email address or phone number.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["lead.captured"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: LeadCapturedData


class TagAddedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    contact: WebhookContact
    tag: str


class TagAddedEvent(BaseModel):
    """
    A tag was added to a contact.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["tag.added"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: TagAddedData


class CommentReceivedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    platform: str
    accountId: UUID
    sender: WebhookPerson
    text: str
    commentId: str | None
    postId: str | None


class CommentReceivedEvent(BaseModel):
    """
    Someone commented on a connected post.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["comment.received"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: CommentReceivedData


class MessageReceivedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    platform: str
    accountId: UUID
    sender: WebhookPerson
    text: str
    messageId: str | None


class MessageReceivedEvent(BaseModel):
    """
    Someone sent a direct message.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["message.received"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: MessageReceivedData


class AutomationSentData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    platform: str
    accountId: UUID
    automation: WebhookAutomationRef
    recipient: WebhookPerson


class AutomationSentEvent(BaseModel):
    """
    An automation sent its message.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["automation.sent"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: AutomationSentData


class ShortLink(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    id: str
    slug: str
    title: str | None


class LinkClickedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    platform: str | None
    automation: WebhookAutomationRef | None
    recipientId: Annotated[
        str | None, Field(description="The person who got the DM; null for short links, where visitors are anonymous")
    ]
    shortLink: ShortLink | None
    url: Annotated[str, Field(description="Where the link goes")]
    clicks: int


class LinkClickedEvent(BaseModel):
    """
    A tracked link was clicked.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["link.clicked"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: LinkClickedData


class ShopOrderPaidData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    store: WebhookShopStore
    order: WebhookShopOrder


class ShopOrderPaidEvent(BaseModel):
    """
    A Shop order was paid.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["shop.order.paid"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: ShopOrderPaidData


class ShopOrderShippedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    store: WebhookShopStore
    order: WebhookShopOrder


class ShopOrderShippedEvent(BaseModel):
    """
    A Shop order was marked shipped.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["shop.order.shipped"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: ShopOrderShippedData


class ShopOrderRefundedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    store: WebhookShopStore
    order: WebhookShopOrder
    amountMinor: Annotated[int, Field(description="This refund. order.refundedMinor is the running total.")]


class ShopOrderRefundedEvent(BaseModel):
    """
    A Shop order was refunded in full or in part.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["shop.order.refunded"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: ShopOrderRefundedData


class ShopMembershipStartedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    store: WebhookShopStore
    order: WebhookShopOrder
    membership: WebhookShopMembership


class ShopMembershipStartedEvent(BaseModel):
    """
    A membership started. order is its first purchase.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["shop.membership.started"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: ShopMembershipStartedData


class ShopMembershipEndedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    store: WebhookShopStore
    order: WebhookShopOrder
    membership: WebhookShopMembership


class ShopMembershipEndedEvent(BaseModel):
    """
    A membership ended.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["shop.membership.ended"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: ShopMembershipEndedData


class Error2(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    code: int | None
    message: str


class WhatsAppMessageStatusData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    accountId: UUID
    messageId: str
    recipientId: str | None
    status: Literal["sent", "delivered", "read", "failed"]
    error: Error2 | None
    apiMessageId: str | None
    timestamp: AwareDatetime


class WhatsAppMessageStatusEvent(BaseModel):
    """
    A WhatsApp message was sent, delivered, read, or failed.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["whatsapp.message.status"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: WhatsAppMessageStatusData


class WhatsAppOrderReceivedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    accountId: UUID
    contact: WebhookContact | None
    order: WebhookWhatsAppOrder


class WhatsAppOrderReceivedEvent(BaseModel):
    """
    A customer sent an order from the WhatsApp catalog.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["whatsapp.order.received"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: WhatsAppOrderReceivedData


class WhatsAppConsentChangedData(BaseModel):
    model_config = ConfigDict(
        extra="allow",
    )
    accountId: UUID
    contact: WebhookContact | None
    action: Literal["GRANTED", "DECLINED", "REVOKED", "RESTORED", "REMOVED"]
    source: str | None
    marketingConsent: bool
    at: AwareDatetime


class WhatsAppConsentChangedEvent(BaseModel):
    """
    A contact's WhatsApp marketing consent changed.
    """

    model_config = ConfigDict(
        extra="allow",
    )
    id: Annotated[str, Field(description="evt_ id. The same on every retry, so receivers can ignore repeats.")]
    type: Literal["whatsapp.consent.changed"]
    createdAt: AwareDatetime
    test: Annotated[bool | None, Field(description='True for the sample sent by "Send test".')] = None
    data: WhatsAppConsentChangedData


class WebhookEvent(
    RootModel[
        ContactCreatedEvent
        | ContactUpdatedEvent
        | LeadCapturedEvent
        | TagAddedEvent
        | CommentReceivedEvent
        | MessageReceivedEvent
        | AutomationSentEvent
        | LinkClickedEvent
        | ShopOrderPaidEvent
        | ShopOrderShippedEvent
        | ShopOrderRefundedEvent
        | ShopMembershipStartedEvent
        | ShopMembershipEndedEvent
        | WhatsAppMessageStatusEvent
        | WhatsAppOrderReceivedEvent
        | WhatsAppConsentChangedEvent
    ]
):
    root: Annotated[
        ContactCreatedEvent
        | ContactUpdatedEvent
        | LeadCapturedEvent
        | TagAddedEvent
        | CommentReceivedEvent
        | MessageReceivedEvent
        | AutomationSentEvent
        | LinkClickedEvent
        | ShopOrderPaidEvent
        | ShopOrderShippedEvent
        | ShopOrderRefundedEvent
        | ShopMembershipStartedEvent
        | ShopMembershipEndedEvent
        | WhatsAppMessageStatusEvent
        | WhatsAppOrderReceivedEvent
        | WhatsAppConsentChangedEvent,
        Field(discriminator="type"),
    ]

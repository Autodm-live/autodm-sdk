import type { components, operations } from './generated/schema';

type Schemas = components['schemas'];
type Query<K extends keyof operations> = NonNullable<operations[K]['parameters']['query']>;

export type Automation = Schemas['Automation'];
export type AutomationPage = Schemas['AutomationPage'];
export type AutomationCreateParams = Schemas['AutomationCreate'];
export type AutomationStats = Schemas['AutomationStats'];
export type AutomationTrigger = Schemas['AutomationTrigger'];
export type AutomationAction = Schemas['AutomationAction'];

export type Template = Schemas['Template'];
export type TemplatePage = Schemas['TemplatePage'];
export type TemplateCreateParams = Schemas['TemplateCreate'];

export type WhatsAppAccount = Schemas['WhatsAppAccount'];
export type WhatsAppTemplate = Schemas['WhatsAppTemplate'];
export type WhatsAppFlow = Schemas['WhatsAppFlow'];
export type WhatsAppFlowMessage = Schemas['WhatsAppFlowMessage'];
export type WhatsAppContact = Schemas['WhatsAppContact'];
export type WhatsAppContactCreateParams = Schemas['WhatsAppContactCreate'];
export type WhatsAppContactUpdateParams = Schemas['WhatsAppContactUpdate'];
export type WhatsAppMessage = Schemas['WhatsAppMessage'];
export type WhatsAppMessageSendParams = Schemas['WhatsAppMessageSend'];

export type PageParams = Query<'listAutomations'>;
export type WhatsAppTemplateListParams = Query<'listWhatsAppTemplates'>;
export type WhatsAppFlowListParams = Query<'listWhatsAppFlows'>;
export type WhatsAppContactListParams = Query<'listWhatsAppContacts'>;
export type WhatsAppContactPage = operations['listWhatsAppContacts']['responses'][200]['content']['application/json'];
export type WhatsAppMessageListParams = Query<'listWhatsAppMessages'>;
export type WhatsAppMessagePage = operations['listWhatsAppMessages']['responses'][200]['content']['application/json'];

export type ApiErrorBody = Schemas['Error'];

export type WebhookEvent = Schemas['WebhookEvent'];
export type WebhookEventType = WebhookEvent['type'];
export type WebhookEventOf<T extends WebhookEventType> = Extract<WebhookEvent, { type: T }>;
export type WebhookContact = Schemas['WebhookContact'];
export type WebhookPerson = Schemas['WebhookPerson'];
export type WebhookShopOrder = Schemas['WebhookShopOrder'];
export type WebhookShopStore = Schemas['WebhookShopStore'];
export type WebhookShopMembership = Schemas['WebhookShopMembership'];
export type WebhookWhatsAppOrder = Schemas['WebhookWhatsAppOrder'];

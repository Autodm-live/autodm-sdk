package live.autodm.sdk;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import live.autodm.sdk.model.DeleteWhatsAppContact200Response;
import live.autodm.sdk.model.ListWhatsAppAccounts200Response;
import live.autodm.sdk.model.ListWhatsAppContacts200Response;
import live.autodm.sdk.model.ListWhatsAppMessages200Response;
import live.autodm.sdk.model.ListWhatsAppTemplates200Response;
import live.autodm.sdk.model.ListWhatsAppFlows200Response;
import live.autodm.sdk.model.WhatsAppAccount;
import live.autodm.sdk.model.WhatsAppContact;
import live.autodm.sdk.model.WhatsAppContactCreate;
import live.autodm.sdk.model.WhatsAppContactUpdate;
import live.autodm.sdk.model.WhatsAppMessage;
import live.autodm.sdk.model.WhatsAppMessageSend;
import live.autodm.sdk.model.WhatsAppTemplate;
import live.autodm.sdk.model.WhatsAppFlow;

/** {@code /whatsapp/*}. Needs a plan with WhatsApp. */
public final class WhatsApp {
    private final Transport transport;
    private final Contacts contacts;
    private final Messages messages;

    WhatsApp(Transport transport) {
        this.transport = transport;
        this.contacts = new Contacts(transport);
        this.messages = new Messages(transport);
    }

    /** Connected numbers. */
    public List<WhatsAppAccount> accounts() {
        ListWhatsAppAccounts200Response r = transport.request("GET", "/whatsapp/accounts", null, null, true, null, Types.of(ListWhatsAppAccounts200Response.class));
        return r.getAccounts();
    }

    /** Approved templates of one number, with their variables in order. */
    public List<WhatsAppTemplate> templates(String accountId) {
        ListWhatsAppTemplates200Response r = transport.request("GET", "/whatsapp/templates", Map.of("accountId", accountId), null, true, null, Types.of(ListWhatsAppTemplates200Response.class));
        return r.getTemplates();
    }

    /** Published native Flows for one number. */
    public List<WhatsAppFlow> flows(String accountId) {
        ListWhatsAppFlows200Response r = transport.request("GET", "/whatsapp/flows", Map.of("accountId", accountId), null, true, null, Types.of(ListWhatsAppFlows200Response.class));
        return r.getFlows();
    }

    /** Contacts and their marketing consent. */
    public Contacts contacts() {
        return contacts;
    }

    /** Sending messages and reading their delivery status. */
    public Messages messages() {
        return messages;
    }

    /** {@code /whatsapp/contacts} */
    public static final class Contacts {
        private final Transport transport;

        Contacts(Transport transport) {
            this.transport = transport;
        }

        /** One page of contacts of a number. Filters: search, tag, consent. */
        public Page<WhatsAppContact> list(String accountId, ListParams params) {
            ListWhatsAppContacts200Response r = transport.request("GET", "/whatsapp/contacts", params.with("accountId", accountId).query(), null, true, null, Types.of(ListWhatsAppContacts200Response.class));
            return new Page<>(r.getContacts(), r.getTotal(), r.getPage(), r.getLimit(), r.getTotalPages());
        }

        /** Every matching contact. */
        public Iterable<WhatsAppContact> listAll(String accountId, ListParams params) {
            return Page.walk(params.pageOr(1), p -> list(accountId, params.page(p)));
        }

        /** Adds a contact. Never retried after a server error. */
        public WhatsAppContact create(WhatsAppContactCreate params) {
            return transport.request("POST", "/whatsapp/contacts", null, params, false, null, Types.of(WhatsAppContact.class));
        }

        /** One contact. */
        public WhatsAppContact retrieve(String id) {
            return transport.request("GET", "/whatsapp/contacts/" + Transport.encode(id), null, null, true, null, Types.of(WhatsAppContact.class));
        }

        /** Changes a contact. Tags and custom fields replace the stored values as a whole. */
        public WhatsAppContact update(String id, WhatsAppContactUpdate params) {
            return transport.request("PATCH", "/whatsapp/contacts/" + Transport.encode(id), null, params, true, null, Types.of(WhatsAppContact.class));
        }

        /** Deletes a contact. Returns whether the API deleted it. */
        public boolean delete(String id) {
            DeleteWhatsAppContact200Response r = transport.request("DELETE", "/whatsapp/contacts/" + Transport.encode(id), null, null, true, null, Types.of(DeleteWhatsAppContact200Response.class));
            return r != null && Boolean.TRUE.equals(r.getDeleted());
        }
    }

    /** {@code /whatsapp/messages} */
    public static final class Messages {
        private final Transport transport;

        Messages(Transport transport) {
            this.transport = transport;
        }

        /**
         * Sends a template, text or product message. When the idempotency key is empty a random one is set,
         * and every retry reuses it, so the person never gets the message twice.
         */
        public WhatsAppMessage send(WhatsAppMessageSend params) {
            if (params.getIdempotencyKey() == null || params.getIdempotencyKey().isEmpty()) {
                params.setIdempotencyKey(UUID.randomUUID().toString());
            }
            return transport.request("POST", "/whatsapp/messages", null, params, true, null, Types.of(WhatsAppMessage.class));
        }

        /** One page of messages sent with the API. Filters: accountId, status. */
        public Page<WhatsAppMessage> list(ListParams params) {
            ListWhatsAppMessages200Response r = transport.request("GET", "/whatsapp/messages", params.query(), null, true, null, Types.of(ListWhatsAppMessages200Response.class));
            return new Page<>(r.getMessages(), r.getTotal(), r.getPage(), r.getLimit(), r.getTotalPages());
        }

        /** Every matching message. */
        public Iterable<WhatsAppMessage> listAll(ListParams params) {
            return Page.walk(params.pageOr(1), p -> list(params.page(p)));
        }

        /** One message and its delivery status. */
        public WhatsAppMessage retrieve(String id) {
            return transport.request("GET", "/whatsapp/messages/" + Transport.encode(id), null, null, true, null, Types.of(WhatsAppMessage.class));
        }
    }
}

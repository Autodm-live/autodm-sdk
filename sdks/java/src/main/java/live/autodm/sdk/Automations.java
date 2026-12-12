package live.autodm.sdk;

import live.autodm.sdk.model.Automation;
import live.autodm.sdk.model.AutomationCreate;
import live.autodm.sdk.model.AutomationPage;
import live.autodm.sdk.model.AutomationStats;

/** {@code /automations} */
public final class Automations {
    private final Transport transport;

    Automations(Transport transport) {
        this.transport = transport;
    }

    /** One page of automations. */
    public AutomationPage list(ListParams params) {
        return list(params, null);
    }

    /** One page of automations, with per-request options. */
    public AutomationPage list(ListParams params, RequestOptions options) {
        return transport.request("GET", "/automations", params.query(), null, true, options, Types.of(AutomationPage.class));
    }

    /** Every automation, fetching pages as you iterate. */
    public Iterable<Automation> listAll(ListParams params) {
        return Page.walk(params.pageOr(1), p -> {
            AutomationPage r = list(params.page(p));
            return new Page<>(r.getAutomations(), r.getTotal(), r.getPage(), r.getLimit(), r.getTotalPages());
        });
    }

    /** Creates an automation. Never retried after a server error, so it cannot be created twice. */
    public Automation create(AutomationCreate params) {
        return transport.request("POST", "/automations", null, params, false, null, Types.of(Automation.class));
    }

    /** One automation. */
    public Automation retrieve(String id) {
        return transport.request("GET", "/automations/" + Transport.encode(id), null, null, true, null, Types.of(Automation.class));
    }

    /** Sets the status to DISABLED. */
    public Automation pause(String id) {
        return transport.request("POST", "/automations/" + Transport.encode(id) + "/pause", null, null, true, null, Types.of(Automation.class));
    }

    /** Sets the status back to ACTIVE. */
    public Automation resume(String id) {
        return transport.request("POST", "/automations/" + Transport.encode(id) + "/resume", null, null, true, null, Types.of(Automation.class));
    }

    /** Trigger, sent and failed counts. */
    public AutomationStats stats(String id) {
        return transport.request("GET", "/automations/" + Transport.encode(id) + "/stats", null, null, true, null, Types.of(AutomationStats.class));
    }
}

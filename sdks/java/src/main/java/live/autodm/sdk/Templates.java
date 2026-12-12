package live.autodm.sdk;

import live.autodm.sdk.model.Template;
import live.autodm.sdk.model.TemplateCreate;
import live.autodm.sdk.model.TemplatePage;

/** {@code /templates} */
public final class Templates {
    private final Transport transport;

    Templates(Transport transport) {
        this.transport = transport;
    }

    /** One page of message templates. */
    public TemplatePage list(ListParams params) {
        return transport.request("GET", "/templates", params.query(), null, true, null, Types.of(TemplatePage.class));
    }

    /** Every template, fetching pages as you iterate. */
    public Iterable<Template> listAll(ListParams params) {
        return Page.walk(params.pageOr(1), p -> {
            TemplatePage r = list(params.page(p));
            return new Page<>(r.getTemplates(), r.getTotal(), r.getPage(), r.getLimit(), r.getTotalPages());
        });
    }

    /** Creates a template. Never retried after a server error. */
    public Template create(TemplateCreate params) {
        return transport.request("POST", "/templates", null, params, false, null, Types.of(Template.class));
    }

    /** One template. */
    public Template retrieve(String id) {
        return transport.request("GET", "/templates/" + Transport.encode(id), null, null, true, null, Types.of(Template.class));
    }
}

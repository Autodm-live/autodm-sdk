package live.autodm.sdk;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.Optional;

/**
 * A verified webhook delivery. {@link #typed()} is the generated model for its type
 * ({@code LeadCapturedEvent}, {@code ShopOrderPaidEvent} ...), or empty for a type this SDK version does not know.
 */
public final class WebhookEvent {
    private final String id;
    private final String type;
    private final String createdAt;
    private final boolean test;
    private final transient JsonNode data;
    private final Object typed;

    WebhookEvent(String id, String type, String createdAt, boolean test, JsonNode data, Object typed) {
        this.id = id;
        this.type = type;
        this.createdAt = createdAt;
        this.test = test;
        this.data = data;
        this.typed = typed;
    }

    /** The same on every retry, so you can skip repeats. */
    public String id() {
        return id;
    }

    /** The event type, such as {@code lead.captured}. */
    public String type() {
        return type;
    }

    /** When it happened, as ISO 8601. */
    public String createdAt() {
        return createdAt;
    }

    /** True for the sample sent by "Send test". */
    public boolean isTest() {
        return test;
    }

    /** The payload as JSON. */
    public JsonNode data() {
        return data;
    }

    /** The generated model, when this SDK version knows the type. */
    public Optional<Object> typed() {
        return Optional.ofNullable(typed);
    }

    /** The generated model as {@code type}, when it is one. */
    public <T> Optional<T> as(Class<T> type) {
        return type.isInstance(typed) ? Optional.of(type.cast(typed)) : Optional.empty();
    }
}

package live.autodm.sdk;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.function.Consumer;

/**
 * Client for the AutoDM public API. Thread-safe.
 *
 * <pre>{@code
 * AutoDM autodm = AutoDM.builder().build(); // reads AUTODM_API_KEY
 * for (Automation automation : autodm.automations().listAll(ListParams.defaults())) { ... }
 * }</pre>
 */
public final class AutoDM {
    /** The production API. */
    public static final String DEFAULT_BASE_URL = "https://api.autodm.live/public/v1";

    private final Automations automations;
    private final Templates templates;
    private final WhatsApp whatsapp;
    private final Webhooks webhooks;

    private AutoDM(Builder b) {
        String apiKey = b.apiKey != null ? b.apiKey : env("AUTODM_API_KEY");
        if (apiKey == null) {
            throw new AutoDMException("Missing API key. Call apiKey() or set the AUTODM_API_KEY environment variable.");
        }
        String baseUrl = b.baseUrl != null ? b.baseUrl : env("AUTODM_BASE_URL");
        HttpClient http = b.httpClient != null ? b.httpClient
                : HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).followRedirects(HttpClient.Redirect.NEVER).build();
        Transport transport = new Transport(apiKey, baseUrl != null ? baseUrl : DEFAULT_BASE_URL, b.timeout, b.maxRetries,
                b.headers, http, b.sleep);
        this.automations = new Automations(transport);
        this.templates = new Templates(transport);
        this.whatsapp = new WhatsApp(transport);
        this.webhooks = new Webhooks(b.webhookSecret != null ? b.webhookSecret : env("AUTODM_WEBHOOK_SECRET"));
    }

    /** A builder; every setting is optional. */
    public static Builder builder() {
        return new Builder();
    }

    /** {@code /automations} */
    public Automations automations() {
        return automations;
    }

    /** {@code /templates} */
    public Templates templates() {
        return templates;
    }

    /** {@code /whatsapp/*} */
    public WhatsApp whatsapp() {
        return whatsapp;
    }

    /** Webhook verification with this client's secret. */
    public Webhooks webhooks() {
        return webhooks;
    }

    private static String env(String name) {
        String value = System.getenv(name);
        return value == null || value.trim().isEmpty() ? null : value.trim();
    }

    /** Builds an {@link AutoDM}. */
    public static final class Builder {
        private String apiKey;
        private String baseUrl;
        private Duration timeout = Duration.ofSeconds(60);
        private int maxRetries = 2;
        private String webhookSecret;
        private HttpClient httpClient;
        private final Map<String, String> headers = new LinkedHashMap<>();
        private Consumer<Duration> sleep = d -> {
            try {
                Thread.sleep(d.toMillis());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        };

        private Builder() {}

        /** API key from Developer settings. Defaults to AUTODM_API_KEY. */
        public Builder apiKey(String value) { this.apiKey = value; return this; }

        /** Defaults to AUTODM_BASE_URL, then {@link #DEFAULT_BASE_URL}. */
        public Builder baseUrl(String value) { this.baseUrl = value; return this; }

        /** Timeout for each attempt. Default 60 seconds. */
        public Builder timeout(Duration value) { this.timeout = value; return this; }

        /** Retries for connection errors, timeouts, 408, 429 and 5xx. Default 2. */
        public Builder maxRetries(int value) { this.maxRetries = value; return this; }

        /** The whsec_ secret for {@link AutoDM#webhooks()}. Defaults to AUTODM_WEBHOOK_SECRET. */
        public Builder webhookSecret(String value) { this.webhookSecret = value; return this; }

        /** Your own {@link HttpClient}, for proxies or custom TLS. */
        public Builder httpClient(HttpClient value) { this.httpClient = value; return this; }

        /** A header sent with every request. */
        public Builder header(String name, String value) { this.headers.put(name, value); return this; }

        Builder sleep(Consumer<Duration> value) { this.sleep = value; return this; }

        /** Builds the client. Throws when no API key is set. */
        public AutoDM build() {
            return new AutoDM(this);
        }
    }
}

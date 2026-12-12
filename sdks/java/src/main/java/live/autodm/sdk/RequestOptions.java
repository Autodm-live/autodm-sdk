package live.autodm.sdk;

import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;

/** Per-request overrides. */
public final class RequestOptions {
    final Duration timeout;
    final Integer maxRetries;
    final Map<String, String> headers;

    private RequestOptions(Duration timeout, Integer maxRetries, Map<String, String> headers) {
        this.timeout = timeout;
        this.maxRetries = maxRetries;
        this.headers = headers;
    }

    /** No overrides. */
    public static RequestOptions none() {
        return new RequestOptions(null, null, Map.of());
    }

    /** With a different timeout. */
    public RequestOptions timeout(Duration value) {
        return new RequestOptions(value, maxRetries, headers);
    }

    /** With a different retry count. */
    public RequestOptions maxRetries(int value) {
        return new RequestOptions(timeout, value, headers);
    }

    /** With an extra header. */
    public RequestOptions header(String name, String value) {
        Map<String, String> next = new LinkedHashMap<>(headers);
        next.put(name, value);
        return new RequestOptions(timeout, maxRetries, next);
    }
}

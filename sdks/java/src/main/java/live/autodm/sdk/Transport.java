package live.autodm.sdk;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JavaType;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.StringJoiner;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Consumer;
import org.openapitools.jackson.nullable.JsonNullableModule;

final class Transport {
    static final ObjectMapper MAPPER = new ObjectMapper()
            .registerModule(new JavaTimeModule())
            .registerModule(new JsonNullableModule())
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
            // Leave out fields you never set; keep an explicit null (JsonNullable.of(null)) so PATCH can clear a field.
            .setSerializationInclusion(JsonInclude.Include.NON_ABSENT);

    private static final Set<Integer> RETRYABLE = Set.of(408, 429, 500, 502, 503, 504);
    private static final Duration MAX_RETRY_AFTER = Duration.ofSeconds(60);

    private final String apiKey;
    private final String baseUrl;
    private final Duration timeout;
    private final int maxRetries;
    private final Map<String, String> defaultHeaders;
    private final HttpClient http;
    private final Consumer<Duration> sleep;

    Transport(String apiKey, String baseUrl, Duration timeout, int maxRetries, Map<String, String> defaultHeaders,
              HttpClient http, Consumer<Duration> sleep) {
        this.apiKey = apiKey;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
        this.timeout = timeout;
        this.maxRetries = maxRetries;
        this.defaultHeaders = Map.copyOf(defaultHeaders);
        this.http = http;
        this.sleep = sleep;
    }

    <T> T request(String method, String path, Map<String, String> query, Object body, boolean idempotent,
                  RequestOptions options, JavaType type) {
        RequestOptions opts = options == null ? RequestOptions.none() : options;
        int retries = opts.maxRetries != null ? opts.maxRetries : maxRetries;
        Duration attemptTimeout = opts.timeout != null ? opts.timeout : timeout;
        String url = baseUrl + path + queryString(query);
        byte[] payload = body == null ? null : write(body);

        for (int attempt = 0; ; attempt++) {
            HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url))
                    .timeout(attemptTimeout)
                    .header("Accept", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .header("User-Agent", "autodm-sdk-java/" + Version.VERSION)
                    .header("X-AutoDM-SDK", "java/" + Version.VERSION)
                    .header("X-AutoDM-Retry-Count", Integer.toString(attempt))
                    .method(method, payload == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofByteArray(payload));
            if (payload != null) {
                builder.header("Content-Type", "application/json");
            }
            defaultHeaders.forEach(builder::setHeader);
            opts.headers.forEach(builder::setHeader);

            HttpResponse<String> response;
            try {
                response = http.send(builder.build(), HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            } catch (HttpTimeoutException e) {
                if (idempotent && attempt < retries) {
                    sleep.accept(backoff(attempt));
                    continue;
                }
                throw new ApiTimeoutException("The request timed out after " + attemptTimeout + ".", e);
            } catch (IOException e) {
                if (idempotent && attempt < retries) {
                    sleep.accept(backoff(attempt));
                    continue;
                }
                throw new ApiConnectionException("Could not connect to the AutoDM API.", e);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new ApiConnectionException("The request was interrupted.", e);
            }

            int status = response.statusCode();
            String text = response.body() == null ? "" : response.body();
            if (status >= 200 && status < 300) {
                return read(text, type);
            }
            boolean retryable = RETRYABLE.contains(status) && (idempotent || status == 429);
            if (retryable && attempt < retries) {
                Optional<Duration> after = ApiException.retryAfter(response.headers());
                Duration fallback = backoff(attempt);
                sleep.accept(after.filter(d -> d.compareTo(MAX_RETRY_AFTER) <= 0).orElse(fallback));
                continue;
            }
            JsonNode json = null;
            if (response.headers().firstValue("Content-Type").orElse("").contains("json") && !text.isBlank()) {
                try {
                    json = MAPPER.readTree(text);
                } catch (JsonProcessingException ignored) {
                    json = null;
                }
            }
            throw ApiException.of(status, json, text, response.headers());
        }
    }

    private static <T> T read(String text, JavaType type) {
        if (text.isBlank()) {
            return null;
        }
        try {
            return MAPPER.readValue(text, type);
        } catch (JsonProcessingException e) {
            throw new ApiResponseValidationException(type.getRawClass().getSimpleName(), text, e);
        }
    }

    private static byte[] write(Object body) {
        try {
            return MAPPER.writeValueAsBytes(body);
        } catch (JsonProcessingException e) {
            throw new AutoDMException("Could not encode the request body: " + e.getOriginalMessage(), e);
        }
    }

    private static String queryString(Map<String, String> query) {
        if (query == null || query.isEmpty()) {
            return "";
        }
        StringJoiner joiner = new StringJoiner("&", "?", "");
        query.forEach((k, v) -> {
            if (v != null) {
                joiner.add(encode(k) + "=" + encode(v));
            }
        });
        return joiner.length() == 1 ? "" : joiner.toString();
    }

    static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    private static Duration backoff(int attempt) {
        double base = Math.min(0.5 * Math.pow(2, attempt), 8.0);
        return Duration.ofMillis((long) (base * (0.75 + ThreadLocalRandom.current().nextDouble() * 0.25) * 1000));
    }
}

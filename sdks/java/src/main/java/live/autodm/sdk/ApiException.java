package live.autodm.sdk;

import com.fasterxml.jackson.databind.JsonNode;
import java.net.http.HttpHeaders;
import java.time.Duration;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.OptionalLong;

/** The API answered with a status outside 2xx. Subclasses name the common statuses. */
public class ApiException extends AutoDMException {
    private static final long serialVersionUID = 1L;

    private final int status;
    private final transient JsonNode body;
    private final String rawBody;
    private final transient HttpHeaders headers;

    public ApiException(int status, JsonNode body, String rawBody, HttpHeaders headers) {
        super(messageFrom(status, body, rawBody));
        this.status = status;
        this.body = body;
        this.rawBody = rawBody;
        this.headers = headers;
    }

    /** HTTP status code. */
    public int status() {
        return status;
    }

    /** The body as JSON, when it was JSON. */
    public Optional<JsonNode> body() {
        return Optional.ofNullable(body);
    }

    /** The body as received. */
    public String rawBody() {
        return rawBody;
    }

    /** Response headers. */
    public HttpHeaders headers() {
        return headers;
    }

    /** RateLimit-Limit. */
    public OptionalLong rateLimitLimit() {
        return longHeader("RateLimit-Limit");
    }

    /** RateLimit-Remaining. */
    public OptionalLong rateLimitRemaining() {
        return longHeader("RateLimit-Remaining");
    }

    /** RateLimit-Reset, in seconds. */
    public OptionalLong rateLimitReset() {
        return longHeader("RateLimit-Reset");
    }

    /** How long the API asked you to wait, from Retry-After. */
    public Optional<Duration> retryAfter() {
        return retryAfter(headers);
    }

    private OptionalLong longHeader(String name) {
        Optional<String> raw = headers.firstValue(name);
        if (raw.isEmpty()) {
            return OptionalLong.empty();
        }
        try {
            return OptionalLong.of((long) Double.parseDouble(raw.get().trim()));
        } catch (NumberFormatException e) {
            return OptionalLong.empty();
        }
    }

    static Optional<Duration> retryAfter(HttpHeaders headers) {
        Optional<String> raw = headers.firstValue("Retry-After").map(String::trim).filter(v -> !v.isEmpty());
        if (raw.isEmpty()) {
            return Optional.empty();
        }
        try {
            return Optional.of(Duration.ofMillis((long) (Math.max(0, Double.parseDouble(raw.get())) * 1000)));
        } catch (NumberFormatException ignored) {
            // an HTTP date
        }
        try {
            ZonedDateTime when = ZonedDateTime.parse(raw.get(), DateTimeFormatter.RFC_1123_DATE_TIME);
            Duration wait = Duration.between(ZonedDateTime.now(when.getZone()), when);
            return Optional.of(wait.isNegative() ? Duration.ZERO : wait);
        } catch (RuntimeException e) {
            return Optional.empty();
        }
    }

    static String messageFrom(int status, JsonNode body, String raw) {
        JsonNode message = body == null ? null : body.get("message");
        if (message != null && message.isArray()) {
            List<String> parts = new ArrayList<>();
            message.forEach(m -> parts.add(m.isTextual() ? m.asText() : m.toString()));
            return status + ": " + String.join("; ", parts);
        }
        if (message != null && message.isTextual()) {
            return status + ": " + message.asText();
        }
        if (body == null && raw != null && !raw.isEmpty()) {
            return status + ": " + (raw.length() > 500 ? raw.substring(0, 500) : raw);
        }
        return status + ": request failed";
    }

    static ApiException of(int status, JsonNode body, String raw, HttpHeaders headers) {
        switch (status) {
            case 400: return new BadRequestException(status, body, raw, headers);
            case 401: return new AuthenticationException(status, body, raw, headers);
            case 403: return new PermissionDeniedException(status, body, raw, headers);
            case 404: return new NotFoundException(status, body, raw, headers);
            case 409: return new ConflictException(status, body, raw, headers);
            case 422: return new UnprocessableEntityException(status, body, raw, headers);
            case 429: return new RateLimitException(status, body, raw, headers);
            default:
                return status >= 500 ? new InternalServerException(status, body, raw, headers) : new ApiException(status, body, raw, headers);
        }
    }
}

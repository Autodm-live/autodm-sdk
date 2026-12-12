package live.autodm.sdk;

import com.fasterxml.jackson.databind.JsonNode;
import java.net.http.HttpHeaders;

/** See {@link ApiException}. */
public final class AuthenticationException extends ApiException {
    private static final long serialVersionUID = 1L;

    public AuthenticationException(int status, JsonNode body, String raw, HttpHeaders headers) {
        super(status, body, raw, headers);
    }
}

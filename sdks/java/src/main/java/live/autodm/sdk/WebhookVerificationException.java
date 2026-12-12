package live.autodm.sdk;

/** A webhook delivery failed verification. {@link #reason()} is the shared code. */
public final class WebhookVerificationException extends AutoDMException {
    private static final long serialVersionUID = 1L;

    public static final String MALFORMED_HEADER = "malformed_header";
    public static final String NO_MATCHING_SIGNATURE = "no_matching_signature";
    public static final String TIMESTAMP_OUTSIDE_TOLERANCE = "timestamp_outside_tolerance";
    public static final String INVALID_PAYLOAD = "invalid_payload";

    private final String reason;

    public WebhookVerificationException(String reason, String message) {
        super(message);
        this.reason = reason;
    }

    /** One of the constants on this class. */
    public String reason() {
        return reason;
    }
}

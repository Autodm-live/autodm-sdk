package live.autodm.sdk;

/** The API answered 2xx, but the body does not match this SDK's models. */
public final class ApiResponseValidationException extends AutoDMException {
    private static final long serialVersionUID = 1L;
    private final String rawBody;

    public ApiResponseValidationException(String model, String rawBody, Throwable cause) {
        super("The response does not match " + model + ": " + cause.getMessage(), cause);
        this.rawBody = rawBody;
    }

    /** The body as received. */
    public String rawBody() {
        return rawBody;
    }
}

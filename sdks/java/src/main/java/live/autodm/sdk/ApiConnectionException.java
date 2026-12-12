package live.autodm.sdk;

/** The request never got a response. */
public class ApiConnectionException extends AutoDMException {
    private static final long serialVersionUID = 1L;

    public ApiConnectionException(String message, Throwable cause) {
        super(message, cause);
    }
}

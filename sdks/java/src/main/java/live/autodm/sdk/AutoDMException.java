package live.autodm.sdk;

/** Base class for every exception the SDK throws. Unchecked. */
public class AutoDMException extends RuntimeException {
    private static final long serialVersionUID = 1L;

    public AutoDMException(String message) {
        super(message);
    }

    public AutoDMException(String message, Throwable cause) {
        super(message, cause);
    }
}

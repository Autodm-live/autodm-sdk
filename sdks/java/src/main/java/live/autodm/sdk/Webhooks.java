package live.autodm.sdk;

import com.fasterxml.jackson.databind.JsonNode;
import java.nio.charset.StandardCharsets;
import java.security.InvalidKeyException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/** Verifies webhook deliveries. */
public final class Webhooks {
    public static final String SIGNATURE_HEADER = "AutoDM-Signature";
    public static final String EVENT_HEADER = "AutoDM-Event";
    public static final String DELIVERY_HEADER = "AutoDM-Delivery";
    public static final long DEFAULT_TOLERANCE_SECONDS = 300;
    private static final Pattern HEX_SHA256 = Pattern.compile("[0-9a-f]{64}");

    private final String secret;

    Webhooks(String secret) {
        this.secret = secret;
    }

    /** Verifies a delivery with the client's secret. {@code headers} is any header map; names match ignoring case. */
    public WebhookEvent verify(byte[] payload, Map<String, ? extends Iterable<String>> headers) {
        if (secret == null || secret.isEmpty()) {
            throw new IllegalStateException("Set webhookSecret on the client, or AUTODM_WEBHOOK_SECRET.");
        }
        return verify(payload, signatureFrom(headers), secret, DEFAULT_TOLERANCE_SECONDS, Instant.now().getEpochSecond());
    }

    /**
     * Checks the AutoDM-Signature header against the raw request body and returns the event.
     * Pass the body exactly as received: re-encoding the JSON changes the bytes and fails the check.
     */
    public static WebhookEvent verify(byte[] payload, String signature, String secret, long toleranceSeconds, long now) {
        if (secret == null || secret.isEmpty()) {
            throw new IllegalArgumentException("A webhook secret is required.");
        }
        long timestamp = -1;
        List<String> candidates = new ArrayList<>();
        for (String part : (signature == null ? "" : signature).split(",")) {
            int eq = part.indexOf('=');
            if (eq < 1) {
                continue;
            }
            String key = part.substring(0, eq).trim();
            String value = part.substring(eq + 1).trim();
            if (key.equals("t")) {
                timestamp = value.matches("\\d{1,18}") ? Long.parseLong(value) : -1;
            } else if (key.equals("v1")) {
                candidates.add(value);
            }
        }
        if (timestamp < 0 || candidates.isEmpty()) {
            throw new WebhookVerificationException(WebhookVerificationException.MALFORMED_HEADER, "The AutoDM-Signature header is missing or malformed.");
        }

        byte[] expected = hmac(secret, timestamp, payload);
        boolean matched = false;
        for (String candidate : candidates) {
            if (HEX_SHA256.matcher(candidate).matches() && MessageDigest.isEqual(expected, hex(candidate))) {
                matched = true;
            }
        }
        if (!matched) {
            throw new WebhookVerificationException(WebhookVerificationException.NO_MATCHING_SIGNATURE, "No signature matches the payload and secret.");
        }
        if (Math.abs(now - timestamp) > toleranceSeconds) {
            throw new WebhookVerificationException(WebhookVerificationException.TIMESTAMP_OUTSIDE_TOLERANCE,
                    "The signature timestamp is more than " + toleranceSeconds + " seconds from now.");
        }

        JsonNode root;
        try {
            root = Transport.MAPPER.readTree(new String(payload, StandardCharsets.UTF_8));
        } catch (Exception e) {
            root = null;
        }
        if (root == null || !root.isObject()) {
            throw new WebhookVerificationException(WebhookVerificationException.INVALID_PAYLOAD, "The signed payload is not a JSON object.");
        }
        String type = root.path("type").asText("");
        return new WebhookEvent(root.path("id").asText(""), type, root.path("createdAt").asText(""),
                root.path("test").asBoolean(false), root.path("data"), typed(type, root));
    }

    private static Object typed(String type, JsonNode root) {
        StringBuilder name = new StringBuilder("live.autodm.sdk.model.");
        for (String part : type.split("[._]")) {
            if (part.isEmpty()) {
                return null;
            }
            name.append(part.equals("whatsapp") ? "WhatsApp" : part.substring(0, 1).toUpperCase(Locale.ROOT) + part.substring(1));
        }
        try {
            Class<?> model = Class.forName(name.append("Event").toString());
            return Transport.MAPPER.treeToValue(root, model);
        } catch (ClassNotFoundException | com.fasterxml.jackson.core.JsonProcessingException | IllegalArgumentException e) {
            return null;
        }
    }

    private static byte[] hmac(String secret, long timestamp, byte[] payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            mac.update((timestamp + ".").getBytes(StandardCharsets.UTF_8));
            return mac.doFinal(payload);
        } catch (NoSuchAlgorithmException | InvalidKeyException e) {
            throw new IllegalStateException(e);
        }
    }

    private static byte[] hex(String value) {
        byte[] out = new byte[value.length() / 2];
        for (int i = 0; i < out.length; i++) {
            out[i] = (byte) Integer.parseInt(value.substring(i * 2, i * 2 + 2), 16);
        }
        return out;
    }

    static String signatureFrom(Map<String, ? extends Iterable<String>> headers) {
        for (Map.Entry<String, ? extends Iterable<String>> entry : headers.entrySet()) {
            if (entry.getKey() != null && entry.getKey().equalsIgnoreCase(SIGNATURE_HEADER)) {
                for (String value : entry.getValue()) {
                    return value;
                }
            }
        }
        return null;
    }
}

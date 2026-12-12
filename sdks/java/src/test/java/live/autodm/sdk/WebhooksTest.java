package live.autodm.sdk;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import live.autodm.sdk.model.ContactCreatedEvent;
import live.autodm.sdk.model.ShopOrderRefundedEvent;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestFactory;

class WebhooksTest {
    static String sign(String body, long t, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] digest = mac.doFinal((t + "." + body).getBytes(StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder();
        for (byte b : digest) {
            hex.append(String.format("%02x", b));
        }
        return "t=" + t + ",v1=" + hex;
    }

    @TestFactory
    List<DynamicTest> sharedSignatureVectors() throws Exception {
        JsonNode file = Transport.MAPPER.readTree(FakeApi.read("fixtures", "webhooks", "signatures.json"));
        List<DynamicTest> tests = new ArrayList<>();
        for (JsonNode c : file.get("cases")) {
            tests.add(DynamicTest.dynamicTest(c.get("name").asText(), () -> {
                byte[] payload = c.get("payload").asText().getBytes(StandardCharsets.UTF_8);
                if (c.get("expect").isTextual()) {
                    WebhookEvent event = Webhooks.verify(payload, c.get("header").asText(), file.get("secret").asText(),
                            file.get("toleranceSeconds").asLong(), c.get("now").asLong());
                    JsonNode expected = Transport.MAPPER.readTree(c.get("payload").asText());
                    assertEquals(expected.get("id").asText(), event.id());
                    assertEquals(expected.get("type").asText(), event.type());
                } else {
                    WebhookVerificationException e = assertThrows(WebhookVerificationException.class, () -> Webhooks.verify(payload,
                            c.get("header").asText(), file.get("secret").asText(), file.get("toleranceSeconds").asLong(), c.get("now").asLong()));
                    assertEquals(c.get("expect").get("error").asText(), e.reason());
                }
            }));
        }
        return tests;
    }

    @TestFactory
    List<DynamicTest> everyEventFixtureBecomesItsModel() throws Exception {
        List<DynamicTest> tests = new ArrayList<>();
        for (JsonNode type : Transport.MAPPER.readTree(FakeApi.read("fixtures", "webhooks", "events", "index.json"))) {
            tests.add(DynamicTest.dynamicTest(type.asText(), () -> {
                String body = Transport.MAPPER.readTree(FakeApi.read("fixtures", "webhooks", "events", type.asText() + ".json")).toString();
                long now = Instant.now().getEpochSecond();
                WebhookEvent event = Webhooks.verify(body.getBytes(StandardCharsets.UTF_8), sign(body, now, "whsec_fixture"), "whsec_fixture", 300, now);
                assertTrue(event.typed().isPresent(), "no model for " + type.asText());
                assertEquals(type.asText(), event.type());
                assertTrue(event.id().startsWith("evt_"));
            }));
        }
        return tests;
    }

    @Test
    void typedDataIsReadable() throws Exception {
        String body = Transport.MAPPER.readTree(FakeApi.read("fixtures", "webhooks", "events", "shop.order.refunded.json")).toString();
        long now = Instant.now().getEpochSecond();
        WebhookEvent event = Webhooks.verify(body.getBytes(StandardCharsets.UTF_8), sign(body, now, "s"), "s", 300, now);
        ShopOrderRefundedEvent refunded = event.as(ShopOrderRefundedEvent.class).orElseThrow();
        assertTrue(refunded.getData().getAmountMinor() > 0);
        assertEquals("INR", refunded.getData().getOrder().getCurrency());
        assertFalse(event.as(ContactCreatedEvent.class).isPresent());
    }

    @Test
    void unknownTypeIsGeneric() throws Exception {
        String body = "{\"id\":\"evt_1\",\"type\":\"brand.new\",\"createdAt\":\"2026-12-12T00:00:00Z\",\"test\":true,\"data\":{\"x\":1}}";
        long now = Instant.now().getEpochSecond();
        WebhookEvent event = Webhooks.verify(body.getBytes(StandardCharsets.UTF_8), sign(body, now, "s"), "s", 300, now);
        assertTrue(event.typed().isEmpty());
        assertEquals(1, event.data().get("x").asInt());
        assertTrue(event.isTest());
        assertEquals("2026-12-12T00:00:00Z", event.createdAt());
    }

    @Test
    void invalidPayloadsAndSecrets() throws Exception {
        long now = Instant.now().getEpochSecond();
        for (String body : new String[] {"[1]", "\"x\"", "", "{nope"}) {
            WebhookVerificationException e = assertThrows(WebhookVerificationException.class,
                    () -> Webhooks.verify(body.getBytes(StandardCharsets.UTF_8), sign(body, now, "s"), "s", 300, now));
            assertEquals(WebhookVerificationException.INVALID_PAYLOAD, e.reason());
        }
        assertThrows(IllegalArgumentException.class, () -> Webhooks.verify(new byte[0], "t=1,v1=00", "", 300, 1));
        WebhookVerificationException e = assertThrows(WebhookVerificationException.class,
                () -> Webhooks.verify(new byte[0], "t=9999999999999999999999,v1=" + "0".repeat(64), "s", 300, 1));
        assertEquals(WebhookVerificationException.MALFORMED_HEADER, e.reason());
        assertThrows(WebhookVerificationException.class, () -> Webhooks.verify(new byte[0], null, "s", 300, 1));
    }

    @Test
    void clientReadsAnyHeaderMap() throws Exception {
        String body = FakeApi.read("fixtures", "webhooks", "events", "contact.created.json");
        String compact = Transport.MAPPER.readTree(body).toString();
        AutoDM client = AutoDM.builder().apiKey("k").webhookSecret("s").build();
        Map<String, List<String>> headers = Map.of("autodm-signature", List.of(sign(compact, Instant.now().getEpochSecond(), "s")));
        assertTrue(client.webhooks().verify(compact.getBytes(StandardCharsets.UTF_8), headers).as(ContactCreatedEvent.class).isPresent());
        AutoDM noSecret = AutoDM.builder().apiKey("k").webhookSecret("").build();
        assertThrows(IllegalStateException.class, () -> noSecret.webhooks().verify(new byte[0], Map.of()));
    }
}

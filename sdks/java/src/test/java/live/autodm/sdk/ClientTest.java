package live.autodm.sdk;

import static live.autodm.sdk.FakeApi.AUTOMATION;
import static live.autodm.sdk.FakeApi.json;
import static live.autodm.sdk.FakeApi.page;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import java.time.Duration;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import live.autodm.sdk.model.Automation;
import live.autodm.sdk.model.AutomationCreate;
import live.autodm.sdk.model.TemplateCreate;
import live.autodm.sdk.model.WhatsAppContactUpdate;
import live.autodm.sdk.model.WhatsAppMessageSend;
import org.junit.jupiter.api.Test;

class ClientTest {
    private static JsonNode body(FakeApi.Call call) throws Exception {
        return Transport.MAPPER.readTree(call.body);
    }

    @Test
    void requestShape() throws Exception {
        try (FakeApi api = FakeApi.sequence(page("automations", "[]", 1, 1))) {
            AutoDM c = api.client(AutoDM.builder().header("X-Team", "growth"));
            c.automations().list(ListParams.defaults().page(2).limit(50), RequestOptions.none().header("X-Trace", "1"));
            FakeApi.Call call = api.calls.get(0);
            assertEquals("/public/v1/automations", call.rawPath);
            assertEquals("page=2&limit=50", call.rawQuery);
            assertEquals("Bearer adpk_test", call.header("Authorization"));
            assertEquals("java/" + Version.VERSION, call.header("X-AutoDM-SDK"));
            assertEquals("autodm-sdk-java/" + Version.VERSION, call.header("User-Agent"));
            assertEquals("growth", call.header("X-Team"));
            assertEquals("1", call.header("X-Trace"));
            assertNull(call.header("Content-Type"));
        }
    }

    @Test
    void pathEscapingAndNullableBodies() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(200, "{}"))) {
            AutoDM c = api.client();
            c.whatsapp().contacts().update("a/b c", new WhatsAppContactUpdate().name("Jane"));
            FakeApi.Call call = api.calls.get(0);
            assertEquals("PATCH", call.method);
            assertEquals("/public/v1/whatsapp/contacts/a%2Fb%20c", call.rawPath);
            assertEquals("Jane", body(call).get("name").asText());
            assertEquals("application/json", call.header("Content-Type"));

            c.whatsapp().contacts().update("c1", new WhatsAppContactUpdate().name(null));
            JsonNode cleared = body(api.calls.get(1));
            assertTrue(cleared.has("name") && cleared.get("name").isNull(), cleared.toString());
            assertFalse(cleared.has("tags"), "unset lists must not be sent: " + cleared);
            assertEquals(1, cleared.size(), cleared.toString());
        }
    }

    @Test
    void missingKey() {
        if (System.getenv("AUTODM_API_KEY") == null) {
            AutoDMException e = assertThrows(AutoDMException.class, () -> AutoDM.builder().build());
            assertTrue(e.getMessage().contains("AUTODM_API_KEY"));
        }
    }

    @Test
    void errorMapping() throws Exception {
        Map<Integer, Class<? extends ApiException>> cases = Map.of(
                400, BadRequestException.class, 401, AuthenticationException.class, 403, PermissionDeniedException.class,
                404, NotFoundException.class, 409, ConflictException.class, 422, UnprocessableEntityException.class,
                500, InternalServerException.class, 418, ApiException.class);
        for (Map.Entry<Integer, Class<? extends ApiException>> e : cases.entrySet()) {
            try (FakeApi api = FakeApi.sequence(json(e.getKey(), "{\"message\":[\"name is required\",\"bad id\"]}"))) {
                ApiException err = assertThrows(ApiException.class, () -> api.client(AutoDM.builder().maxRetries(0)).automations().retrieve("x"));
                assertSame(e.getValue(), err.getClass());
                assertEquals(e.getKey(), err.status());
                assertEquals(e.getKey() + ": name is required; bad id", err.getMessage());
                assertTrue(err.body().isPresent());
            }
        }
    }

    @Test
    void errorBodies() throws Exception {
        Object[][] cases = {
            {new FakeApi.Reply(418, "teapot").header("Content-Type", "text/plain"), "418: teapot"},
            {new FakeApi.Reply(418, null), "418: request failed"},
            {json(418, "{\"message\":\"plain\"}"), "418: plain"},
            {json(418, "{oops"), "418: {oops"},
        };
        for (Object[] c : cases) {
            try (FakeApi api = FakeApi.sequence((FakeApi.Reply) c[0])) {
                ApiException err = assertThrows(ApiException.class, () -> api.client().templates().list(ListParams.defaults()));
                assertEquals(c[1], err.getMessage());
            }
        }
    }

    @Test
    void rateLimitDetails() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(429, "{\"message\":\"Too many\"}").header("Retry-After", "42")
                .header("RateLimit-Remaining", "0").header("RateLimit-Limit", "60").header("RateLimit-Reset", "x"))) {
            RateLimitException e = assertThrows(RateLimitException.class, () -> api.client(AutoDM.builder().maxRetries(0)).automations().list(ListParams.defaults()));
            assertEquals(Duration.ofSeconds(42), e.retryAfter().orElseThrow());
            assertEquals(60, e.rateLimitLimit().getAsLong());
            assertEquals(0, e.rateLimitRemaining().getAsLong());
            assertTrue(e.rateLimitReset().isEmpty());
        }
        String later = ZonedDateTime.now(ZoneOffset.UTC).plusSeconds(30).format(DateTimeFormatter.RFC_1123_DATE_TIME);
        try (FakeApi api = FakeApi.sequence(json(429, "{}").header("Retry-After", later))) {
            RateLimitException e = assertThrows(RateLimitException.class, () -> api.client(AutoDM.builder().maxRetries(0)).automations().list(ListParams.defaults()));
            assertTrue(e.retryAfter().orElseThrow().getSeconds() > 25);
        }
        try (FakeApi api = FakeApi.sequence(json(429, "{}").header("Retry-After", "soon"))) {
            RateLimitException e = assertThrows(RateLimitException.class, () -> api.client(AutoDM.builder().maxRetries(0)).automations().list(ListParams.defaults()));
            assertTrue(e.retryAfter().isEmpty());
        }
    }

    @Test
    void retriesGetOn503And429() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(503, "{}").header("Retry-After", "0"), json(429, "{}").header("Retry-After", "0"),
                json(200, "{\"accounts\":[]}"))) {
            assertTrue(api.client().whatsapp().accounts().isEmpty());
            List<String> counts = new ArrayList<>();
            api.calls.forEach(c -> counts.add(c.header("X-AutoDM-Retry-Count")));
            assertEquals(List.of("0", "1", "2"), counts);
        }
    }

    @Test
    void longRetryAfterFallsBackToBackoff() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(503, "{}").header("Retry-After", "3600"), json(200, "{\"accounts\":[]}"))) {
            List<Duration> waits = new ArrayList<>();
            AutoDM c = AutoDM.builder().apiKey("k").baseUrl(api.baseUrl()).sleep(waits::add).build();
            c.whatsapp().accounts();
            assertTrue(waits.get(0).toMillis() > 0 && waits.get(0).toMillis() <= 500, waits.toString());
        }
    }

    @Test
    void noRetryForNonIdempotentPost() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(500, "{}").header("Retry-After", "0"), json(201, AUTOMATION))) {
            assertThrows(InternalServerException.class, () -> api.client().automations().create(new AutomationCreate().name("x")));
            assertEquals(1, api.calls.size());
        }
        AutoDM down = AutoDM.builder().apiKey("k").baseUrl("http://127.0.0.1:1").sleep(d -> { }).build();
        ApiConnectionException e = assertThrows(ApiConnectionException.class, () -> down.templates().create(new TemplateCreate().name("x")));
        assertFalse(e instanceof ApiTimeoutException);
        assertThrows(ApiConnectionException.class, () -> down.whatsapp().accounts());
    }

    @Test
    void postRetriedOn429() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(429, "{}").header("Retry-After", "0"), json(201, AUTOMATION))) {
            Automation created = api.client().automations().create(new AutomationCreate().name("x"));
            assertEquals("Free guide", created.getName());
            assertNull(created.getAction());
            assertEquals(2, api.calls.size());
        }
    }

    @Test
    void idempotencyKeyAddedOnceAndKept() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(503, "{}").header("Retry-After", "0"), json(201, "{}"))) {
            api.client().whatsapp().messages().send(new WhatsAppMessageSend().accountId(UUID.randomUUID()).to("15551234567"));
            String first = body(api.calls.get(0)).get("idempotencyKey").asText();
            assertEquals(36, first.length());
            assertEquals(first, body(api.calls.get(1)).get("idempotencyKey").asText());
        }
        try (FakeApi api = FakeApi.sequence(json(201, "{}"))) {
            api.client().whatsapp().messages().send(new WhatsAppMessageSend().idempotencyKey("order-42"));
            assertEquals("order-42", body(api.calls.get(0)).get("idempotencyKey").asText());
        }
    }

    @Test
    void timeoutAndValidationErrors() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(200, "{}").delay(1500))) {
            AutoDM c = api.client(AutoDM.builder().timeout(Duration.ofMillis(100)).maxRetries(0));
            assertThrows(ApiTimeoutException.class, () -> c.automations().list(ListParams.defaults()));
        }
        try (FakeApi api = FakeApi.sequence(json(200, "{\"automations\":\"nope\"}"))) {
            ApiResponseValidationException e = assertThrows(ApiResponseValidationException.class,
                    () -> api.client().automations().list(ListParams.defaults()));
            assertTrue(e.rawBody().contains("nope"));
        }
        try (FakeApi api = FakeApi.sequence(json(200, "{}").delay(1500))) {
            AutoDM c = api.client();
            assertThrows(ApiTimeoutException.class, () -> c.automations().list(ListParams.defaults(), RequestOptions.none().timeout(Duration.ofMillis(100)).maxRetries(0)));
        }
    }

    @Test
    void listAllWalksPages() throws Exception {
        String two = "[" + AUTOMATION + "," + AUTOMATION + "]";
        try (FakeApi api = FakeApi.sequence(page("automations", two, 1, 2), page("automations", "[" + AUTOMATION + "]", 2, 2))) {
            int n = 0;
            for (Automation a : api.client().automations().listAll(ListParams.defaults().limit(2))) {
                n++;
            }
            assertEquals(3, n);
            assertEquals("limit=2&page=1", api.calls.get(0).rawQuery);
        }
        String tpl = "[{\"id\":\"5b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e\",\"name\":\"T\",\"format\":\"TEXT\",\"messages\":[]}]";
        try (FakeApi api = FakeApi.sequence(page("templates", tpl, 1, 1))) {
            assertEquals(1, count(api.client().templates().listAll(ListParams.defaults())));
        }
        try (FakeApi api = FakeApi.sequence(page("contacts", "[{},{}]", 1, 2), page("contacts", "[{}]", 2, 2))) {
            assertEquals(3, count(api.client().whatsapp().contacts().listAll("a", ListParams.defaults().with("tag", "lead"))));
            assertEquals(java.util.Set.of("tag=lead", "accountId=a", "page=1"), java.util.Set.of(api.calls.get(0).rawQuery.split("&")));
        }
        try (FakeApi api = FakeApi.sequence(page("messages", "[{}]", 3, 9), page("messages", "[]", 4, 9))) {
            assertEquals(1, count(api.client().whatsapp().messages().listAll(ListParams.defaults().page(3).with("status", "READ").with("x", null))));
        }
    }

    private static int count(Iterable<?> items) {
        int n = 0;
        java.util.Iterator<?> it = items.iterator();
        while (it.hasNext()) {
            it.next();
            n++;
        }
        assertThrows(java.util.NoSuchElementException.class, it::next);
        return n;
    }

    @Test
    void deleteAndPages() throws Exception {
        try (FakeApi api = FakeApi.sequence(json(200, "{\"deleted\":true}"))) {
            assertTrue(api.client().whatsapp().contacts().delete("c1"));
        }
        try (FakeApi api = FakeApi.sequence(new FakeApi.Reply(204, null))) {
            assertFalse(api.client().whatsapp().contacts().delete("c1"));
        }
        try (FakeApi api = FakeApi.sequence(page("contacts", "[{}]", 1, 1))) {
            Page<?> p = api.client().whatsapp().contacts().list("a", ListParams.defaults());
            assertEquals(3, p.total());
            assertEquals(2, p.limit());
            assertEquals(1, p.items().size());
        }
    }
}

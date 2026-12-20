package live.autodm.sdk;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.Map;
import java.util.TreeSet;
import live.autodm.sdk.model.AutomationCreate;
import live.autodm.sdk.model.TemplateCreate;
import live.autodm.sdk.model.WhatsAppContactCreate;
import live.autodm.sdk.model.WhatsAppContactUpdate;
import live.autodm.sdk.model.WhatsAppMessageSend;
import org.junit.jupiter.api.Test;

class CoverageTest {
    @Test
    void everyOperationInTheSpecHasAMethod() throws Exception {
        JsonNode spec = Transport.MAPPER.readTree(FakeApi.read("spec", "openapi.json"));
        TreeSet<String> expected = new TreeSet<>();
        for (Iterator<Map.Entry<String, JsonNode>> paths = spec.get("paths").fields(); paths.hasNext(); ) {
            Map.Entry<String, JsonNode> path = paths.next();
            for (Iterator<Map.Entry<String, JsonNode>> ops = path.getValue().fields(); ops.hasNext(); ) {
                Map.Entry<String, JsonNode> op = ops.next();
                if (!op.getValue().get("operationId").asText().equals("getOpenApi")) {
                    expected.add(op.getKey().toUpperCase() + " " + path.getKey());
                }
            }
        }
        try (FakeApi api = new FakeApi(call -> {
            ObjectNode body = (ObjectNode) readQuietly(FakeApi.AUTOMATION);
            body.put("format", "TEXT").put("total", 0).put("page", 1).put("limit", 25).put("totalPages", 1);
            body.putArray("messages");
            for (String key : new String[] {"accounts", "templates", "flows", "contacts", "automations"}) {
                if (call.rawPath.endsWith("/" + key)) {
                    body.putArray(key);
                }
            }
            if (call.rawPath.contains("/whatsapp/messages")) {
                body.put("status", "ACCEPTED");
            }
            return FakeApi.json(200, body.toString());
        })) {
            AutoDM c = api.client();
            String id = "{id}";
            c.automations().list(ListParams.defaults());
            c.automations().create(new AutomationCreate());
            c.automations().retrieve(id);
            c.automations().pause(id);
            c.automations().resume(id);
            c.automations().stats(id);
            c.templates().list(ListParams.defaults());
            c.templates().create(new TemplateCreate());
            c.templates().retrieve(id);
            c.whatsapp().accounts();
            c.whatsapp().templates("a");
            c.whatsapp().flows("a");
            c.whatsapp().contacts().list("a", ListParams.defaults());
            c.whatsapp().contacts().create(new WhatsAppContactCreate());
            c.whatsapp().contacts().retrieve(id);
            c.whatsapp().contacts().update(id, new WhatsAppContactUpdate());
            c.whatsapp().contacts().delete(id);
            c.whatsapp().messages().send(new WhatsAppMessageSend());
            c.whatsapp().messages().list(ListParams.defaults());
            c.whatsapp().messages().retrieve(id);

            TreeSet<String> called = new TreeSet<>();
            api.calls.forEach(call -> called.add(call.method + " "
                    + URLDecoder.decode(call.rawPath, StandardCharsets.UTF_8).substring("/public/v1".length())));
            assertEquals(expected, called);
        }
    }

    private static JsonNode readQuietly(String json) {
        try {
            return Transport.MAPPER.readTree(json);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}

package live.autodm.sdk;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

final class FakeApi implements AutoCloseable {
    static final String AUTOMATION = "{\"id\":\"5b1d2c3e-4f5a-4b6c-8d7e-9f0a1b2c3d4e\",\"name\":\"Free guide\",\"platform\":\"INSTAGRAM\",\"status\":\"ACTIVE\",\"triggerCount\":3,\"sentCount\":3,\"failCount\":0,\"trigger\":{\"type\":\"COMMENT\"},\"action\":null}";

    static final class Reply {
        final int status;
        final String body;
        final Map<String, String> headers = new LinkedHashMap<>();
        long delayMillis;

        Reply(int status, String body) {
            this.status = status;
            this.body = body;
        }

        Reply header(String name, String value) {
            headers.put(name, value);
            return this;
        }

        Reply delay(long millis) {
            this.delayMillis = millis;
            return this;
        }
    }

    static final class Call {
        final String method;
        final String rawPath;
        final String rawQuery;
        final Map<String, List<String>> headers;
        final String body;

        Call(String method, String rawPath, String rawQuery, Map<String, List<String>> headers, String body) {
            this.method = method;
            this.rawPath = rawPath;
            this.rawQuery = rawQuery;
            this.headers = headers;
            this.body = body;
        }

        String header(String name) {
            for (Map.Entry<String, List<String>> e : headers.entrySet()) {
                if (e.getKey().equalsIgnoreCase(name)) {
                    return e.getValue().get(0);
                }
            }
            return null;
        }
    }

    final List<Call> calls = Collections.synchronizedList(new ArrayList<>());
    private final HttpServer server;

    FakeApi(Function<Call, Reply> handler) throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            Call call = new Call(exchange.getRequestMethod(), exchange.getRequestURI().getRawPath(),
                    exchange.getRequestURI().getRawQuery(), new LinkedHashMap<>(exchange.getRequestHeaders()), body);
            calls.add(call);
            Reply reply = handler.apply(call);
            try {
                if (reply.delayMillis > 0) {
                    Thread.sleep(reply.delayMillis);
                }
                reply.headers.forEach((k, v) -> exchange.getResponseHeaders().add(k, v));
                byte[] bytes = reply.body == null ? new byte[0] : reply.body.getBytes(StandardCharsets.UTF_8);
                if (reply.body != null && !reply.headers.containsKey("Content-Type")) {
                    exchange.getResponseHeaders().add("Content-Type", "application/json");
                }
                exchange.sendResponseHeaders(reply.status, bytes.length == 0 ? -1 : bytes.length);
                try (OutputStream out = exchange.getResponseBody()) {
                    out.write(bytes);
                }
            } catch (InterruptedException | IOException e) {
                exchange.close();
            }
        });
        server.start();
    }

    static FakeApi sequence(Reply... replies) throws IOException {
        List<Reply> queue = Collections.synchronizedList(new ArrayList<>(List.of(replies)));
        return new FakeApi(call -> queue.size() > 1 ? queue.remove(0) : queue.get(0));
    }

    String baseUrl() {
        return "http://127.0.0.1:" + server.getAddress().getPort() + "/public/v1";
    }

    AutoDM client() {
        return client(AutoDM.builder());
    }

    AutoDM client(AutoDM.Builder builder) {
        return builder.apiKey("adpk_test").baseUrl(baseUrl()).sleep(d -> { }).build();
    }

    @Override
    public void close() {
        server.stop(0);
    }

    static Reply json(int status, String body) {
        return new Reply(status, body);
    }

    static Reply page(String key, String items, int page, int totalPages) {
        return json(200, "{\"" + key + "\":" + items + ",\"total\":3,\"page\":" + page + ",\"limit\":2,\"totalPages\":" + totalPages + "}");
    }

    static Path repo(String... parts) {
        String root = System.getenv("AUTODM_REPO_ROOT");
        return Path.of(root == null ? "../.." : root, parts);
    }

    static String read(String... parts) throws IOException {
        return Files.readString(repo(parts));
    }

    static Duration ms(long millis) {
        return Duration.ofMillis(millis);
    }
}

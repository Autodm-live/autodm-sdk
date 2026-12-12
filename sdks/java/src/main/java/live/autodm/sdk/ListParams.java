package live.autodm.sdk;

import java.util.LinkedHashMap;
import java.util.Map;

/** Page selection and filters. Unset values use the API defaults (page 1, 25 rows, at most 100). */
public final class ListParams {
    private final Map<String, String> query;

    private ListParams(Map<String, String> query) {
        this.query = query;
    }

    /** No page, limit or filters. */
    public static ListParams defaults() {
        return new ListParams(Map.of());
    }

    /** Page number, from 1. */
    public ListParams page(int page) {
        return with("page", Integer.toString(page));
    }

    /** Rows per page, up to 100. */
    public ListParams limit(int limit) {
        return with("limit", Integer.toString(limit));
    }

    /** Any other filter, such as {@code tag} or {@code status}. Null removes it. */
    public ListParams with(String name, String value) {
        Map<String, String> next = new LinkedHashMap<>(query);
        if (value == null) {
            next.remove(name);
        } else {
            next.put(name, value);
        }
        return new ListParams(next);
    }

    int pageOr(int fallback) {
        String page = query.get("page");
        return page == null ? fallback : Integer.parseInt(page);
    }

    Map<String, String> query() {
        return query;
    }
}

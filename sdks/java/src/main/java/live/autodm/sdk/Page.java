package live.autodm.sdk;

import java.util.Collections;
import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.function.IntFunction;

/** One page of a list. */
public final class Page<T> {
    private final List<T> items;
    private final long total;
    private final int page;
    private final int limit;
    private final int totalPages;

    Page(List<T> items, long total, int page, int limit, int totalPages) {
        this.items = items == null ? List.of() : Collections.unmodifiableList(items);
        this.total = total;
        this.page = page;
        this.limit = limit;
        this.totalPages = totalPages;
    }

    /** The rows on this page. */
    public List<T> items() {
        return items;
    }

    /** Rows in the whole list. */
    public long total() {
        return total;
    }

    /** This page number. */
    public int page() {
        return page;
    }

    /** Rows per page. */
    public int limit() {
        return limit;
    }

    /** Number of pages. */
    public int totalPages() {
        return totalPages;
    }

    /** Lazily walks every page from {@code start}, fetching the next page as you iterate. */
    static <T> Iterable<T> walk(int start, IntFunction<Page<T>> fetch) {
        return () -> new Iterator<T>() {
            private int next = Math.max(1, start);
            private Iterator<T> current = Collections.emptyIterator();
            private boolean done;

            @Override
            public boolean hasNext() {
                while (!current.hasNext() && !done) {
                    Page<T> result = fetch.apply(next++);
                    current = result.items().iterator();
                    done = result.page() >= result.totalPages() || result.items().isEmpty();
                }
                return current.hasNext();
            }

            @Override
            public T next() {
                if (!hasNext()) {
                    throw new NoSuchElementException();
                }
                return current.next();
            }
        };
    }
}

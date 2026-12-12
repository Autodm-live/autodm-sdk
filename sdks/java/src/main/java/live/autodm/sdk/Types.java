package live.autodm.sdk;

import com.fasterxml.jackson.databind.JavaType;

final class Types {
    private Types() {}

    static JavaType of(Class<?> type) {
        return Transport.MAPPER.getTypeFactory().constructType(type);
    }
}

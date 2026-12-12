package live.autodm.sdk;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

import java.util.List;
import live.autodm.sdk.model.AutomationPage;
import live.autodm.sdk.model.WhatsAppAccount;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** Calls the real API with a read-only key. Run with: AUTODM_LIVE_API_KEY=... gradle liveTest */
@Tag("live")
class LiveContractTest {
    private static AutoDM sdk(String key) {
        String base = System.getenv("AUTODM_LIVE_BASE_URL");
        AutoDM.Builder b = AutoDM.builder().apiKey(key).maxRetries(3);
        return (base == null || base.isEmpty() ? b : b.baseUrl(base)).build();
    }

    @Test
    void readEndpointsDecodeIntoTheModels() {
        String key = System.getenv("AUTODM_LIVE_API_KEY");
        assumeTrue(key != null && !key.isEmpty(), "AUTODM_LIVE_API_KEY is not set");
        AutoDM c = sdk(key);
        AutomationPage page = c.automations().list(ListParams.defaults().limit(5));
        if (!page.getAutomations().isEmpty()) {
            String id = page.getAutomations().get(0).getId().toString();
            c.automations().retrieve(id);
            c.automations().stats(id);
        }
        c.templates().list(ListParams.defaults().limit(5));
        List<WhatsAppAccount> accounts;
        try {
            accounts = c.whatsapp().accounts();
        } catch (PermissionDeniedException e) {
            return;
        }
        if (!accounts.isEmpty() && accounts.get(0).getId() != null) {
            String accountId = accounts.get(0).getId().toString();
            c.whatsapp().templates(accountId);
            c.whatsapp().contacts().list(accountId, ListParams.defaults().limit(5));
            c.whatsapp().messages().list(ListParams.defaults().with("accountId", accountId).limit(5));
        }
        assertThrows(NotFoundException.class, () -> c.automations().retrieve("00000000-0000-4000-8000-000000000000"));
        assertThrows(AuthenticationException.class, () -> sdk("adpk_invalid").automations().list(ListParams.defaults(), RequestOptions.none().maxRetries(0)));
    }
}

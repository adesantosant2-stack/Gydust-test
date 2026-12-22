package app.gydust.personal;

import android.app.Activity;
import android.app.PendingIntent;
import androidx.activity.ComponentActivity;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.auth.api.identity.AuthorizationClient;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.Scope;
import java.util.ArrayList;
import java.util.List;

/**
 * Asks Google (AuthorizationClient) for an access token for the user's own Drive.
 * The app is identified by its package name and signing SHA-1 (Android OAuth client),
 * so no client ID is stored in the app.
 */
@CapacitorPlugin(name = "GoogleDriveAuth")
public class GoogleDriveAuthPlugin extends Plugin {

    private ActivityResultLauncher<IntentSenderRequest> launcher;
    private PluginCall pendingCall;

    private AuthorizationClient client() {
        return Identity.getAuthorizationClient(getActivity());
    }

    private List<Scope> scopes() {
        List<Scope> list = new ArrayList<>();
        list.add(new Scope("https://www.googleapis.com/auth/drive.file"));
        list.add(new Scope("openid"));
        list.add(new Scope("email"));
        return list;
    }

    @Override
    public void load() {
        Activity activity = getActivity();
        if (activity instanceof ComponentActivity) {
            launcher = ((ComponentActivity) activity).registerForActivityResult(
                new ActivityResultContracts.StartIntentSenderForResult(),
                result -> {
                    PluginCall call = pendingCall;
                    pendingCall = null;
                    if (call == null) return;
                    if (result.getData() == null || result.getResultCode() != Activity.RESULT_OK) {
                        call.reject("Izin Google dibatalkan.", "CANCELLED");
                        return;
                    }
                    try {
                        AuthorizationResult auth = client().getAuthorizationResultFromIntent(result.getData());
                        resolveToken(call, auth);
                    } catch (Exception e) {
                        call.reject(describe(e), "AUTH_FAILED", e);
                    }
                }
            );
        }
    }

    @PluginMethod
    public void authorize(PluginCall call) {
        boolean prompt = call.getBoolean("prompt", Boolean.TRUE);
        if (pendingCall != null) {
            call.reject("Izin Google lain masih berjalan.", "BUSY");
            return;
        }
        try {
            AuthorizationRequest request = AuthorizationRequest.builder().setRequestedScopes(scopes()).build();
            client()
                .authorize(request)
                .addOnSuccessListener(auth -> {
                    if (auth.hasResolution()) {
                        if (!prompt) {
                            call.reject("Izin Google perlu diperbarui.", "CONSENT_REQUIRED");
                            return;
                        }
                        PendingIntent pendingIntent = auth.getPendingIntent();
                        if (pendingIntent == null || launcher == null) {
                            call.reject("Izin Google tidak bisa dibuka di perangkat ini.", "NO_LAUNCHER");
                            return;
                        }
                        pendingCall = call;
                        try {
                            launcher.launch(new IntentSenderRequest.Builder(pendingIntent.getIntentSender()).build());
                        } catch (Exception e) {
                            pendingCall = null;
                            call.reject(describe(e), "AUTH_FAILED", e);
                        }
                    } else {
                        resolveToken(call, auth);
                    }
                })
                .addOnFailureListener(e -> call.reject(describe(e), "AUTH_FAILED", e));
        } catch (Exception e) {
            call.reject(describe(e), "AUTH_FAILED", e);
        }
    }

    private void resolveToken(PluginCall call, AuthorizationResult auth) {
        String token = auth.getAccessToken();
        if (token == null || token.isEmpty()) {
            call.reject("Google tidak memberi token akses.", "NO_TOKEN");
            return;
        }
        JSObject ret = new JSObject();
        ret.put("accessToken", token);
        call.resolve(ret);
    }

    private String describe(Exception e) {
        String msg = e.getMessage();
        if (msg == null || msg.trim().isEmpty()) {
            return "Izin Google gagal. Pastikan Google Play Services aktif lalu coba lagi.";
        }
        return "Izin Google gagal: " + msg;
    }
}

package fr.astronix.sofubo;

import android.content.ContentResolver;
import android.content.Intent;
import android.net.Uri;
import androidx.core.content.IntentCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONObject;

/**
 * The photo shared with the app (Share → Sofubo). The page asks for it with `take` when it starts,
 * and on the `shared` event when the app was already open.
 */
@CapacitorPlugin(name = "ShareTarget")
public class ShareTargetPlugin extends Plugin {

    private final AtomicReference<Uri> pending = new AtomicReference<>();

    /** Called with the launch intent too, before the page listens. */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        if (keep(intent)) notifyListeners("shared", new JSObject());
    }

    private boolean keep(Intent intent) {
        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return false;
        // Reopened from the recent apps: Android delivers the last share again.
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return false;
        Uri uri = IntentCompat.getParcelableExtra(intent, Intent.EXTRA_STREAM, Uri.class);
        // Only content providers: a file:// address could point at this app's own files.
        if (uri == null || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) return false;
        pending.set(uri);
        return true;
    }

    /** Copies the shared photo where the page can read it, once: { photo: { path, type } | null }. */
    @PluginMethod
    public void take(PluginCall call) {
        Uri uri = pending.getAndSet(null);
        JSObject result = new JSObject();
        if (uri == null) {
            result.put("photo", JSONObject.NULL);
            call.resolve(result);
            return;
        }
        try {
            String type = getContext().getContentResolver().getType(uri);
            JSObject photo = new JSObject();
            photo.put("path", copy(uri).getAbsolutePath());
            photo.put("type", type == null ? "image/jpeg" : type);
            result.put("photo", photo);
            call.resolve(result);
        } catch (Exception e) {
            // The sharing app can fail in any way; Capacitor would crash on it.
            call.reject("Shared photo unreadable", e);
        }
    }

    private File copy(Uri uri) throws IOException {
        File folder = new File(getContext().getCacheDir(), "shared");
        File[] previous = folder.listFiles();
        if (previous != null) for (File file : previous) file.delete();
        folder.mkdirs();
        // A new name each time: the web view caches files by address.
        File target = new File(folder, String.valueOf(System.currentTimeMillis()));
        try (
            InputStream in = getContext().getContentResolver().openInputStream(uri);
            OutputStream out = new FileOutputStream(target)
        ) {
            if (in == null) throw new FileNotFoundException(uri.toString());
            byte[] buffer = new byte[64 * 1024];
            for (int read; (read = in.read(buffer)) != -1; ) out.write(buffer, 0, read);
        }
        return target;
    }
}

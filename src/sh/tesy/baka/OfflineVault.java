package sh.tesy.baka;

import android.content.Context;
import android.net.Uri;

import org.json.JSONObject;

import java.io.File;

final class OfflineVault {
    private OfflineVault() { }

    static String run(Context ctx, String action, String pid, String path, String name) throws Exception {
        if (pid == null || pid.isEmpty() || action == null) return Core.error("profile_changed");
        JSONObject cmd = Core.cmd("vault").put("action", action).put("pid", pid)
                .put("path", path).put("name", Files.safeName(name == null ? "" : name));
        // Rust checks the active session, source opt-in and attachment endpoint under the account lock.
        if (!"open".equals(action)) return Core.run(ctx, cmd);
        JSONObject result = Core.runJson(ctx, cmd);
        if (!result.optBoolean("ok")) return result.toString();
        JSONObject active = Core.runJson(ctx, Core.cmd("activeProfile"));
        if (!pid.equals(active.optString("id")) || active.optBoolean("oneTime")) return Core.error("profile_changed");

        File dir = new File(ctx.getFilesDir(), "core/cache/" + pid + "/vault").getCanonicalFile();
        File file = new File(result.getString("file")).getCanonicalFile();
        if (!dir.equals(file.getParentFile()) || !file.getName().matches("[0-9a-f]{32}")
                || !file.isFile() || file.length() != result.getLong("size")) return Core.error("read_failed");
        String mime = Files.safeMime(result.optString("mime"));
        Uri uri = AttachmentProvider.readOnly(file, Files.safeName(result.optString("name")), mime, false);
        if (!Files.view(ctx, uri.toString(), mime)) {
            AttachmentProvider.release(uri);
            return Core.error("no_viewer");
        }
        return "{\"ok\":true}";
    }
}

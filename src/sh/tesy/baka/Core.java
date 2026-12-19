package sh.tesy.baka;

import android.content.Context;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.File;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class Core {
    private static final String TAG = "baka.core";

    static final ExecutorService POOL = Executors.newFixedThreadPool(4);

    private static boolean loaded;
    private static boolean ready;
    private static String failure = "";

    static native String init(String dataDir, byte[] key);

    static native String handle(String cmdJson);

    private Core() { }

    static synchronized boolean ensure(Context ctx) {
        if (ready) return true;
        Context app = ctx.getApplicationContext();
        try {
            if (!loaded) {
                System.loadLibrary("baka_core");
                loaded = true;
            }
            File dir = new File(app.getFilesDir(), "core");
            if (!dir.isDirectory() && !dir.mkdirs()) {
                failure = "cannot create " + dir;
                return false;
            }
            byte[] key = Vault.dataKey(app);
            String res = init(dir.getAbsolutePath(), key);
            java.util.Arrays.fill(key, (byte) 0);
            JSONObject o = parse(res);
            if (o != null && !o.optBoolean("ok", true)) {
                failure = o.optString("error", "init failed");
                Log.e(TAG, "init: " + failure);
                return false;
            }
            ready = true;
            failure = "";
            return true;
        } catch (UnsatisfiedLinkError e) {
            failure = "native library missing: " + e.getMessage();
        } catch (Exception e) {
            failure = e.getClass().getSimpleName() + ": " + e.getMessage();
        }
        Log.e(TAG, failure);
        return false;
    }

    static String run(Context ctx, JSONObject cmd) {
        if (!ensure(ctx)) return error("core unavailable: " + failure);
        try {
            String out = handle(cmd.toString());
            return out == null ? error("empty core response") : out;
        } catch (Throwable t) {
            Log.e(TAG, "handle " + cmd.optString("cmd"), t);
            return error(t.getClass().getSimpleName() + ": " + t.getMessage());
        }
    }

    static JSONObject runJson(Context ctx, JSONObject cmd) {
        JSONObject o = parse(run(ctx, cmd));
        if (o == null) o = parse(error("bad core response"));
        return o;
    }

    static JSONObject cmd(String name) {
        JSONObject o = new JSONObject();
        try {
            o.put("cmd", name);
        } catch (JSONException ignored) { }
        return o;
    }

    static JSONObject parse(String s) {
        if (s == null) return null;
        try {
            return new JSONObject(s);
        } catch (JSONException e) {
            return null;
        }
    }

    static String error(String msg) {
        JSONObject o = new JSONObject();
        try {
            o.put("ok", false);
            o.put("error", msg == null ? "error" : msg);
        } catch (JSONException ignored) { }
        return o.toString();
    }
}

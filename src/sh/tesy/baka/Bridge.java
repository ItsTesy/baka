package sh.tesy.baka;

import android.content.ActivityNotFoundException;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.ShortcutInfo;
import android.content.pm.ShortcutManager;
import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.Paint;
import android.graphics.Shader;
import android.graphics.drawable.AdaptiveIconDrawable;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.os.PowerManager;
import android.provider.CalendarContract;
import android.provider.Settings;
import android.util.Log;
import android.util.JsonReader;
import android.util.JsonToken;
import android.view.HapticFeedbackConstants;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;

import org.json.JSONException;
import org.json.JSONObject;
import org.json.JSONTokener;

import java.io.IOException;
import java.io.StringReader;
import java.nio.ByteBuffer;
import java.util.ArrayList;
import java.util.Base64;
import java.util.Collections;
import java.util.Locale;

final class Bridge {
    private static final String TAG = "baka.bridge";
    private static final String CUSTOM_ICON = "baka.custom";

    private final Context app;
    private volatile MainActivity act;
    private volatile WebView web;

    Bridge(MainActivity act, WebView web) {
        this.act = act;
        this.web = web;
        this.app = act.getApplicationContext();
    }

    void detach() {
        Files.detach(this);
        act = null;
        web = null;
    }

    void answer(String id, String json) {
        WebView v = web;
        if (v == null) return;
        String code = "window.__bk(" + JSONObject.quote(id) + "," + JSONObject.quote(json) + ")";
        v.post(() -> {
            WebView cur = web;
            if (cur != null) cur.evaluateJavascript(code, null);
        });
    }

    private void async(String id, Job job) {
        Core.POOL.execute(() -> {
            String out;
            try {
                out = job.run();
            } catch (Throwable t) {
                Log.e(TAG, "async " + id, t);
                out = Core.error(t.getClass().getSimpleName() + ": " + t.getMessage());
            }
            answer(id, out);
        });
    }

    private interface Job {
        String run() throws Exception;
    }

    private static JSONObject obj(String json) {
        if (json == null || json.trim().isEmpty()) return new JSONObject();
        JSONObject o = Core.parse(json);
        return o == null ? new JSONObject() : o;
    }

    private static Object value(String json) {
        if (json == null) return JSONObject.NULL;
        try {
            Object v = new JSONTokener(json).nextValue();
            return v == null ? JSONObject.NULL : v;
        } catch (JSONException e) {
            return json;
        }
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }

    @JavascriptInterface
    public void call(String id, String method, String path, String body, String opts) {
        async(id, () -> {
            JSONObject c = Core.cmd("call");
            c.put("method", nz(method).toUpperCase(Locale.ROOT));
            c.put("path", nz(path));
            c.put("body", nz(body));
            c.put("opts", obj(opts));
            return Core.run(app, c);
        });
    }

    @JavascriptInterface
    public void publicGet(String id, String url) {
        async(id, () -> {
            JSONObject c = Core.cmd("publicGet");
            c.put("url", nz(url));
            return Core.run(app, c);
        });
    }

    @JavascriptInterface
    public void login(String id, String url, String username, String password, String schoolName, String oneTime) {
        async(id, () -> {
            if (act == null) return Core.error("no activity");
            JSONObject c = Core.cmd("login");
            c.put("url", nz(url));
            c.put("username", nz(username));
            c.put("password", nz(password));
            c.put("schoolName", nz(schoolName));
            c.put("oneTime", "true".equals(oneTime));
            String out = Core.run(app, c);
            JSONObject o = Core.parse(out);
            if (o != null && o.optBoolean("ok") && !"true".equals(oneTime)) SyncJob.schedule(app);
            return out;
        });
    }

    @JavascriptInterface
    public void download(String id, String path, String filename, String open, String pid) {
        async(id, () -> "share".equals(open)
                ? Files.downloadForShare(app, nz(path), nz(filename), nz(pid))
                : Files.download(app, nz(path), nz(filename), "true".equals(open), nz(pid)));
    }

    @JavascriptInterface
    public void appLock(String id, String action) {
        MainActivity a = act;
        if (a == null) answer(id, Core.error("no activity"));
        else a.runOnUiThread(() -> a.changeLock(this, id, action));
    }

    @JavascriptInterface
    public void pickStyle(String id, String kind) {
        MainActivity a = act;
        if (a == null) answer(id, Core.error("no activity"));
        else a.runOnUiThread(() -> a.styles.pick(a, this, id, kind));
    }

    @JavascriptInterface
    public void excuseWriter(String id, String action, String pid, String data) {
        async(id, () -> {
            if (act == null) return Core.error("profile_changed");
            JSONObject fields = Core.parse(data);
            if (fields == null) return Core.error("invalid_input");
            JSONObject c = Core.cmd("excuseWriter").put("action", nz(action)).put("pid", nz(pid)).put("data", fields);
            return Core.run(app, c);
        });
    }

    @JavascriptInterface
    public void vault(String id, String action, String pid, String path, String name) {
        async(id, () -> OfflineVault.run(app, nz(action), nz(pid), nz(path), nz(name)));
    }

    @JavascriptInterface
    public void pickImage(String id) {
        MainActivity a = act;
        if (a == null) {
            answer(id, Core.error("no activity"));
            return;
        }
        a.runOnUiThread(() -> ImagePick.pick(a, this, id));
    }

    @JavascriptInterface
    public void pickAndUpload(String id, String path, String accept, String pid) {
        MainActivity a = act;
        if (a == null) {
            answer(id, Core.error("no activity"));
            return;
        }
        a.runOnUiThread(() -> Files.pick(a, this, id, nz(path), nz(accept), nz(pid)));
    }

    @JavascriptInterface
    public void transferFile(String id, String code) {
        MainActivity a = act;
        if (a == null) {
            answer(id, Core.error("no activity"));
            return;
        }
        a.runOnUiThread(() -> a.transfers.pick(a, this, id, nz(code)));
    }

    @JavascriptInterface
    public boolean pinWidget() {
        MainActivity a = act;
        return a != null && TimetableWidget.pin(a);
    }

    @JavascriptInterface
    public String pinAppIcon(String dataUrl) {
        MainActivity a = act;
        if (a == null || !a.accessible()) return Core.error("no activity");
        final String unsupported = "{\"ok\":false,\"unsupported\":true}";
        try {
            ShortcutManager manager = app.getSystemService(ShortcutManager.class);
            if (manager == null || !manager.isRequestPinShortcutSupported()) return unsupported;
            ShortcutInfo pinned = pinnedIcon(manager);
            if (pinned != null && !pinned.isEnabled()) return Core.error("disabled");
            ShortcutInfo shortcut = new ShortcutInfo.Builder(app, CUSTOM_ICON)
                    .setShortLabel(app.getString(R.string.app_name))
                    .setIntent(new Intent(app, MainActivity.class).setAction(Intent.ACTION_MAIN))
                    .setIcon(shortcutIcon(dataUrl))
                    .build();
            if (pinned != null) {
                return manager.updateShortcuts(Collections.singletonList(shortcut))
                        ? "{\"ok\":true,\"updated\":true}" : Core.error("update_failed");
            }
            return manager.requestPinShortcut(shortcut, null)
                    ? "{\"ok\":true,\"updated\":false}" : unsupported;
        } catch (IOException | IllegalArgumentException e) {
            return Core.error("invalid_image");
        } catch (IllegalStateException | SecurityException e) {
            return Core.error("pin_failed");
        }
    }

    private static ShortcutInfo pinnedIcon(ShortcutManager manager) {
        for (ShortcutInfo shortcut : manager.getPinnedShortcuts()) {
            if (CUSTOM_ICON.equals(shortcut.getId())) return shortcut;
        }
        return null;
    }

    private static Icon shortcutIcon(String dataUrl) throws IOException {
        final String prefix = "data:image/png;base64,";
        if (dataUrl == null || dataUrl.length() > 384 * 1024 || !dataUrl.startsWith(prefix)) {
            throw new IllegalArgumentException();
        }
        byte[] png = Base64.getDecoder().decode(dataUrl.substring(prefix.length()));
        Bitmap image = ImageDecoder.decodeBitmap(ImageDecoder.createSource(ByteBuffer.wrap(png)), (decoder, info, source) -> {
            if (!"image/png".equals(info.getMimeType()) || info.isAnimated()
                    || info.getSize().getWidth() != 256 || info.getSize().getHeight() != 256) {
                throw new IllegalArgumentException();
            }
            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
        });
        // extend edge pixels into launcher overscan so the crop matches the preview
        int inset = Math.round(image.getWidth() * AdaptiveIconDrawable.getExtraInsetFraction());
        int side = image.getWidth() + inset * 2;
        Bitmap padded = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(padded);
        canvas.translate(inset, inset);
        Paint paint = new Paint();
        paint.setShader(new BitmapShader(image, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP));
        canvas.drawPaint(paint);
        image.recycle();
        return Icon.createWithAdaptiveBitmap(padded);
    }

    @JavascriptInterface
    public void syncNow(String id) {
        async(id, () -> {
            JSONObject r = SyncJob.runSync(app, true);
            JSONObject o = new JSONObject();
            o.put("ok", r.optBoolean("ok"));
            o.put("notified", r.optInt("notified"));
            o.put("error", r.optString("error", ""));
            return o.toString();
        });
    }

    @JavascriptInterface
    public String peek(String method, String path, String body, String pid) {
        try {
            JSONObject c = Core.cmd("peek");
            if (!nz(pid).isEmpty()) c.put("pid", pid);
            c.put("method", nz(method).toUpperCase(Locale.ROOT));
            c.put("path", nz(path));
            c.put("body", nz(body));
            String out = Core.run(app, c);
            JSONObject o = Core.parse(out);
            if (o == null || o.isNull("body")) return "";
            return out;
        } catch (JSONException e) {
            return "";
        }
    }

    @JavascriptInterface
    public String profiles() {
        String out = Core.run(app, Core.cmd("profiles"));
        return out.trim().startsWith("[") ? out : "[]";
    }

    @JavascriptInterface
    public String activeProfile() {
        String out = Core.run(app, Core.cmd("activeProfile"));
        JSONObject o = Core.parse(out);
        if (o == null || !o.has("id")) return "";
        return out;
    }

    @JavascriptInterface
    public String switchProfile(String pid) {
        try {
            JSONObject c = Core.cmd("switchProfile");
            c.put("pid", nz(pid));
            boolean ok = truthy(Core.run(app, c));
            if (ok) TimetableWidget.refresh(app);
            return String.valueOf(ok);
        } catch (JSONException e) {
            return "false";
        }
    }

    @JavascriptInterface
    public String removeProfile(String pid) {
        try {
            JSONObject c = Core.cmd("removeProfile");
            c.put("pid", nz(pid));
            if (!truthy(Core.run(app, c))) return "false";
            Core.POOL.execute(() -> {
                Notify.clearProfile(app, pid);
                SyncJob.schedule(app);
                TimetableWidget.refresh(app);
            });
            return "true";
        } catch (JSONException e) {
            return "false";
        }
    }

    private static boolean truthy(String out) {
        String t = out == null ? "" : out.trim();
        if (t.equals("true")) return true;
        JSONObject o = Core.parse(t);
        return o != null && o.optBoolean("ok");
    }

    @JavascriptInterface
    public String settings() {
        try {
            String out = Core.run(app, Core.cmd("settings"));
            JSONObject o = Core.parse(out);
            if (o == null || (o.has("ok") && !o.optBoolean("ok"))) o = new JSONObject();
            o.put("appIcon", currentAppIcon().id);
            o.put("mod.appLock", LockedActivity.lockEnabled(app));
            return o.toString();
        } catch (Exception e) {
            return Core.error(e.getMessage());
        }
    }

    @JavascriptInterface
    public String setSetting(String key, String valueJson) {
        try {
            if ("mod.appLock".equals(key) || "mod.safeMode".equals(key)) return Core.error("authentication required");
            if ("appIcon".equals(key)) {
                try (JsonReader reader = new JsonReader(new StringReader("[" + valueJson + "]"))) {
                    reader.beginArray();
                    if (reader.peek() != JsonToken.STRING) throw new IllegalArgumentException("Invalid app icon");
                    AppIcons selected = AppIcons.from(reader.nextString());
                    if (reader.peek() != JsonToken.END_ARRAY) throw new IllegalArgumentException("Invalid app icon");
                    reader.endArray();
                    if (reader.peek() != JsonToken.END_DOCUMENT) throw new IllegalArgumentException("Invalid app icon");
                    changeAppIcon(selected);
                    return "{\"ok\":true}";
                } catch (Exception e) {
                    return Core.error(e.getMessage());
                }
            }
            JSONObject c = Core.cmd("setSetting");
            c.put("key", nz(key));
            c.put("value", value(valueJson));
            String out = Core.run(app, c);
            if ("language".equals(key)) Notify.channels(app);
            if ("language".equals(key) || "subjects".equals(key)) TimetableWidget.refresh(app);
            if ("syncMinutes".equals(key) || "notify".equals(key) || nz(key).startsWith("notify.")
                    || "mod.tomorrowBriefing".equals(key) || nz(key).startsWith("pluginData.briefing.")) {
                Core.POOL.execute(() -> SyncJob.schedule(app));
            }
            return out;
        } catch (JSONException e) {
            return Core.error(e.getMessage());
        }
    }

    private void changeAppIcon(AppIcons selected) {
        PackageManager pm = app.getPackageManager();
        ArrayList<PackageManager.ComponentEnabledSetting> changes = new ArrayList<>(2);
        for (AppIcons icon : AppIcons.values()) {
            if (iconEnabled(pm, icon) == (icon == selected)) continue;
            changes.add(new PackageManager.ComponentEnabledSetting(iconComponent(icon),
                icon == selected ? PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                    : PackageManager.COMPONENT_ENABLED_STATE_DISABLED,
                PackageManager.DONT_KILL_APP));
        }
        if (changes.isEmpty()) return;
        ShortcutManager manager = app.getSystemService(ShortcutManager.class);
        ShortcutInfo pinned = manager == null ? null : pinnedIcon(manager);
        ComponentName next = iconComponent(selected);
        if (pinned == null || next.equals(pinned.getActivity())) {
            pm.setComponentEnabledSettings(changes);
            return;
        }
        // android drops pins owned by a disabled alias, move the pin while both aliases are enabled
        int previous = pm.getComponentEnabledSetting(next);
        pm.setComponentEnabledSetting(next, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
        try {
            ShortcutInfo moved = new ShortcutInfo.Builder(app, CUSTOM_ICON).setActivity(next).build();
            if (!manager.updateShortcuts(Collections.singletonList(moved))) throw new IllegalStateException("shortcut busy");
            pm.setComponentEnabledSettings(changes);
        } catch (RuntimeException e) {
            pm.setComponentEnabledSetting(next, previous, PackageManager.DONT_KILL_APP);
            throw e;
        }
    }

    private ComponentName iconComponent(AppIcons icon) {
        return new ComponentName(app.getPackageName(), app.getPackageName() + "." + icon.alias);
    }

    private boolean iconEnabled(PackageManager pm, AppIcons icon) {
        int state = pm.getComponentEnabledSetting(iconComponent(icon));
        return state == PackageManager.COMPONENT_ENABLED_STATE_ENABLED
                || (state == PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && icon == AppIcons.ANIME);
    }

    private AppIcons currentAppIcon() {
        PackageManager pm = app.getPackageManager();
        for (AppIcons icon : AppIcons.values()) {
            if (iconEnabled(pm, icon)) return icon;
        }
        throw new IllegalStateException("No launcher icon enabled");
    }

    @JavascriptInterface
    public String setThemeColors(String json) {
        JSONObject colors = obj(json);
        Notify.saveColors(app, colors);
        int bg = Notify.parseColor(colors.optString("bg"), 0xFF000000);
        MainActivity a = act;
        if (a != null) a.applyThemeColors(bg, colors.optBoolean("dark", true));
        TimetableWidget.refresh(app);
        try {
            JSONObject c = Core.cmd("setThemeColors");
            c.put("colors", colors);
            return Core.run(app, c);
        } catch (JSONException e) {
            return Core.error(e.getMessage());
        }
    }

    @JavascriptInterface
    public String insets() {
        MainActivity a = act;
        return a == null ? "{\"top\":0,\"bottom\":0,\"left\":0,\"right\":0}" : a.insets();
    }

    @JavascriptInterface
    public String launchRoute() {
        MainActivity a = act;
        return a == null ? "" : a.takeLaunchRoute();
    }

    @JavascriptInterface
    public boolean openExternal(String url) {
        Uri u = Uri.parse(nz(url));
        String s = u.getScheme() == null ? "" : u.getScheme().toLowerCase(Locale.ROOT);
        if (!(s.equals("http") || s.equals("https") || s.equals("mailto") || s.equals("tel"))) {
            Log.w(TAG, "blocked external scheme " + s);
            return false;
        }
        Intent i = new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE);
        return start(i);
    }

    @JavascriptInterface
    public void calendar(String id, String action, String pid, String payload) {
        if ("permission".equals(action)) {
            MainActivity a = act;
            if (a == null) answer(id, Core.error("no activity"));
            else a.runOnUiThread(() -> a.requestCalendar(id));
            return;
        }
        async(id, () -> SchoolCalendar.call(app, nz(action), nz(pid), obj(payload)));
    }

    @JavascriptInterface
    public void timetableImage(String id, String pid, String action, String png) {
        async(id, () -> Files.timetableImage(app, this, nz(pid), nz(action), nz(png)));
    }

    @JavascriptInterface
    public boolean addToCalendar(String title, String desc, String location, String beginMs, String endMs, String allDay) {
        long begin;
        long end;
        try {
            begin = Long.parseLong(nz(beginMs));
            end = Long.parseLong(nz(endMs));
        } catch (NumberFormatException e) {
            return false;
        }
        Intent i = new Intent(Intent.ACTION_INSERT)
                .setData(CalendarContract.Events.CONTENT_URI)
                .putExtra(CalendarContract.Events.TITLE, nz(title))
                .putExtra(CalendarContract.Events.DESCRIPTION, nz(desc))
                .putExtra(CalendarContract.Events.EVENT_LOCATION, nz(location))
                .putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, begin)
                .putExtra(CalendarContract.EXTRA_EVENT_END_TIME, end)
                .putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, "true".equals(allDay));
        return start(i);
    }

    @JavascriptInterface
    public boolean openWeb(String url, String title) {
        Uri u = Uri.parse(nz(url)).normalizeScheme();
        if ("http".equals(u.getScheme())) u = u.buildUpon().scheme("https").build();
        String address = u.toString();
        if (WebActivity.https(address) == null) return false;
        return start(new Intent(app, WebActivity.class)
                .putExtra(WebActivity.EXTRA_URL, address)
                .putExtra(WebActivity.EXTRA_TITLE, nz(title)));
    }

    @JavascriptInterface
    public boolean openUri(String uri, String mime) {
        return Files.view(app, nz(uri), nz(mime));
    }

    @JavascriptInterface
    public void share(String text) {
        Intent send = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, nz(text));
        start(Intent.createChooser(send, null));
    }

    @JavascriptInterface
    public boolean shareUri(String uri, String mime) {
        Uri u = Uri.parse(nz(uri));
        if (!"content".equals(u.getScheme()) || !"sh.tesy.baka.attachments".equals(u.getAuthority())) return false;
        Intent send = new Intent(Intent.ACTION_SEND)
                .setType(mime == null || mime.isEmpty() ? "application/octet-stream" : mime)
                .putExtra(Intent.EXTRA_STREAM, u)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        Intent chooser = Intent.createChooser(send, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return start(chooser);
    }

    @JavascriptInterface
    public String appInfo() {
        JSONObject o = new JSONObject();
        try {
            PackageInfo pi = app.getPackageManager().getPackageInfo(app.getPackageName(), 0);
            o.put("versionName", nz(pi.versionName));
            o.put("versionCode", String.valueOf(pi.getLongVersionCode()));
            o.put("sdk", String.valueOf(Build.VERSION.SDK_INT));
            o.put("device", Build.MANUFACTURER + " " + Build.MODEL);
        } catch (Exception e) {
            Log.w(TAG, "appInfo", e);
        }
        return o.toString();
    }

    @JavascriptInterface
    public String notificationsAllowed() {
        return String.valueOf(Notify.allowed(app));
    }

    @JavascriptInterface
    public void requestNotificationPermission() {
        MainActivity a = act;
        if (a != null) a.requestNotifications();
    }

    @JavascriptInterface
    public String batteryOptimized() {
        PowerManager pm = app.getSystemService(PowerManager.class);
        return String.valueOf(pm != null && !pm.isIgnoringBatteryOptimizations(app.getPackageName()));
    }

    @JavascriptInterface
    public void openBatterySettings() {
        Intent ask = new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,
                Uri.parse("package:" + app.getPackageName()));
        if (!start(ask)) start(new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS));
    }

    @JavascriptInterface
    public void haptic(String kind) {
        WebView v = web;
        if (v == null) return;
        int c;
        if ("confirm".equals(kind)) c = HapticFeedbackConstants.CONFIRM;
        else if ("reject".equals(kind)) c = HapticFeedbackConstants.REJECT;
        else c = HapticFeedbackConstants.CLOCK_TICK;
        v.post(() -> v.performHapticFeedback(c));
    }

    @JavascriptInterface
    public void exit() {
        MainActivity a = act;
        if (a != null) a.runOnUiThread(a::finish);
    }

    private boolean start(Intent i) {
        MainActivity a = act;
        try {
            if (a != null) {
                a.startActivity(i);
            } else {
                app.startActivity(i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            }
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            Log.w(TAG, "no activity for " + i.getAction(), e);
            return false;
        }
    }
}

package sh.tesy.baka;

import android.Manifest;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ContentUris;
import android.content.res.Configuration;
import android.database.Cursor;
import android.media.RingtoneManager;
import android.net.Uri;
import android.provider.MediaStore;
import android.provider.Settings;
import android.service.notification.StatusBarNotification;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.time.LocalTime;
import java.util.Locale;
import java.util.Set;

final class Notify {
    private static final String TAG = "baka.notify";
    private static final String THEME = "theme";
    private static final String BRIEFING = "tomorrowBriefing";

    private static final String[] IDS = {
            "timetable", "marks", "komens", "homework", "events", "classification",
            "measures", "payments", "homeworkReminder", "eventReminder", BRIEFING, "system"};
    private static final String[][] LABELS = {
            {"Plánovaná klasifikace", "Upcoming assessments", "Заплановані оцінювання", "Bài kiểm tra sắp tới"},
            {"Výchovná opatření", "Educational measures", "Виховні заходи", "Biện pháp giáo dục"},
            {"Pravidelné platby", "Regular payments", "Регулярні платежі", "Khoản thanh toán định kỳ"},
            {"Připomenutí úkolů", "Homework reminders", "Нагадування про завдання", "Nhắc nhở bài tập"},
            {"Připomenutí akcí", "Event reminders", "Нагадування про події", "Nhắc nhở sự kiện"},
            {"Přehled na zítřek", "Tomorrow’s schedule", "Розклад на завтра", "Lịch học ngày mai"}
    };

    private static final String[][] PRESETS = {
            {"short", "Výchozí tón a krátká vibrace", "Default tone and short vibration", "Стандартний звук і коротка вібрація", "Âm mặc định và rung ngắn"},
            {"double", "Jiný tón a dvě vibrace", "Alternate tone and two vibrations", "Інший звук і дві вібрації", "Âm khác và rung hai lần"},
            {"vibrate", "Pouze vibrace", "Vibration only", "Лише вібрація", "Chỉ rung"},
            {"silent", "Bez zvuku a vibrací", "No sound or vibration", "Без звуку й вібрації", "Không âm thanh hoặc rung"}
    };

    private Notify() { }

    private static boolean mod(JSONObject settings, String id) {
        return !Boolean.TRUE.equals(settings.opt("mod.safeMode")) && Boolean.TRUE.equals(settings.opt("mod." + id));
    }

    static boolean briefingAllowed(Context ctx) {
        if (!allowed(ctx)) return false;
        NotificationChannel channel = ctx.getSystemService(NotificationManager.class).getNotificationChannel(BRIEFING);
        return channel == null || channel.getImportance() != NotificationManager.IMPORTANCE_NONE;
    }

    private static boolean enabled(JSONObject settings, JSONObject prefs, String channel) {
        JSONObject source = prefs != null && prefs.has(channel) ? prefs : settings.optJSONObject("notify");
        return source != null && source.optBoolean(channel);
    }

    private static boolean quiet(JSONObject settings, JSONObject prefs, String time) {
        if (!enabled(settings, prefs, "quiet")) return false;
        JSONObject defaults = settings.optJSONObject("notify");
        String from = prefs != null && prefs.has("quietFrom") ? prefs.optString("quietFrom") : defaults.optString("quietFrom");
        String to = prefs != null && prefs.has("quietTo") ? prefs.optString("quietTo") : defaults.optString("quietTo");
        boolean after = time.compareTo(from) >= 0, before = time.compareTo(to) < 0;
        return from.compareTo(to) > 0 ? after || before : after && before;
    }

    static boolean anyEnabled(JSONObject settings, Set<String> profiles) {
        if (!profiles.isEmpty() && mod(settings, BRIEFING)) return true;
        for (String pid : profiles) {
            JSONObject prefs = settings.optJSONObject("notify." + pid);
            for (String id : IDS) {
                if ("system".equals(id) || BRIEFING.equals(id)) continue;
                if (enabled(settings, prefs, id)) return true;
            }
        }
        return false;
    }

    static void channels(Context ctx) {
        Context app = ctx.getApplicationContext();
        Core.POOL.execute(() -> createChannels(app, Core.runJson(app, Core.cmd("settings"))));
    }

    private static void createChannels(Context ctx, JSONObject settings) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null) return;
        String lang = settings.optString("language", "en");
        Configuration cfg = new Configuration(ctx.getResources().getConfiguration());
        cfg.setLocale(Locale.forLanguageTag(lang));
        Context local = ctx.createConfigurationContext(cfg);
        int l = "cs".equals(lang) ? 0 : "uk".equals(lang) ? 2 : "vi".equals(lang) ? 3 : 1;
        String[] names = {
                local.getString(R.string.ch_timetable), local.getString(R.string.ch_marks),
                local.getString(R.string.ch_komens), local.getString(R.string.ch_homework),
                local.getString(R.string.ch_events), LABELS[0][l], LABELS[1][l], LABELS[2][l],
                LABELS[3][l], LABELS[4][l], LABELS[5][l], local.getString(R.string.ch_system)};
        for (int i = 0; i < IDS.length; i++) {
            if (BRIEFING.equals(IDS[i]) && !mod(settings, BRIEFING)) continue;
            int imp = i == 0 ? NotificationManager.IMPORTANCE_HIGH
                    : i == IDS.length - 1 ? NotificationManager.IMPORTANCE_LOW
                    : NotificationManager.IMPORTANCE_DEFAULT;
            NotificationChannel ch = new NotificationChannel(IDS[i], names[i], imp);
            ch.setShowBadge(i != IDS.length - 1);
            nm.createNotificationChannel(ch);
        }
    }

    // Use only Android's built-in notification tones, never a URI supplied by a rule.
    private static Uri alternateTone(Context ctx) {
        Uri system = MediaStore.Audio.Media.INTERNAL_CONTENT_URI;
        try (Cursor tones = ctx.getContentResolver().query(system, new String[]{MediaStore.Audio.Media._ID},
                MediaStore.Audio.Media.IS_NOTIFICATION + "=1", null, MediaStore.Audio.Media._ID)) {
            Uri current = RingtoneManager.getActualDefaultRingtoneUri(ctx, RingtoneManager.TYPE_NOTIFICATION);
            if (current == null) return null;
            while (tones != null && tones.moveToNext()) {
                Uri tone = ContentUris.withAppendedId(system, tones.getLong(0));
                if (!tone.getPath().equals(current.getPath())) return tone;
            }
        } catch (SecurityException | IllegalArgumentException e) {
            Log.w(TAG, "System notification tones unavailable");
        }
        return Settings.System.DEFAULT_NOTIFICATION_URI;
    }

    private static NotificationChannel deliveryChannel(Context ctx, NotificationManager nm, JSONObject settings,
                                                        NotificationChannel base, String preset) {
        if (preset.isEmpty() || !mod(settings, "notificationRules") || mod(settings, "privacy")) return base;
        // Never promote a quiet feed or replace its user-selected sound with an audible preset.
        if (base.getImportance() < NotificationManager.IMPORTANCE_DEFAULT) return base;
        boolean silent = "silent".equals(preset);
        boolean vibrate = "vibrate".equals(preset);
        if (!silent && !vibrate && (base.hasUserSetImportance() || base.hasUserSetSound() || base.getSound() == null)) {
            return base;
        }
        if (vibrate && base.getSound() == null && !base.shouldVibrate()) return base;
        for (String[] row : PRESETS) {
            if (!row[0].equals(preset)) continue;
            String id = "rules." + row[0];
            String lang = settings.optString("language", "en");
            String name = row["cs".equals(lang) ? 1 : "uk".equals(lang) ? 3 : "vi".equals(lang) ? 4 : 2];
            NotificationChannel ch = nm.getNotificationChannel(id);
            if (ch == null) {
                ch = new NotificationChannel(id, name, silent ? NotificationManager.IMPORTANCE_LOW
                        : NotificationManager.IMPORTANCE_DEFAULT);
                if (silent || vibrate) ch.setSound(null, null);
                if ("double".equals(preset)) {
                    ch.setSound(alternateTone(ctx), ch.getAudioAttributes());
                    ch.setVibrationPattern(new long[]{0, 130, 130, 220});
                } else if (!silent) {
                    ch.setVibrationPattern(vibrate ? new long[]{0, 400} : new long[]{0, 100});
                }
                ch.enableVibration(!silent);
                nm.createNotificationChannel(ch);
                ch = nm.getNotificationChannel(id);
            } else if (!name.contentEquals(ch.getName())) {
                ch.setName(name);
                nm.createNotificationChannel(ch);
            }
            return ch;
        }
        return base;
    }

    static synchronized void clearProfile(Context ctx, String pid) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null || pid == null) return;
        for (StatusBarNotification n : nm.getActiveNotifications()) {
            if (pid.equals(n.getTag())) nm.cancel(pid, n.getId());
        }
    }

    static synchronized int post(Context ctx, JSONArray items) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        if (nm == null || items.length() == 0) return 0;
        JSONObject settings = Core.runJson(ctx, Core.cmd("settings"));
        if (settings.optJSONObject("notify") == null) return 0;
        createChannels(ctx, settings);
        String time = LocalTime.now().toString().substring(0, 5);
        int visibility = LockedActivity.lockEnabled(ctx) || mod(settings, "privacy")
                ? Notification.VISIBILITY_SECRET : Notification.VISIBILITY_PRIVATE;
        Set<String> saved = SyncJob.savedProfiles(ctx);
        if (saved == null) return 0;
        if (!allowed(ctx)) {
            Log.i(TAG, "notifications not allowed, dropping " + items.length());
            return 0;
        }
        int accent = color(ctx, "accent", 0xFFFFBA94);
        int posted = 0;
        for (int i = 0; i < items.length(); i++) {
            JSONObject it = items.optJSONObject(i);
            if (it == null) continue;
            String channel = it.optString("channel", "system");
            if (!known(channel) || (BRIEFING.equals(channel) && !mod(settings, BRIEFING))) continue;
            NotificationChannel ch = nm.getNotificationChannel(channel);
            if (ch == null || ch.getImportance() == NotificationManager.IMPORTANCE_NONE) continue;
            String key = it.optString("id", String.valueOf(i));
            String title = it.optString("title");
            String text = it.optString("text");
            String route = it.optString("route", "");
            String pid = it.optString("profile", "");
            if (!saved.contains(pid) || !route.startsWith("#/")) continue;
            JSONObject prefs = settings.optJSONObject("notify." + pid);
            if (quiet(settings, prefs, time) || (mod(settings, "privacy") && !it.optBoolean("private"))
                    || ("marks".equals(channel) && mod(settings, "gradeSpoilers") && !it.optBoolean("redacted"))) continue;
            if (!"system".equals(channel) && !BRIEFING.equals(channel)) {
                if (!enabled(settings, prefs, channel)) continue;
                ch = deliveryChannel(ctx, nm, settings, ch, it.optString("preset", ""));
                if (ch == null || ch.getImportance() == NotificationManager.IMPORTANCE_NONE) continue;
            }
            route += (route.indexOf('?') >= 0 ? "&" : "?") + "pid=" + Uri.encode(pid);
            int nid = (channel + "/" + key).hashCode();
            PendingIntent tap = PendingIntent.getActivity(ctx, nid, MainActivity.open(ctx, route),
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification n = new Notification.Builder(ctx, ch.getId())
                    .setSmallIcon(R.drawable.ic_notify)
                    .setColor(accent)
                    .setContentTitle(title)
                    .setContentText(text)
                    .setStyle(new Notification.BigTextStyle().bigText(text))
                    .setContentIntent(tap)
                    .setAutoCancel(true)
                    .setOnlyAlertOnce(true)
                    .setVisibility(visibility)
                    .setCategory(category(channel))
                    .setShowWhen(true)
                    .build();
            try {
                nm.notify(pid, nid, n);
                posted++;
            } catch (SecurityException e) {
                Log.w(TAG, "notify denied", e);
                break;
            }
        }
        return posted;
    }

    static boolean allowed(Context ctx) {
        NotificationManager nm = ctx.getSystemService(NotificationManager.class);
        return nm != null && nm.areNotificationsEnabled()
                && ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
    }

    private static String category(String channel) {
        switch (channel) {
            case "system": return Notification.CATEGORY_ERROR;
            case "komens": return Notification.CATEGORY_MESSAGE;
            case BRIEFING:
            case "classification":
            case "homeworkReminder":
            case "eventReminder": return Notification.CATEGORY_REMINDER;
            case "timetable":
            case "events": return Notification.CATEGORY_EVENT;
            default: return Notification.CATEGORY_STATUS;
        }
    }

    private static boolean known(String channel) {
        for (String id : IDS) if (id.equals(channel)) return true;
        return false;
    }

    static void saveColors(Context ctx, JSONObject colors) {
        ctx.getSharedPreferences(THEME, Context.MODE_PRIVATE).edit().putString("colors", colors.toString()).apply();
    }

    static JSONObject colors(Context ctx) {
        SharedPreferences p = ctx.getSharedPreferences(THEME, Context.MODE_PRIVATE);
        JSONObject o = Core.parse(p.getString("colors", "{}"));
        return o == null ? new JSONObject() : o;
    }

    static int color(Context ctx, String key, int def) {
        return parseColor(colors(ctx).optString(key), def);
    }

    static boolean savedDark(Context ctx) {
        return colors(ctx).optBoolean("dark", true);
    }

    static int parseColor(String s, int def) {
        if (s == null || s.isEmpty()) return def;
        String t = s.trim();
        if (t.length() == 9 && t.charAt(0) == '#') t = "#" + t.substring(7) + t.substring(1, 7);
        else if (t.length() == 4 && t.charAt(0) == '#') {
            t = "#" + t.charAt(1) + t.charAt(1) + t.charAt(2) + t.charAt(2) + t.charAt(3) + t.charAt(3);
        }
        try {
            return Color.parseColor(t);
        } catch (IllegalArgumentException e) {
            return def;
        }
    }
}

package sh.tesy.baka;

import android.Manifest;
import android.content.ContentProviderOperation;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.provider.CalendarContract;
import android.provider.CalendarContract.Calendars;
import android.provider.CalendarContract.Events;
import android.util.Base64;

import org.json.JSONArray;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

final class SchoolCalendar {
    private static final ZoneId SCHOOL = ZoneId.of("Europe/Prague");
    private static final String OWNED = Events.CALENDAR_ID + "=? AND " + Events.CUSTOM_APP_PACKAGE + "=? AND "
            + Events.DELETED + "=0 AND " + Events.RRULE + " IS NULL AND " + Events.RDATE + " IS NULL AND "
            + Events.ORIGINAL_ID + " IS NULL AND " + Events.CUSTOM_APP_URI;

    private SchoolCalendar() { }

    private static String hash(String value) throws Exception {
        byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
        return Base64.encodeToString(digest, Base64.NO_WRAP | Base64.NO_PADDING | Base64.URL_SAFE);
    }

    private static boolean right(JSONObject user, String module, String right) {
        JSONArray modules = user.optJSONArray("EnabledModules");
        for (int i = 0; modules != null && i < modules.length(); i++) {
            JSONObject m = modules.optJSONObject(i);
            if (m == null || !module.equalsIgnoreCase(m.optString("Module"))) continue;
            JSONArray rights = m.optJSONArray("Rights");
            for (int j = 0; rights != null && j < rights.length(); j++) if (right.equals(rights.optString(j))) return true;
        }
        return false;
    }

    private static boolean allowed(Context app, String pid, String action, JSONObject payload) throws Exception {
        JSONObject active = Core.runJson(app, Core.cmd("activeProfile"));
        if (pid == null || pid.isEmpty() || !pid.equals(active.optString("id")) || active.optBoolean("oneTime", true)) return false;
        JSONObject settings = Core.runJson(app, Core.cmd("settings"));
        if (!settings.optBoolean("mod.calendarExport") || settings.optBoolean("mod.safeMode") || settings.optBoolean("mod.privacy")) return false;
        JSONObject cached = Core.runJson(app, Core.cmd("peek").put("pid", pid).put("method", "GET").put("path", "/api/3/user").put("body", ""));
        JSONObject user = Core.parse(cached.optString("body"));
        if (user == null || !"student".equalsIgnoreCase(user.optString("UserType", active.optString("userType")))) return false;
        boolean timetable = right(user, "Timetable", "ShowTimetable");
        boolean homework = right(user, "Homeworks", "ShowHomeworks") || right(user, "Homework", "ShowHomeworks");
        if (!timetable && !homework) return false;
        if ("list".equals(action)) return true;
        JSONObject config = settings.optJSONObject("pluginData.calendarExport." + pid);
        JSONObject calendar = config == null ? null : config.optJSONObject("calendar");
        if (calendar == null || !calendar.getString("id").equals(payload.optString("id"))
                || !calendar.getString("token").equals(payload.optString("token"))) return false;
        if ("remove".equals(action)) return !config.optBoolean("auto");
        if (!"sync".equals(action) || (payload.getBoolean("automatic") && !config.optBoolean("auto"))) return false;
        String sources = payload.getString("sources");
        String available = (timetable ? "LT" : "") + (homework ? "H" : "") + (settings.optBoolean("mod.assessmentPlan") ? "P" : "");
        String selected = config.optString("sources");
        StringBuilder expected = new StringBuilder();
        for (int i = 0; i < available.length(); i++) {
            char type = available.charAt(i);
            if (selected.indexOf(type) >= 0) expected.append(type);
        }
        return !sources.isEmpty() && sources.contentEquals(expected);
    }

    // A provider can reuse a numeric calendar ID after an account is removed.
    private static JSONArray calendars(ContentResolver resolver, JSONObject selected) throws Exception {
        JSONArray out = new JSONArray();
        String[] columns = { Calendars._ID, Calendars.CALENDAR_DISPLAY_NAME, Calendars.ACCOUNT_NAME,
                Calendars.ACCOUNT_TYPE, Calendars.OWNER_ACCOUNT, Calendars.NAME };
        String where = Calendars.CALENDAR_ACCESS_LEVEL + ">=" + Calendars.CAL_ACCESS_CONTRIBUTOR;
        if (selected != null) where += " AND " + Calendars._ID + "=?";
        String[] args = selected == null ? null : new String[]{ selected.getString("id") };
        try (Cursor c = resolver.query(Calendars.CONTENT_URI, columns, where, args, null)) {
            if (c == null) throw new IllegalStateException("calendar_unavailable");
            while (c.moveToNext()) {
                String id = c.getString(0);
                String token = hash(new JSONArray().put(id).put(c.getString(2)).put(c.getString(3)).put(c.getString(4)).put(c.getString(5)).toString());
                if (selected != null && !token.equals(selected.optString("token"))) continue;
                String name = c.getString(1) == null ? id : c.getString(1);
                if (c.getString(2) != null && !name.equals(c.getString(2))) name += " · " + c.getString(2);
                out.put(new JSONObject().put("id", id).put("token", token).put("name", name));
            }
        }
        return out;
    }

    private static LocalDate day(long millis, boolean allDay) {
        return Instant.ofEpochMilli(millis).atZone(allDay ? ZoneOffset.UTC : SCHOOL).toLocalDate();
    }

    static synchronized String call(Context app, String action, String pid, JSONObject payload) throws Exception {
        if (app.checkSelfPermission(Manifest.permission.READ_CALENDAR) != PackageManager.PERMISSION_GRANTED
                || app.checkSelfPermission(Manifest.permission.WRITE_CALENDAR) != PackageManager.PERMISSION_GRANTED) return Core.error("denied");
        if (!allowed(app, pid, action, payload)) return Core.error("profile_changed");
        ContentResolver resolver = app.getContentResolver();
        JSONObject result = new JSONObject().put("ok", true);
        if ("list".equals(action)) return result.put("calendars", calendars(resolver, null)).toString();
        String id = payload.getString("id"), pkg = app.getPackageName();
        if (calendars(resolver, payload).length() != 1) return Core.error("calendar_unavailable");
        String prefix = "baka://school/" + hash(pid + ":" + payload.getString("token")) + "/";
        boolean remove = "remove".equals(action);
        LocalDate today = LocalDate.now(SCHOOL), until = today.plusDays(14 - today.getDayOfWeek().getValue());
        String sources = remove ? "LTHP" : payload.getString("sources");
        Set<String> days = new HashSet<>();
        Map<String, ContentValues> wanted = new HashMap<>();
        if (!remove) {
            if (!today.toString().equals(payload.getString("today"))) return Core.error("stale");
            JSONArray covered = payload.getJSONArray("days"), items = payload.getJSONArray("events");
            for (int i = 0; i < covered.length(); i++) days.add(covered.getString(i));
            for (int i = 0; i < items.length(); i++) {
                JSONObject item = items.getJSONObject(i);
                String source = item.getString("source"), key = item.getString("key");
                if (source.length() != 1 || !sources.contains(source) || key.isEmpty()) return Core.error("invalid_input");
                boolean allDay = "HP".contains(source);
                long start = item.getLong("start"), end = item.getLong("end");
                LocalDate date = day(start, allDay);
                if (date.isBefore(today) || date.isAfter(until) || end <= start || end - start > 86400000L
                        || (allDay ? start % 86400000L != 0 || end - start != 86400000L : !days.contains(date.toString()))) return Core.error("invalid_input");
                ContentValues values = new ContentValues();
                values.put(Events.TITLE, item.getString("title"));
                values.put(Events.EVENT_LOCATION, item.getString("location"));
                values.put(Events.DTSTART, start);
                values.put(Events.DTEND, end);
                values.put(Events.EVENT_TIMEZONE, allDay ? "UTC" : SCHOOL.getId());
                values.put(Events.ALL_DAY, allDay ? 1 : 0);
                wanted.put(prefix + source + "/" + hash(key), values);
            }
        }

        ArrayList<ContentProviderOperation> ops = new ArrayList<>();
        String[] columns = { Events._ID, Events.CUSTOM_APP_URI, Events.DTSTART, Events.DTEND, Events.ALL_DAY,
                Events.TITLE, Events.EVENT_LOCATION, Events.EVENT_TIMEZONE };
        String query = OWNED + " LIKE ? AND " + Events.DTSTART + ">=?";
        String[] args = { id, pkg, prefix + "%", String.valueOf(today.atStartOfDay(SCHOOL).toInstant().toEpochMilli()) };
        int deleted = 0;
        try (Cursor c = resolver.query(Events.CONTENT_URI, columns, query, args, null)) {
            if (c == null) return Core.error("calendar_unavailable");
            while (c.moveToNext()) {
                String uri = c.getString(1);
                if (!uri.startsWith(prefix) || !uri.substring(prefix.length()).matches("[LTHP]/[A-Za-z0-9_-]{43}")) continue;
                char source = uri.charAt(prefix.length());
                if (sources.indexOf(source) < 0) continue;
                LocalDate date = day(c.getLong(2), c.getInt(4) == 1);
                if (date.isBefore(today) || (!remove && date.isAfter(until))) continue;
                ContentValues values = wanted.remove(uri);
                ContentProviderOperation.Builder op;
                if (values == null) {
                    // A missing timetable day is not an authoritative cancellation.
                    if (!remove && (source == 'L' || source == 'T') && !days.contains(date.toString())) continue;
                    op = ContentProviderOperation.newDelete(Events.CONTENT_URI);
                    deleted++;
                } else {
                    if (c.getLong(2) == values.getAsLong(Events.DTSTART) && c.getLong(3) == values.getAsLong(Events.DTEND)
                            && c.getInt(4) == values.getAsInteger(Events.ALL_DAY) && values.getAsString(Events.TITLE).equals(c.getString(5))
                            && values.getAsString(Events.EVENT_LOCATION).equals(c.isNull(6) ? "" : c.getString(6))
                            && values.getAsString(Events.EVENT_TIMEZONE).equals(c.getString(7))) continue;
                    op = ContentProviderOperation.newUpdate(Events.CONTENT_URI).withValues(values);
                }
                ops.add(op.withSelection(Events._ID + "=? AND " + OWNED + "=?", new String[]{ c.getString(0), id, pkg, uri })
                        .withExpectedCount(1).build());
            }
        }
        for (Map.Entry<String, ContentValues> entry : wanted.entrySet()) {
            ops.add(ContentProviderOperation.newInsert(Events.CONTENT_URI).withValues(entry.getValue())
                    .withValue(Events.CALENDAR_ID, Long.parseLong(id)).withValue(Events.CUSTOM_APP_PACKAGE, pkg)
                    .withValue(Events.CUSTOM_APP_URI, entry.getKey()).withValue(Events.ACCESS_LEVEL, Events.ACCESS_PRIVATE).build());
        }
        if (!ops.isEmpty()) {
            if (!allowed(app, pid, action, payload) || !today.equals(LocalDate.now(SCHOOL))) return Core.error("stale");
            if (calendars(resolver, payload).length() != 1) return Core.error("calendar_unavailable");
            resolver.applyBatch(CalendarContract.AUTHORITY, ops);
        }
        return result.put("changed", ops.size() - deleted).put("removed", deleted).toString();
    }
}

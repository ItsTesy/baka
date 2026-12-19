package sh.tesy.baka;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.content.res.Configuration;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.text.SpannableString;
import android.text.style.StyleSpan;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.Locale;

public class TimetableWidget extends AppWidgetProvider {
    private static final String ACTION_REFRESH = "sh.tesy.baka.WIDGET_REFRESH";
    private static final String ACTION_CLOCK = "sh.tesy.baka.WIDGET_CLOCK";
    private static final int FIXED = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;

    static boolean pin(MainActivity activity) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(activity);
        if (mgr == null || !mgr.isRequestPinAppWidgetSupported()) return false;
        // Unlike dragging from the picker, requestPinAppWidget skips the configure step.
        Intent configure = new Intent(activity, WidgetConfigActivity.class)
                .setAction(AppWidgetManager.ACTION_APPWIDGET_CONFIGURE);
        PendingIntent callback = PendingIntent.getActivity(activity, 0, configure,
                PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_ONE_SHOT | PendingIntent.FLAG_CANCEL_CURRENT);
        try {
            return mgr.requestPinAppWidget(new ComponentName(activity, TimetableWidget.class), null, callback);
        } catch (IllegalStateException | SecurityException e) {
            return false;
        }
    }

    static SharedPreferences prefs(Context ctx) {
        return ctx.getSharedPreferences("timetable-widgets", Context.MODE_PRIVATE);
    }

    @Override public void onDeleted(Context ctx, int[] ids) {
        SharedPreferences.Editor edit = prefs(ctx).edit();
        for (int id : ids) edit.remove("pid." + id).remove("label." + id);
        edit.apply();
    }

    @Override public void onRestored(Context ctx, int[] oldIds, int[] newIds) {
        SharedPreferences p = prefs(ctx);
        SharedPreferences.Editor edit = p.edit();
        for (int id : oldIds) edit.remove("pid." + id).remove("label." + id);
        for (int i = 0; i < newIds.length; i++) {
            // A restore without preferences must not expose another account's timetable.
            edit.putString("pid." + newIds[i], p.getString("pid." + oldIds[i], "missing"));
            edit.putString("label." + newIds[i], p.getString("label." + oldIds[i], ""));
        }
        edit.apply();
        Bundle restored = new Bundle();
        restored.putBoolean(AppWidgetManager.OPTION_APPWIDGET_RESTORE_COMPLETED, true);
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        for (int id : newIds) mgr.updateAppWidgetOptions(id, restored);
    }

    @Override public void onDisabled(Context ctx) {
        ctx.getSystemService(AlarmManager.class).cancel(broadcast(ctx, ACTION_CLOCK));
    }

    @Override public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        update(ctx, true);
    }

    @Override public void onReceive(Context ctx, Intent intent) {
        if (ACTION_REFRESH.equals(intent.getAction())) {
            SyncJob.runOnce(ctx);
            update(ctx, false);
        } else if (ACTION_CLOCK.equals(intent.getAction())) {
            update(ctx, false);
        } else {
            super.onReceive(ctx, intent);
        }
    }

    private void update(Context ctx, boolean periodic) {
        PendingResult result = goAsync();
        Context app = ctx.getApplicationContext();
        Core.POOL.execute(() -> {
            try {
                render(app, periodic);
            } finally {
                result.finish();
            }
        });
    }

    static void refresh(Context ctx) {
        Context app = ctx.getApplicationContext();
        Core.POOL.execute(() -> render(app, false));
    }

    private static PendingIntent broadcast(Context ctx, String action) {
        return PendingIntent.getBroadcast(ctx, 0, new Intent(ctx, TimetableWidget.class).setAction(action), FIXED);
    }

    static final class Style {
        final Context strings;
        final int bg, surface, fg, dim, accent, peach, ink;
        final boolean light;

        Style(Context ctx, JSONObject settings) {
            Configuration c = new Configuration(ctx.getResources().getConfiguration());
            c.setLocale(Locale.forLanguageTag(settings.optString("language", "en")));
            strings = ctx.createConfigurationContext(c);
            String theme = settings.optString("theme", "bakalari-dark");
            boolean custom = theme.startsWith("custom:");
            boolean auto = theme.equals("auto") || theme.endsWith("-auto");
            light = custom ? !Notify.savedDark(ctx)
                    : auto ? (c.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_NO
                    : theme.endsWith("-light") || theme.equals("bakalari") || theme.equals("bakalari-2017") || theme.equals("bakalari-2020");
            boolean oled = !custom && (theme.equals("oled") || theme.endsWith("-oled"));
            bg = light ? 0xFFFFFAF7 : oled ? 0xFF000000 : ctx.getColor(R.color.w_bg);
            surface = light ? 0xFFF3ECE8 : ctx.getColor(R.color.w_surface);
            fg = light ? 0xFF211F23 : ctx.getColor(R.color.w_fg);
            dim = light ? 0xFF625C62 : ctx.getColor(R.color.w_dim);
            peach = ctx.getColor(R.color.w_peach);
            ink = ctx.getColor(R.color.w_ink);
            accent = light ? 0xFF8A4219 : peach;
        }
    }

    static synchronized void render(Context ctx, boolean periodic) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        if (mgr == null) return;
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, TimetableWidget.class));
        if (ids.length == 0) return;
        SharedPreferences prefs = prefs(ctx);
        JSONObject settings = Core.runJson(ctx, Core.cmd("settings"));
        Style style = new Style(ctx, settings);
        HashMap<String, JSONObject> schedules = new HashMap<>();
        int next = 1440;
        boolean sync = false;
        long cutoff = System.currentTimeMillis() - settings.optInt("syncMinutes", 30) * 60000L;
        for (int id : ids) {
            String pid = prefs.getString("pid." + id, "");
            JSONObject w = schedules.get(pid);
            if (w == null) {
                JSONObject cmd = Core.cmd("widget");
                try {
                    if (!pid.isEmpty()) cmd.put("pid", pid);
                } catch (JSONException e) {
                    throw new IllegalArgumentException(e);
                }
                w = Core.runJson(ctx, cmd);
                schedules.put(pid, w);
                next = Math.min(next, w.optInt("nextChange", 1440));
                if (periodic && w.has("pid") && !w.optBoolean("authRequired") && w.optLong("synced") < cutoff) sync = true;
            }
            mgr.updateAppWidget(id, build(ctx, style, id, prefs.getString("label." + id, ""), w));
        }
        // An inexact, non-waking alarm moves the highlight between periodic network updates.
        long at = LocalDate.now().atStartOfDay().plusMinutes(next).atZone(ZoneId.systemDefault()).toInstant().toEpochMilli();
        ctx.getSystemService(AlarmManager.class).set(AlarmManager.RTC, at, broadcast(ctx, ACTION_CLOCK));
        if (sync) SyncJob.runOnce(ctx);
    }

    private static RemoteViews build(Context ctx, Style s, int id, String label, JSONObject w) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_timetable);
        v.setColorStateList(R.id.w_root, "setBackgroundTintList", ColorStateList.valueOf(s.bg));
        for (int button : new int[]{R.id.w_refresh, R.id.w_config}) {
            v.setColorStateList(button, "setBackgroundTintList", ColorStateList.valueOf(s.surface));
            v.setColorStateList(button, "setImageTintList", ColorStateList.valueOf(s.fg));
        }
        boolean missing = w.optBoolean("missingProfile");
        String title = w.optString("title", s.strings.getString(R.string.widget_name));
        if (label.isEmpty()) label = w.optString("profileName");
        if (!label.isEmpty()) title += " · " + label;
        String sub = w.optString("subtitle");
        if (w.optBoolean("offline") && sub.isEmpty()) sub = s.strings.getString(R.string.w_offline);
        if (w.optBoolean("stale") && !w.optBoolean("offline") && !w.optBoolean("authRequired")) {
            sub = s.strings.getString(R.string.w_stale) + (sub.isEmpty() ? "" : " · " + sub);
        }
        v.setTextViewText(R.id.w_head, title);
        v.setTextColor(R.id.w_head, s.fg);
        v.setTextViewText(R.id.w_sub, sub);
        v.setTextColor(R.id.w_sub, w.optBoolean("stale") || w.optBoolean("offline") || w.optBoolean("authRequired") ? s.accent : s.dim);
        v.setViewVisibility(R.id.w_sub, sub.isEmpty() ? View.GONE : View.VISIBLE);
        v.setContentDescription(R.id.w_refresh, w.optString("refresh", s.strings.getString(R.string.w_refresh)));
        v.setViewVisibility(R.id.w_refresh, !w.has("pid") && w.has("rows") ? View.GONE : View.VISIBLE);
        v.setContentDescription(R.id.w_config, s.strings.getString(R.string.w_config));
        Intent config = new Intent(ctx, WidgetConfigActivity.class).setAction(AppWidgetManager.ACTION_APPWIDGET_CONFIGURE)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id);
        PendingIntent setup = PendingIntent.getActivity(ctx, id, config, FIXED);
        v.setOnClickPendingIntent(R.id.w_config, setup);
        v.setOnClickPendingIntent(R.id.w_refresh, broadcast(ctx, ACTION_REFRESH));
        String route = w.optString("route", "#/rozvrh");
        if (w.has("pid")) route += (route.contains("?") ? "&" : "?") + "pid=" + Uri.encode(w.optString("pid"));
        PendingIntent open = missing ? setup : PendingIntent.getActivity(ctx, id, MainActivity.open(ctx, route), FIXED);
        v.setOnClickPendingIntent(R.id.w_root, open);
        v.setOnClickPendingIntent(R.id.w_open, open);
        v.setOnClickPendingIntent(R.id.w_empty, open);
        String empty = missing ? s.strings.getString(R.string.w_missing)
                : w.optBoolean("invalid") || !w.has("rows") ? s.strings.getString(R.string.w_error) : w.optString("empty");
        v.setTextViewText(R.id.w_empty, empty);
        v.setTextColor(R.id.w_empty, s.fg);
        JSONArray rows = w.optJSONArray("rows");
        int count = rows == null ? 0 : rows.length();
        v.setViewVisibility(R.id.w_empty, count == 0 ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.w_rows, count == 0 ? View.GONE : View.VISIBLE);
        if (count == 0) {
            v.setRemoteAdapter(R.id.w_rows, new RemoteViews.RemoteCollectionItems.Builder().setViewTypeCount(1).build());
            return v;
        }

        // The explicit template leaves only the route extra for the individual list item.
        PendingIntent tap = PendingIntent.getActivity(ctx, id, MainActivity.open(ctx, null),
                PendingIntent.FLAG_MUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        v.setPendingIntentTemplate(R.id.w_rows, tap);
        RemoteViews.RemoteCollectionItems.Builder items = new RemoteViews.RemoteCollectionItems.Builder();
        int current = -1;
        for (int i = 0; i < count; i++) {
            JSONObject r = rows.optJSONObject(i);
            if (current < 0 && r.optBoolean("now")) current = i;
            String target = route;
            if (r.has("atom")) {
                String hour = r.isNull("hourId") ? "" : r.optString("hourId");
                target += "&hour=" + Uri.encode(hour) + "&atom=" + r.optInt("atom");
            }
            items.addItem(i, row(ctx, s, r, target));
        }
        v.setRemoteAdapter(R.id.w_rows, items.build());
        v.setScrollPosition(R.id.w_rows, Math.max(0, current));
        return v;
    }

    private static RemoteViews row(Context ctx, Style s, JSONObject r, String route) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_row);
        String state = r.optString("state");
        boolean quiet = state.equals("free") || state.equals("cancelled");
        boolean now = r.optBoolean("now");
        int dim = now ? s.ink : s.dim;
        String label = r.optString("label"), note = r.optString("note");
        if (now) label = s.strings.getString(R.string.w_now);
        if (!label.isEmpty()) note = label + (note.isEmpty() ? "" : " · " + note);
        String room = r.optString("room");
        SpannableString subject = new SpannableString(r.optString("subject"));
        if (now) subject.setSpan(new StyleSpan(Typeface.BOLD), 0, subject.length(), SpannableString.SPAN_EXCLUSIVE_EXCLUSIVE);
        v.setInt(R.id.r_box, "setBackgroundResource", now ? R.drawable.w_now : 0);
        String time = r.optString("time");
        v.setTextViewText(R.id.r_time, time.isEmpty() ? r.optString("hour") : time);
        v.setTextColor(R.id.r_time, dim);
        v.setTextViewText(R.id.r_text, subject);
        v.setTextColor(R.id.r_text, now || quiet ? dim : s.fg);
        v.setTextViewText(R.id.r_room, room);
        v.setTextColor(R.id.r_room, dim);
        v.setViewVisibility(R.id.r_room, room.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.r_note, note);
        v.setTextColor(R.id.r_note, now || quiet ? dim : s.accent);
        v.setViewVisibility(R.id.r_note, note.isEmpty() ? View.GONE : View.VISIBLE);
        v.setOnClickFillInIntent(R.id.r_box, new Intent().putExtra(MainActivity.EXTRA_ROUTE, route));
        return v;
    }
}

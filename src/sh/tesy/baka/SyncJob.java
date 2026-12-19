package sh.tesy.baka;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

public class SyncJob extends JobService {
    private static final String TAG = "baka.sync";
    private static final int PERIODIC = 1;
    private static final int ONCE = 2;
    private static final Object LOCK = new Object();
    private final ConcurrentHashMap<Integer, JobParameters> active = new ConcurrentHashMap<>();

    @Override
    public boolean onStartJob(JobParameters params) {
        Context app = getApplicationContext();
        int id = params.getJobId();
        active.put(id, params);
        Core.POOL.execute(() -> {
            try {
                synchronized (LOCK) {
                    if (active.get(id) != params) return;
                    JSONObject r = runSync(app, id == ONCE);
                    if (!r.optBoolean("ok")) Log.w(TAG, "sync failed");
                }
            } finally {
                if (active.remove(id, params)) jobFinished(params, false);
            }
        });
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return active.remove(params.getJobId()) != null && params.getJobId() == ONCE;
    }

    static JSONObject runSync(Context ctx, boolean manual) {
        synchronized (LOCK) {
            JSONObject cmd = Core.cmd("sync");
            try {
                cmd.put("manual", manual);
                cmd.put("briefingAllowed", Notify.briefingAllowed(ctx));
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
            JSONObject r = Core.runJson(ctx, cmd);
            JSONArray items = r.optJSONArray("notifications");
            int posted = items == null ? 0 : Notify.post(ctx, items);
            // A pinned widget may show a different profile than the active one.
            TimetableWidget.refresh(ctx);
            try {
                r.put("notified", posted);
            } catch (JSONException ignored) { }
            return r;
        }
    }

    static synchronized void schedule(Context ctx) {
        Context app = ctx.getApplicationContext();
        JobScheduler js = app.getSystemService(JobScheduler.class);
        if (js == null) return;
        Set<String> profiles = savedProfiles(app);
        JSONObject settings = Core.runJson(app, Core.cmd("settings"));
        if (profiles == null || !settings.has("notify")) return;
        try {
            if (profiles.isEmpty()) js.cancel(ONCE);
            if (!Notify.anyEnabled(settings, profiles)) {
                js.cancel(PERIODIC);
                return;
            }
            long interval = Math.max(15, settings.optInt("syncMinutes", 30)) * 60_000L;
            JobInfo cur = js.getPendingJob(PERIODIC);
            if (cur != null && cur.isPeriodic() && cur.getIntervalMillis() == interval) return;
            JobInfo job = new JobInfo.Builder(PERIODIC, new ComponentName(app, SyncJob.class))
                    .setPeriodic(interval)
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPersisted(true)
                    .build();
            if (js.schedule(job) != JobScheduler.RESULT_SUCCESS) Log.w(TAG, "periodic schedule rejected");
        } catch (IllegalStateException | SecurityException e) {
            Log.w(TAG, "periodic schedule unavailable", e);
        }
    }

    static synchronized void runOnce(Context ctx) {
        Context app = ctx.getApplicationContext();
        JobScheduler js = app.getSystemService(JobScheduler.class);
        if (js == null) return;
        try {
            if (js.getPendingJob(ONCE) != null) return;
            JobInfo job = new JobInfo.Builder(ONCE, new ComponentName(app, SyncJob.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .build();
            if (js.schedule(job) != JobScheduler.RESULT_SUCCESS) Log.w(TAG, "one-shot schedule rejected");
        } catch (IllegalStateException | SecurityException e) {
            Log.w(TAG, "one-shot schedule unavailable", e);
        }
    }

    static Set<String> savedProfiles(Context ctx) {
        try {
            JSONArray profiles = new JSONArray(Core.run(ctx, Core.cmd("profiles")));
            Set<String> saved = new HashSet<>();
            for (int i = 0; i < profiles.length(); i++) {
                JSONObject p = profiles.getJSONObject(i);
                if (!p.optBoolean("oneTime")) saved.add(p.getString("id"));
            }
            return saved;
        } catch (JSONException e) {
            // An unavailable vault isn't a logout. Keep the persisted job.
            return null;
        }
    }
}

package sh.tesy.baka;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class BootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context ctx, Intent intent) {
        String a = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(a) && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)) return;
        PendingResult pr = goAsync();
        Context app = ctx.getApplicationContext();
        Core.POOL.execute(() -> {
            try {
                SyncJob.schedule(app);
                TimetableWidget.refresh(app);
            } finally {
                pr.finish();
            }
        });
    }
}

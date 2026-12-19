package sh.tesy.baka;

import android.app.Activity;
import android.content.Context;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.view.View;
import android.view.WindowManager;
import android.widget.Toast;

import org.json.JSONException;
import org.json.JSONObject;

abstract class LockedActivity extends Activity {
    private static final int AUTH = BiometricManager.Authenticators.BIOMETRIC_STRONG
            | BiometricManager.Authenticators.DEVICE_CREDENTIAL;
    private static final String OK = "{\"ok\":true}";
    private static final String CANCELLED = "{\"ok\":false,\"cancelled\":true}";
    private boolean created, unlocked, resumed, protectedContent;
    private Bundle saved;
    private CancellationSignal challenge;

    static boolean lockEnabled(Context context) {
        return context.getSharedPreferences("host", MODE_PRIVATE).getBoolean("appLock", false);
    }

    protected abstract void onUnlockedCreate(Bundle state);
    protected void onUnlockedResume() { }

    @Override protected final void onCreate(Bundle state) {
        super.onCreate(state);
        saved = state;
        if (lockEnabled(this)) protect(true);
        else createContent();
    }

    private void createContent() {
        if (created) return;
        created = true;
        onUnlockedCreate(saved);
        saved = null;
    }

    private void protect(boolean on) {
        protectedContent = on;
        if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
    }

    final boolean accessible() { return resumed && unlocked && !isFinishing() && !isDestroyed(); }

    private void reveal() {
        unlocked = true;
        if (!accessible()) return;
        createContent();
        if (isFinishing()) return;
        findViewById(android.R.id.content).setVisibility(View.VISIBLE);
        onUnlockedResume();
    }

    @Override protected final void onResume() {
        super.onResume();
        resumed = true;
        if (challenge != null) return;
        if (unlocked || !lockEnabled(this)) {
            reveal();
            return;
        }
        JSONObject settings = Core.runJson(this, Core.cmd("settings"));
        protect(!settings.optBoolean("mod.safeMode"));
        if (protectedContent) authenticate(R.string.unlock_baka, this::reveal, this::finish);
        else reveal();
    }

    @Override protected void onPause() {
        resumed = false;
        if (protectedContent && created) findViewById(android.R.id.content).setVisibility(View.INVISIBLE);
        super.onPause();
    }

    @Override protected void onStop() {
        unlocked = false;
        super.onStop();
    }

    @Override protected void onDestroy() {
        // Android can stop us while displaying its own full-screen credential challenge
        if (challenge != null) {
            CancellationSignal active = challenge;
            challenge = null;
            active.cancel();
        }
        super.onDestroy();
    }

    private void authenticate(int title, Runnable success, Runnable cancel) {
        if (getSystemService(BiometricManager.class).canAuthenticate(AUTH) != BiometricManager.BIOMETRIC_SUCCESS) {
            Toast.makeText(this, R.string.lock_unavailable, Toast.LENGTH_LONG).show();
            cancel.run();
            return;
        }
        final CancellationSignal token = new CancellationSignal();
        challenge = token;
        new BiometricPrompt.Builder(this).setTitle(getString(title)).setAllowedAuthenticators(AUTH).build()
                .authenticate(token, getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
            private void complete(boolean verified) {
                if (challenge != token) return;
                challenge = null;
                if (isFinishing() || isDestroyed()) return;
                if (verified) success.run();
                else cancel.run();
                if (!unlocked) {
                    if (verified) reveal();
                    else finish();
                } else if (accessible()) findViewById(android.R.id.content).setVisibility(View.VISIBLE);
            }

            @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result) {
                complete(true);
            }

            @Override public void onAuthenticationError(int code, CharSequence error) {
                if (challenge == token && code != BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED
                        && code != BiometricPrompt.BIOMETRIC_ERROR_CANCELED) {
                    Toast.makeText(LockedActivity.this, error, Toast.LENGTH_LONG).show();
                }
                complete(false);
            }
        });
    }

    final void changeLock(Bridge bridge, String id, String action) {
        if (!accessible() || challenge != null) {
            bridge.answer(id, CANCELLED);
            return;
        }
        boolean enabled = lockEnabled(this);
        boolean pause = "pause".equals(action);
        boolean enable = "enable".equals(action);
        boolean safeChange = pause || "resume".equals(action);
        if ("lock".equals(action) && protectedContent) {
            bridge.answer(id, OK);
            unlocked = false;
            findViewById(android.R.id.content).setVisibility(View.INVISIBLE);
            authenticate(R.string.unlock_baka, this::reveal, this::finish);
            return;
        }
        JSONObject settings = Core.runJson(this, Core.cmd("settings"));
        if (settings.has("login.oneTime") || !settings.optBoolean("ok", true)
                || (!safeChange && (settings.optBoolean("mod.safeMode") || (!enable && !"disable".equals(action))))) {
            bridge.answer(id, Core.error("unavailable"));
            return;
        }
        Runnable apply = () -> {
            if (safeChange) {
                JSONObject cmd = Core.cmd("setSetting");
                try {
                    cmd.put("key", "mod.safeMode").put("value", pause);
                } catch (JSONException e) {
                    bridge.answer(id, Core.error("invalid"));
                    return;
                }
                JSONObject result = Core.runJson(this, cmd);
                if (result.optBoolean("ok")) {
                    protect(enabled && !pause);
                    Core.POOL.execute(() -> SyncJob.schedule(getApplicationContext()));
                }
                bridge.answer(id, result.toString());
            } else {
                boolean ok = getSharedPreferences("host", MODE_PRIVATE).edit().putBoolean("appLock", enable).commit();
                protect(lockEnabled(this));
                bridge.answer(id, ok ? OK : Core.error("save"));
            }
        };
        if (safeChange && !enabled) apply.run();
        else authenticate(safeChange ? (pause ? R.string.pause_lock : R.string.resume_lock)
                : (enable ? R.string.enable_lock : R.string.disable_lock), apply, () -> bridge.answer(id, CANCELLED));
    }
}

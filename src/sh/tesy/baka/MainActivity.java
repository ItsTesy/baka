package sh.tesy.baka;

import android.Manifest;
import android.animation.ValueAnimator;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends LockedActivity {
    static final String EXTRA_ROUTE = "route";
    final TransferFiles transfers = new TransferFiles();
    final StyleFiles styles = new StyleFiles();
    static final int REQ_IMAGE = 43;
    private static final int REQ_NOTIFY = 42;
    private static final int REQ_CALENDAR = 44;
    private String calendarRequest;
    private static final String START = "file:///android_asset/index.html";

    private WebView web;
    private Bridge bridge;
    private boolean pageLoaded;
    private String pendingRoute = "";
    private String insetsJson = "{\"top\":0,\"bottom\":0,\"left\":0,\"right\":0}";
    private OnBackInvokedCallback backCallback;
    private final ValueAnimator.DurationScaleChangeListener motionListener = scale -> {
        WebView view = web;
        if (view != null) view.post(view::requestApplyInsets);
    };

    @Override
    protected void onUnlockedCreate(Bundle state) {
        pendingRoute = routeOf(getIntent());

        Window w = getWindow();
        w.setDecorFitsSystemWindows(false);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.setNavigationBarContrastEnforced(false);
        w.setStatusBarContrastEnforced(false);

        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags
                & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);
        web = new WebView(this);
        int bg = Notify.color(this, "bg", 0xFF000000);
        web.setBackgroundColor(bg);
        w.getDecorView().setBackgroundColor(bg);
        applyBarAppearance(Notify.savedDark(this));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setTextZoom(100);

        web.setWebViewClient(new HostClient());
        web.setOnApplyWindowInsetsListener(this::onInsets);
        ValueAnimator.registerDurationScaleChangeListener(motionListener);
        bridge = new Bridge(this, web);
        web.addJavascriptInterface(bridge, "Android");
        setContentView(web);
        web.loadUrl(START);

        backCallback = this::onBack;
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);

        Notify.channels(this);
        askNotificationsOnce();
        Core.POOL.execute(() -> SyncJob.schedule(getApplicationContext()));
    }

    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        String r = routeOf(i);
        if (r.isEmpty()) return;
        pendingRoute = r;
        if (accessible()) dispatchRoute();
    }

    private void dispatchRoute() {
        if (pageLoaded && !pendingRoute.isEmpty()) {
            js("window.BK && BK.onRoute && BK.onRoute(" + JSONObject.quote(takeLaunchRoute()) + ")");
        }
    }

    @Override
    protected void onUnlockedResume() {
        dispatchRoute();
        if (pageLoaded) js("window.BK && BK.onResume && BK.onResume()");
        TimetableWidget.refresh(this);
    }

    @Override
    protected void onPause() {
        if (pageLoaded && web != null) web.evaluateJavascript("window.BK && BK.events.emit('pause')", null);
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (backCallback != null) getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        if (bridge != null) bridge.detach();
        if (bridge != null && !isChangingConfigurations()) Core.run(getApplicationContext(), Core.cmd("endOneTime"));
        if (web != null) {
            ValueAnimator.unregisterDurationScaleChangeListener(motionListener);
            web.removeJavascriptInterface("Android");
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == TransferFiles.REQUEST) transfers.onResult(this, res, data);
        else if (req == StyleFiles.REQUEST) styles.onResult(this, res, data);
        else if (req != REQ_IMAGE) Files.onPicked(this, req, res, data);
        if (req == REQ_IMAGE) ImagePick.onPicked(this, res == RESULT_OK && data != null ? data.getData() : null);
    }

    private void onBack() {
        if (web == null || !pageLoaded) {
            finish();
            return;
        }
        web.evaluateJavascript("(function(){try{return !!(window.BK&&BK.onBack&&BK.onBack()===true)}catch(e){return false}})()",
                v -> {
                    if (!"true".equals(v)) finish();
                });
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration config) {
        super.onConfigurationChanged(config);
        if (web != null) web.requestApplyInsets();
    }

    private WindowInsets onInsets(View v, WindowInsets in) {
        android.graphics.Insets bars = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
        android.graphics.Insets ime = in.getInsets(WindowInsets.Type.ime());
        float d = getResources().getDisplayMetrics().density;
        JSONObject o = new JSONObject();
        try {
            o.put("top", Math.round(bars.top / d));
            o.put("bottom", Math.round(Math.max(bars.bottom, ime.bottom) / d));
            o.put("left", Math.round(bars.left / d));
            o.put("right", Math.round(bars.right / d));
            o.put("keyboard", ime.bottom > bars.bottom);
            o.put("reduceMotion", !ValueAnimator.areAnimatorsEnabled());
            android.content.res.Configuration config = getResources().getConfiguration();
            o.put("fontScale", config.fontScale);
            o.put("nightMode", config.isNightModeActive());
        } catch (JSONException ignored) { }
        String json = o.toString();
        if (!json.equals(insetsJson)) {
            insetsJson = json;
            if (pageLoaded) pushInsets();
        }
        return WindowInsets.CONSUMED;
    }

    private void pushInsets() {
        js("window.BK && BK.onInsets && BK.onInsets(" + JSONObject.quote(insetsJson) + ")");
    }

    String insets() {
        return insetsJson;
    }

    synchronized String takeLaunchRoute() {
        String r = pendingRoute;
        pendingRoute = "";
        return r;
    }

    void applyThemeColors(int bg, boolean dark) {
        runOnUiThread(() -> {
            if (web != null) web.setBackgroundColor(bg);
            getWindow().getDecorView().setBackgroundColor(bg);
            applyBarAppearance(dark);
        });
    }

    private void applyBarAppearance(boolean dark) {
        WindowInsetsController c = getWindow().getInsetsController();
        if (c == null) return;
        int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        c.setSystemBarsAppearance(dark ? 0 : light, light);
    }

    private boolean calendarAllowed() {
        return checkSelfPermission(Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED
                && checkSelfPermission(Manifest.permission.WRITE_CALENDAR) == PackageManager.PERMISSION_GRANTED;
    }

    void requestCalendar(String id) {
        if (!accessible() || calendarRequest != null) {
            bridge.answer(id, Core.error("busy"));
        } else if (calendarAllowed()) {
            bridge.answer(id, "{\"ok\":true}");
        } else {
            calendarRequest = id;
            requestPermissions(new String[]{Manifest.permission.READ_CALENDAR, Manifest.permission.WRITE_CALENDAR}, REQ_CALENDAR);
        }
    }

    @Override
    public void onRequestPermissionsResult(int req, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(req, permissions, results);
        if (req == REQ_CALENDAR && calendarRequest != null) {
            bridge.answer(calendarRequest, calendarAllowed() ? "{\"ok\":true}" : Core.error("denied"));
            calendarRequest = null;
        }
    }

    void requestNotifications() {
        runOnUiThread(() -> {
            if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) {
                return;
            }
            SharedPreferences p = getSharedPreferences("host", MODE_PRIVATE);
            boolean asked = p.getBoolean("notifyAsked", false);
            if (!asked || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
                p.edit().putBoolean("notifyAsked", true).apply();
                requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY);
            } else {
                Intent i = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                        .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
                try {
                    startActivity(i);
                } catch (android.content.ActivityNotFoundException e) {
                    Log.w("baka", "no notification settings screen", e);
                }
            }
        });
    }

    private void askNotificationsOnce() {
        SharedPreferences p = getSharedPreferences("host", MODE_PRIVATE);
        if (p.getBoolean("notifyAsked", false)) return;
        if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED) return;
        p.edit().putBoolean("notifyAsked", true).apply();
        requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQ_NOTIFY);
    }

    void js(String code) {
        WebView v = web;
        if (v == null) return;
        v.post(() -> {
            if (web != null) web.evaluateJavascript(code, null);
        });
    }

    static String routeOf(Intent i) {
        if (i == null) return "";
        String r = i.getStringExtra(EXTRA_ROUTE);
        return r != null && r.startsWith("#/") ? r : "";
    }

    static Intent open(android.content.Context ctx, String route) {
        Intent i = new Intent(ctx, MainActivity.class)
                .setAction(Intent.ACTION_VIEW)
                .setData(Uri.parse("baka://open/" + Uri.encode(route == null ? "" : route)))
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (route != null && route.startsWith("#/")) i.putExtra(EXTRA_ROUTE, route);
        return i;
    }

    private final class HostClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            Uri u = req.getUrl();
            String url = u.toString();
            if (START.equals(url) || url.startsWith(START + "#")) return false;
            String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase(java.util.Locale.ROOT);
            if (!req.isForMainFrame()) return true;
            if (scheme.equals("http") || scheme.equals("https")) bridge.openWeb(url, "");
            else if (scheme.equals("mailto") || scheme.equals("tel")) bridge.openExternal(url);
            return true;
        }

        @Override
        public void onPageFinished(WebView v, String url) {
            if (!url.startsWith(START)) return;
            pageLoaded = true;
            pushInsets();
        }

        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
            Log.e("baka", "renderer gone, crashed=" + detail.didCrash());
            if (v == web) {
                web = null;
                pageLoaded = false;
                ((android.view.ViewGroup) v.getParent()).removeView(v);
                v.destroy();
                recreate();
            }
            return true;
        }
    }
}

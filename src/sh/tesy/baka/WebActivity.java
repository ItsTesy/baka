package sh.tesy.baka;

import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Insets;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.text.TextUtils;
import android.util.Log;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.CookieManager;
import android.webkit.URLUtil;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.ImageButton;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

import javax.net.ssl.HttpsURLConnection;

public class WebActivity extends LockedActivity {
    static final String EXTRA_URL = "url";
    static final String EXTRA_TITLE = "title";

    private WebView web;
    private TextView site;
    private TextView titleView;
    private ProgressBar progress;
    private LinearLayout errorView;
    private OnBackInvokedCallback backCallback;
    private URI origin;
    private String language;
    private AlertDialog downloadPrompt;
    private boolean downloading;

    @Override
    protected void onUnlockedCreate(Bundle state) {
        String url = getIntent().getStringExtra(EXTRA_URL);
        origin = https(url);
        if (origin == null) {
            finish();
            return;
        }
        language = Core.runJson(this, Core.cmd("settings")).optString("language", "en");

        int bg = Notify.color(this, "bg", 0xFF141418);
        int surface = Notify.color(this, "surface", 0xFF25252A);
        int text = Notify.color(this, "text", 0xFFF5F4F2);
        int accent = Notify.color(this, "accent", 0xFFFFBA94);
        boolean dark = Notify.savedDark(this);

        Window w = getWindow();
        w.setDecorFitsSystemWindows(false);
        w.setStatusBarColor(Color.TRANSPARENT);
        w.setNavigationBarColor(Color.TRANSPARENT);
        w.setNavigationBarContrastEnforced(false);
        w.getDecorView().setBackgroundColor(surface);
        WindowInsetsController ic = w.getInsetsController();
        if (ic != null) {
            int light = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            ic.setSystemBarsAppearance(dark ? 0 : light, light);
        }

        float d = getResources().getDisplayMetrics().density;
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(surface);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setGravity(Gravity.CENTER_VERTICAL);
        bar.setMinimumHeight(Math.round(56 * d));

        ImageButton close = new ImageButton(this, null, android.R.attr.borderlessButtonStyle);
        close.setImageResource(R.drawable.ic_close);
        close.setColorFilter(text);
        close.setContentDescription(tr("Close", "Zavřít", "Закрити", "Đóng"));
        int pad = Math.round(16 * d);
        close.setPadding(pad, pad, pad, pad);
        close.setOnClickListener(v -> finish());
        bar.addView(close, new LinearLayout.LayoutParams(Math.round(56 * d), Math.round(56 * d)));

        LinearLayout labels = new LinearLayout(this);
        labels.setOrientation(LinearLayout.VERTICAL);
        site = new TextView(this);
        site.setTextColor(text);
        site.setTextSize(TypedValue.COMPLEX_UNIT_SP, 16);
        site.setTypeface(Typeface.DEFAULT_BOLD);
        site.setSingleLine(true);
        site.setTextDirection(View.TEXT_DIRECTION_LTR);
        site.setEllipsize(TextUtils.TruncateAt.START);
        labels.addView(site);
        titleView = new TextView(this);
        titleView.setTextColor(text);
        titleView.setAlpha(.8f);
        titleView.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        titleView.setSingleLine(true);
        titleView.setEllipsize(TextUtils.TruncateAt.END);
        labels.addView(titleView);
        showSite(url);
        bar.addView(labels, new LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f));

        ImageButton more = new ImageButton(this, null, android.R.attr.borderlessButtonStyle);
        more.setImageResource(R.drawable.ic_web_more);
        more.setColorFilter(text);
        more.setContentDescription(tr("Page options", "Možnosti stránky", "Параметри сторінки", "Tùy chọn trang"));
        more.setPadding(pad, pad, pad, pad);
        more.setOnClickListener(this::pageMenu);
        bar.addView(more, new LinearLayout.LayoutParams(Math.round(56 * d), Math.round(56 * d)));
        root.addView(bar, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT));

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setIndeterminate(false);
        progress.setMax(100);
        progress.setProgressTintList(android.content.res.ColorStateList.valueOf(accent));
        root.addView(progress, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, Math.round(3 * d)));

        web = new WebView(this);
        web.setBackgroundColor(bg);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setGeolocationEnabled(false);
        s.setBuiltInZoomControls(true);
        s.setDisplayZoomControls(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, false);

        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if ("https".equalsIgnoreCase(u.getScheme())) return false;
                if (!req.isForMainFrame()) return true;
                if ("http".equalsIgnoreCase(u.getScheme()) && "GET".equals(req.getMethod())) {
                    String secure = u.buildUpon().scheme("https").build().toString();
                    if (https(secure) != null) v.loadUrl(secure);
                } else if (req.hasGesture() && ("mailto".equalsIgnoreCase(u.getScheme())
                        || "tel".equalsIgnoreCase(u.getScheme()))) {
                    external(u);
                }
                return true;
            }

            @Override public void onPageStarted(WebView v, String address, Bitmap icon) {
                showSite(address);
                errorView.setVisibility(View.GONE);
                v.setVisibility(View.VISIBLE);
            }

            @Override public void onPageFinished(WebView v, String address) {
                showSite(v.getUrl());
            }

            @Override public void onReceivedError(WebView v, WebResourceRequest req, WebResourceError error) {
                if (!req.isForMainFrame()) return;
                // chromium's error page includes the full one-time login url
                v.setVisibility(View.GONE);
                errorView.setVisibility(View.VISIBLE);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onProgressChanged(WebView v, int p) {
                progress.setProgress(p);
                progress.setVisibility(p >= 100 ? View.INVISIBLE : View.VISIBLE);
            }
        });
        web.setDownloadListener((target, ua, disposition, mime, length) -> confirmDownload(target, ua, disposition, mime));
        root.addView(web, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));

        errorView = new LinearLayout(this);
        errorView.setOrientation(LinearLayout.VERTICAL);
        errorView.setGravity(Gravity.CENTER);
        errorView.setPadding(pad, pad, pad, pad);
        errorView.setVisibility(View.GONE);
        TextView message = new TextView(this);
        message.setTextColor(text);
        message.setGravity(Gravity.CENTER);
        message.setTextSize(TypedValue.COMPLEX_UNIT_SP, 18);
        message.setText(tr("Couldn’t load this page.", "Stránku se nepodařilo načíst.",
                "Не вдалося завантажити сторінку.", "Không tải được trang này."));
        errorView.addView(message);
        Button retry = new Button(this, null, android.R.attr.borderlessButtonStyle);
        retry.setText(tr("Try again", "Zkusit znovu", "Спробувати ще раз", "Thử lại"));
        retry.setTextColor(accent);
        retry.setAllCaps(false);
        retry.setMinHeight(Math.round(48 * d));
        retry.setOnClickListener(v -> web.reload());
        errorView.addView(retry);
        root.addView(errorView, new LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f));

        root.setOnApplyWindowInsetsListener((v, in) -> {
            Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            Insets ime = in.getInsets(WindowInsets.Type.ime());
            v.setPadding(i.left, i.top, i.right, Math.max(i.bottom, ime.bottom));
            return WindowInsets.CONSUMED;
        });
        setContentView(root);

        backCallback = () -> {
            if (web != null && web.canGoBack()) web.goBack();
            else finish();
        };
        getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback);

        if (state == null || web.restoreState(state) == null) web.loadUrl(url);
    }

    @Override protected void onPause() {
        if (downloadPrompt != null && lockEnabled(this)) downloadPrompt.dismiss();
        super.onPause();
    }

    private String tr(String en, String cs, String uk, String vi) {
        switch (language) {
            case "cs": return cs;
            case "uk": return uk;
            case "vi": return vi;
            default: return en;
        }
    }

    private void toast(String message) {
        Toast.makeText(getApplicationContext(), message, Toast.LENGTH_LONG).show();
    }

    private void showSite(String address) {
        URI page = https(address);
        site.setText(page == null ? "" : page.getRawAuthority());
        String title = trusted(page) ? getIntent().getStringExtra(EXTRA_TITLE) : null;
        titleView.setText(title);
        titleView.setVisibility(TextUtils.isEmpty(title) ? View.GONE : View.VISIBLE);
    }

    private void pageMenu(View anchor) {
        PopupMenu menu = new PopupMenu(this, anchor);
        menu.getMenu().add(tr("Reload", "Obnovit", "Оновити", "Tải lại"))
                .setOnMenuItemClickListener(item -> { web.reload(); return true; });
        URI page = https(web.getUrl());
        if (page != null && !page.getPath().toLowerCase(Locale.ROOT).contains("/api/3/login/")) {
            menu.getMenu().add(tr("Open in browser", "Otevřít v prohlížeči", "Відкрити в браузері", "Mở trong trình duyệt"))
                    .setOnMenuItemClickListener(item -> { external(Uri.parse(page.toString())); return true; });
            if (web.isShown() && web.getProgress() == 100) {
                menu.getMenu().add(tr("Print", "Tisk", "Друк", "In"))
                        .setOnMenuItemClickListener(item -> { printPage(); return true; });
            }
        }
        menu.show();
    }

    private void printPage() {
        PrintManager manager = getSystemService(PrintManager.class);
        String name = Files.safeName((titleView.getVisibility() == View.VISIBLE ? titleView : site).getText().toString());
        try {
            if (manager != null && manager.print(name, web.createPrintDocumentAdapter(name),
                    new PrintAttributes.Builder().build()) != null) return;
        } catch (IllegalStateException | SecurityException | ActivityNotFoundException e) {
            Log.w("baka.web", "cannot start print service");
        }
        toast(tr("Printing is unavailable.", "Tisk není dostupný.", "Друк недоступний.", "Không thể in."));
    }

    static URI https(String url) {
        if (url == null) return null;
        try {
            URI u = new URI(url);
            if ("https".equalsIgnoreCase(u.getScheme()) && u.getHost() != null
                    && u.getRawUserInfo() == null && u.getPort() <= 65535) return u;
        } catch (URISyntaxException ignored) { }
        return null;
    }

    private static int port(URI uri) {
        return uri.getPort() < 0 ? 443 : uri.getPort();
    }

    private boolean trusted(URI uri) {
        return origin != null && uri != null && origin.getHost().equalsIgnoreCase(uri.getHost())
                && port(origin) == port(uri);
    }

    private void confirmDownload(String url, String ua, String disposition, String type) {
        if (web == null || downloadPrompt != null) return;
        if (downloading) {
            toast(tr("A download is in progress.", "Probíhá stahování.", "Триває завантаження.", "Đang tải tệp."));
            return;
        }
        URI target = https(url);
        if (!trusted(target) || !trusted(https(web.getUrl()))) {
            toast(tr("Only secure downloads from this site are allowed.",
                    "Stahovat lze jen přes HTTPS z této stránky.",
                    "Дозволено лише захищені завантаження з цього сайту.",
                    "Chỉ cho phép tải tệp qua HTTPS từ trang này."));
            return;
        }
        String mime = Files.safeMime(type);
        // Never derive a public filename from a login token or a signed URL.
        String name = Files.safeName(URLUtil.guessFileName("download", disposition, mime));
        String save = tr("Save", "Uložit", "Зберегти", "Lưu");
        downloadPrompt = new AlertDialog.Builder(this)
                .setTitle(tr("Save to Downloads/Baka?", "Uložit do Stažené/Baka?",
                        "Зберегти в Завантаження/Baka?", "Lưu vào Tệp tải xuống/Baka?"))
                .setMessage(target.getHost() + "\n" + name)
                .setNegativeButton(android.R.string.cancel, null)
                .setPositiveButton(save, (dialog, which) -> startDownload(target, ua, name, mime))
                .setOnDismissListener(dialog -> downloadPrompt = null)
                .show();
    }

    private void startDownload(URI target, String ua, String name, String mime) {
        if (web == null || !trusted(https(web.getUrl()))) {
            downloadFailed();
            return;
        }
        String cookies = CookieManager.getInstance().getCookie(target.toString());
        Context app = getApplicationContext();
        downloading = true;
        toast(tr("Downloading file…", "Stahuji soubor…", "Завантаження файлу…", "Đang tải tệp…"));
        Core.POOL.execute(() -> {
            boolean saved = fetch(app, target, ua, cookies, name, mime);
            runOnUiThread(() -> {
                downloading = false;
                if (saved) toast(tr("Saved to Downloads/Baka.", "Uloženo do Stažené/Baka.",
                        "Збережено в Завантаження/Baka.", "Đã lưu vào Tệp tải xuống/Baka."));
                else downloadFailed();
            });
        });
    }

    private void downloadFailed() {
        toast(tr("Could not save the file.", "Soubor se nepodařilo uložit.",
                "Не вдалося зберегти файл.", "Không thể lưu tệp."));
    }

    private static boolean fetch(Context app, URI target, String ua, String cookies, String name, String mime) {
        HttpsURLConnection connection = null;
        try {
            connection = (HttpsURLConnection) target.toURL().openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setUseCaches(false);
            connection.setConnectTimeout(15000);
            connection.setReadTimeout(30000);
            if (!TextUtils.isEmpty(cookies)) connection.setRequestProperty("Cookie", cookies);
            if (!TextUtils.isEmpty(ua)) connection.setRequestProperty("User-Agent", ua);
            if (connection.getResponseCode() != HttpsURLConnection.HTTP_OK) return false;
            String actual = Files.safeMime(connection.getContentType());
            if (!mime.equals(actual) && !actual.equals("application/octet-stream")) return false;
            try (InputStream in = connection.getInputStream()) {
                return Files.save(app, in, name, mime, connection.getContentLengthLong(), null) != null;
            }
        } catch (IOException | RuntimeException e) {
            return false;
        } finally {
            if (connection != null) connection.disconnect();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (backCallback != null) getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback);
        if (downloadPrompt != null) downloadPrompt.dismiss();
        if (web != null) {
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    private void external(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE));
        } catch (ActivityNotFoundException | SecurityException e) {
            toast(tr("No app can open this link.", "Tento odkaz nelze otevřít v žádné aplikaci.",
                    "Немає застосунку для цього посилання.", "Không có ứng dụng để mở liên kết này."));
        }
    }
}

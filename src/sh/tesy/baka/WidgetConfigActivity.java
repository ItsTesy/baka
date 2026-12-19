package sh.tesy.baka;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.ColorStateList;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.os.Bundle;
import android.text.InputFilter;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.TextView;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public final class WidgetConfigActivity extends LockedActivity {
    private int id;
    private String selected;
    private String initial;
    private EditText label;
    private TimetableWidget.Style style;
    private LinearLayout form;
    private Typeface font;

    @Override protected void onUnlockedCreate(Bundle state) {
        setResult(RESULT_CANCELED);
        id = getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
        if (!bound()) {
            finish();
            return;
        }
        SharedPreferences p = TimetableWidget.prefs(this);
        selected = state == null ? p.getString("pid." + id, "") : state.getString("profile", "");
        initial = state == null ? p.getString("label." + id, "") : state.getString("label", "");
        font = getResources().getFont(R.font.w_daybook);
        ScrollView scroll = new ScrollView(this);
        scroll.setFillViewport(true);
        scroll.setOnApplyWindowInsetsListener((view, insets) -> {
            android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom);
            return WindowInsets.CONSUMED;
        });
        form = new LinearLayout(this);
        form.setOrientation(LinearLayout.VERTICAL);
        form.setPadding(dp(20), dp(20), dp(20), dp(20));
        scroll.addView(form);
        setContentView(scroll);
        TextView loading = new TextView(this);
        loading.setText(R.string.w_loading);
        form.addView(loading);
        Context app = getApplicationContext();
        Core.POOL.execute(() -> {
            TimetableWidget.Style s = new TimetableWidget.Style(app, Core.runJson(app, Core.cmd("settings")));
            JSONArray profiles;
            try {
                profiles = new JSONArray(Core.run(app, Core.cmd("profiles")));
            } catch (JSONException e) {
                profiles = null;
            }
            JSONArray data = profiles;
            runOnUiThread(() -> {
                if (isFinishing() || isDestroyed()) return;
                style = s;
                show(data);
            });
        });
    }

    private boolean bound() {
        if (id == AppWidgetManager.INVALID_APPWIDGET_ID) return false;
        AppWidgetProviderInfo info = AppWidgetManager.getInstance(this).getAppWidgetInfo(id);
        return info != null && new ComponentName(this, TimetableWidget.class).equals(info.provider);
    }

    private void show(JSONArray profiles) {
        form.removeAllViews();
        getWindow().getDecorView().setBackgroundColor(style.bg);
        int bars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
        getWindow().getInsetsController().setSystemBarsAppearance(style.light ? bars : 0, bars);
        text(R.string.w_config, 26, style.fg).setTypeface(font, Typeface.BOLD);
        if (profiles == null) {
            text(R.string.w_error, 16, style.dim);
            button(R.string.w_retry, true).setOnClickListener(v -> recreate());
            return;
        }
        text(R.string.w_description, 16, style.dim);
        text(R.string.w_profile, 17, style.fg).setTypeface(font, Typeface.BOLD);
        RadioGroup choices = new RadioGroup(this);
        choices.setOrientation(RadioGroup.VERTICAL);
        choices.setBackground(fill(style.surface));
        form.addView(choices);
        choice(choices, "", style.strings.getString(R.string.w_follow));
        for (int i = 0; i < profiles.length(); i++) {
            JSONObject p = profiles.optJSONObject(i);
            if (p == null || p.optBoolean("oneTime") || p.optString("id").isEmpty()) continue;
            String name = p.optString("name");
            if (name.isEmpty()) name = p.optString("username");
            JSONArray students = p.optJSONArray("students");
            if (students != null) {
                for (int j = 0; j < students.length(); j++) {
                    String student = students.optString(j);
                    if (!student.isEmpty() && !student.equals(p.optString("name"))) name += " · " + student;
                }
            }
            if (!p.isNull("className") && !p.optString("className").isEmpty()) name += " · " + p.optString("className");
            String school = p.isNull("schoolName") ? "" : p.optString("schoolName");
            name += "\n" + (school.isEmpty() ? p.optString("url") : school);
            choice(choices, p.optString("id"), name);
        }
        if (choices.getChildCount() == 1) text(R.string.w_no_profiles, 16, style.dim);
        TextView missing = text(R.string.w_missing, 16, style.accent);
        boolean valid = choices.getCheckedRadioButtonId() != View.NO_ID;
        missing.setVisibility(valid ? View.GONE : View.VISIBLE);
        TextView title = text(R.string.w_label, 17, style.fg);
        title.setTypeface(font, Typeface.BOLD);
        label = new EditText(this);
        label.setId(View.generateViewId());
        title.setLabelFor(label.getId());
        label.setSingleLine(true);
        label.setFilters(new InputFilter[]{new InputFilter.LengthFilter(48)});
        label.setTypeface(font);
        label.setTextSize(17);
        label.setTextColor(style.fg);
        label.setText(initial);
        label.setMinHeight(dp(48));
        label.setPadding(dp(12), dp(8), dp(12), dp(8));
        GradientDrawable field = fill(style.surface);
        field.setStroke(dp(1), style.dim);
        label.setBackground(field);
        label.setOnFocusChangeListener((v, focused) -> field.setStroke(dp(focused ? 2 : 1), focused ? style.accent : style.dim));
        form.addView(label);
        Button save = button(R.string.w_save, true);
        save.setEnabled(valid);
        save.setAlpha(valid ? 1f : .45f);
        choices.setOnCheckedChangeListener((group, checked) -> {
            selected = (String) group.findViewById(checked).getTag();
            missing.setVisibility(View.GONE);
            save.setEnabled(true);
            save.setAlpha(1f);
        });
        Button cancel = button(R.string.w_cancel, false);
        cancel.setOnClickListener(v -> finish());
        save.setOnClickListener(v -> {
            if (!bound()) {
                finish();
                return;
            }
            save.setEnabled(false);
            cancel.setEnabled(false);
            TimetableWidget.prefs(this).edit().putString("pid." + id, selected)
                    .putString("label." + id, label.getText().toString().trim()).apply();
            Context app = getApplicationContext();
            Core.POOL.execute(() -> {
                TimetableWidget.render(app, true);
                runOnUiThread(() -> {
                    setResult(RESULT_OK, new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id));
                    finish();
                });
            });
        });
    }

    private void choice(RadioGroup group, String pid, String name) {
        RadioButton radio = new RadioButton(this);
        radio.setId(View.generateViewId());
        radio.setTag(pid);
        radio.setText(name);
        radio.setTextColor(style.fg);
        radio.setTextSize(17);
        radio.setTypeface(font);
        radio.setButtonTintList(ColorStateList.valueOf(style.accent));
        radio.setMinHeight(dp(48));
        radio.setPadding(dp(8), dp(10), dp(12), dp(10));
        group.addView(radio, LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT);
        if (pid.equals(selected)) group.check(radio.getId());
    }

    private TextView text(int resource, int size, int color) {
        TextView view = new TextView(this);
        view.setText(style.strings.getString(resource));
        view.setTextSize(size);
        view.setTextColor(color);
        view.setTypeface(font);
        view.setPadding(0, dp(12), 0, dp(8));
        form.addView(view);
        return view;
    }

    private Button button(int resource, boolean primary) {
        Button button = new Button(this);
        button.setAllCaps(false);
        button.setTypeface(font, Typeface.BOLD);
        button.setTextSize(17);
        button.setText(style.strings.getString(resource));
        button.setTextColor(primary ? style.ink : style.fg);
        button.setBackgroundResource(R.drawable.w_button);
        button.setBackgroundTintList(ColorStateList.valueOf(primary ? style.peach : style.surface));
        button.setMinHeight(dp(48));
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(-1, -2);
        params.topMargin = dp(primary ? 24 : 8);
        form.addView(button, params);
        return button;
    }

    private GradientDrawable fill(int color) {
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(color);
        bg.setCornerRadius(dp(12));
        return bg;
    }

    private int dp(int value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putString("profile", selected);
        out.putString("label", label == null ? initial : label.getText().toString());
    }
}

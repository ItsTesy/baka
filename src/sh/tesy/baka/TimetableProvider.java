package sh.tesy.baka;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.util.Log;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.util.List;

public class TimetableProvider extends ContentProvider {
    private static final String TAG = "baka.provider";
    private static final String[] COLUMNS = {"day", "start", "end", "subject", "abbrev", "room", "changed", "synced"};

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] selectionArgs, String sortOrder) {
        if (!isLessons(uri)) throw new IllegalArgumentException("unknown uri " + uri);
        MatrixCursor out = new MatrixCursor(projection == null ? COLUMNS : projection);
        Context ctx = getContext();
        // no login yet so keep the core cold
        if (ctx == null || !new File(ctx.getFilesDir(), "core/accounts.json").isFile()) return out;
        JSONObject res = Core.runJson(ctx, Core.cmd("lessons"));
        JSONArray rows = res.optJSONArray("rows");
        if (rows == null) {
            Log.w(TAG, "lessons: " + res.optString("error"));
            return out;
        }
        for (int i = 0; i < rows.length(); i++) {
            JSONObject r = rows.optJSONObject(i);
            if (r == null) continue;
            out.newRow().add("day", r.optString("day")).add("start", r.optString("start")).add("end", r.optString("end"))
                    .add("subject", r.optString("subject")).add("abbrev", r.optString("abbrev"))
                    .add("room", r.optString("room")).add("changed", r.optBoolean("changed") ? 1 : 0)
                    .add("synced", res.optLong("synced"));
        }
        return out;
    }

    @Override
    public String getType(Uri uri) {
        return isLessons(uri) ? "vnd.android.cursor.dir/vnd.sh.tesy.baka.lesson" : null;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException("read only");
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException("read only");
    }

    @Override
    public int delete(Uri uri, String selection, String[] selectionArgs) {
        throw new UnsupportedOperationException("read only");
    }

    private static boolean isLessons(Uri uri) {
        List<String> path = uri.getPathSegments();
        return path.size() == 1 && "lessons".equals(path.get(0));
    }
}

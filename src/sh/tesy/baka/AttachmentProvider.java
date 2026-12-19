package sh.tesy.baka;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;

import java.io.File;
import java.io.FileNotFoundException;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

// Only exact, short-lived grants. Never interpret a URI as a filesystem path.
public final class AttachmentProvider extends ContentProvider {
    private static final String[] COLUMNS = {OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
    private static final ConcurrentHashMap<Uri, Entry> entries = new ConcurrentHashMap<>();
    private static final Handler expiry = new Handler(Looper.getMainLooper());

    private static final class Entry {
        final File file;
        final String name, mime;
        final boolean camera;

        Entry(File file, String name, String mime, boolean camera) {
            this.file = file;
            this.name = name;
            this.mime = mime;
            this.camera = camera;
        }
    }

    private static Uri register(Entry entry) {
        Uri uri = Uri.parse("content://sh.tesy.baka.attachments/" + UUID.randomUUID());
        entries.put(uri, entry);
        return uri;
    }

    static Uri capture(File file) {
        return register(new Entry(file, "photo.jpg", "image/jpeg", true));
    }

    static Uri readOnly(File file, String name, String mime, boolean temporary) {
        Uri uri = register(new Entry(file, name, mime, false));
        expiry.postDelayed(() -> {
            if (entries.remove(uri) != null && temporary) Core.POOL.execute(() -> Files.discard(file));
        }, 60 * 60 * 1000L);
        return uri;
    }

    static void release(Uri uri) {
        entries.remove(uri);
    }

    @Override public boolean onCreate() { return true; }

    @Override public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        Entry entry = entries.get(uri);
        if (entry == null || (!entry.camera && !"r".equals(mode))) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(entry.file, ParcelFileDescriptor.parseMode(mode) & ~ParcelFileDescriptor.MODE_CREATE);
    }

    @Override public String getType(Uri uri) {
        Entry entry = entries.get(uri);
        return entry == null || !entry.file.isFile() ? null : entry.mime;
    }

    @Override public Cursor query(Uri uri, String[] projection, String selection, String[] args, String order) {
        Entry entry = entries.get(uri);
        if (entry == null || !entry.file.isFile()) return null;
        String[] columns = projection == null ? COLUMNS : projection;
        MatrixCursor cursor = new MatrixCursor(columns, 1);
        MatrixCursor.RowBuilder row = cursor.newRow();
        for (String column : columns) {
            if (OpenableColumns.DISPLAY_NAME.equals(column)) row.add(entry.name);
            else if (OpenableColumns.SIZE.equals(column)) row.add(entry.file.length());
            else row.add(null);
        }
        return cursor;
    }

    @Override public Uri insert(Uri uri, ContentValues values) { throw new UnsupportedOperationException(); }
    @Override public int update(Uri uri, ContentValues values, String selection, String[] args) { throw new UnsupportedOperationException(); }
    @Override public int delete(Uri uri, String selection, String[] args) { throw new UnsupportedOperationException(); }
}

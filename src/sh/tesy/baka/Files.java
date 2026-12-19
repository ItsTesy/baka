package sh.tesy.baka;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.BitmapFactory;
import android.net.Uri;
import android.os.Environment;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.util.Log;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

final class Files {
    private static final String TAG = "baka.files";
    private static final long MAX_UPLOAD = 64L * 1024 * 1024;
    private static final int CAMERA_GRANT = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private static final String CANCELLED = "{\"ok\":false,\"cancelled\":true,\"error\":\"cancelled\"}";
    private static int nextRequest = 100;
    private static volatile Pick pending;

    private Files() { }

    private static boolean current(Context ctx, String pid) {
        return pid != null && !pid.isEmpty() && pid.equals(Core.runJson(ctx, Core.cmd("activeProfile")).optString("id"));
    }

    static String download(Context ctx, String path, String filename, boolean open, String pid) throws JSONException {
        return download(ctx, path, filename, open, pid, false);
    }

    static String downloadForShare(Context ctx, String path, String filename, String pid) throws JSONException {
        return download(ctx, path, filename, false, pid, true);
    }

    private static String download(Context ctx, String path, String filename, boolean open, String pid, boolean share) throws JSONException {
        if (!current(ctx, pid)) return Core.error("profile_changed");
        JSONObject c = Core.cmd("download");
        c.put("pid", pid);
        c.put("path", path);
        c.put("filename", filename);
        JSONObject r = Core.runJson(ctx, c);
        String location = r.optString("file");
        r.remove("file");
        if (!r.optBoolean("ok")) return r.toString();
        File cleanup = null;
        try {
            File file = new File(location).getCanonicalFile();
            File core = new File(ctx.getFilesDir(), "core").getCanonicalFile();
            boolean temporary = new File(core, "tmp/" + pid).equals(file.getParentFile());
            if (!temporary && !file.toPath().startsWith(new File(core, "cache/" + pid + "/attachments").toPath())) {
                return Core.error("read_failed");
            }
            if (temporary) cleanup = file;
            if (!current(ctx, pid)) return Core.error("profile_changed");
            if (!file.isFile() || file.length() != r.optLong("size", -1)) return Core.error("read_failed");
            String name = safeName(r.optString("name"));
            String mime = safeMime(r.optString("mime"));
            Uri uri;
            if (open || share) {
                if (temporary) {
                    // A later download can reuse the original temporary filename.
                    File unique = new File(file.getParentFile(), UUID.randomUUID().toString());
                    if (!file.renameTo(unique)) return Core.error("read_failed");
                    cleanup = file = unique;
                }
                uri = AttachmentProvider.readOnly(file, name, mime, temporary);
                if (open && !view(ctx, uri.toString(), mime)) {
                    AttachmentProvider.release(uri);
                    return Core.error("no_viewer");
                }
                cleanup = null;
            } else {
                try (InputStream in = new FileInputStream(file)) {
                    uri = save(ctx, in, name, mime, file.length(), pid);
                }
                if (uri == null) return Core.error("profile_changed");
            }
            r.put("name", name);
            r.put("mime", mime);
            r.put("uri", uri.toString());
            return r.toString();
        } catch (IOException | RuntimeException e) {
            return Core.error(open || share ? "read_failed" : "save_failed");
        } finally {
            if (cleanup != null) discard(cleanup);
        }
    }

    static String timetableImage(Context ctx, Bridge bridge, String pid, String action, String png) {
        if (!current(ctx, pid)) return Core.error("profile_changed");
        if (png.length() > 4 * 1024 * 1024) return Core.error("too_large");
        File tmp = null;
        try {
            byte[] data = Base64.decode(png, Base64.NO_WRAP);
            BitmapFactory.Options info = new BitmapFactory.Options();
            info.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(data, 0, data.length, info);
            if (!"image/png".equals(info.outMimeType) || info.outWidth != 1080 || info.outHeight <= 0 || info.outHeight > 4096) {
                return Core.error("invalid_image");
            }
            String name = "baka.png";
            if ("save".equals(action)) {
                if (save(ctx, new ByteArrayInputStream(data), name, info.outMimeType, data.length, pid) == null) {
                    return Core.error("profile_changed");
                }
            } else if ("share".equals(action)) {
                tmp = File.createTempFile("timetable-", ".png", new File(ctx.getFilesDir(), "core/tmp"));
                try (FileOutputStream stream = new FileOutputStream(tmp)) { stream.write(data); }
                if (!current(ctx, pid)) return Core.error("profile_changed");
                Uri uri = AttachmentProvider.readOnly(tmp, name, info.outMimeType, true);
                if (!bridge.shareUri(uri.toString(), info.outMimeType)) {
                    AttachmentProvider.release(uri);
                    return Core.error("no_viewer");
                }
                tmp = null;
            } else {
                return Core.error("invalid_action");
            }
            return "{\"ok\":true}";
        } catch (IOException | RuntimeException e) {
            return Core.error("image_failed");
        } finally {
            if (tmp != null) discard(tmp);
        }
    }

    static Uri save(Context ctx, InputStream in, String name, String mime, long size, String pid) throws IOException {
        ContentResolver cr = ctx.getContentResolver();
        ContentValues v = new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
        v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Baka");
        v.put(MediaStore.MediaColumns.IS_PENDING, 1);
        Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
        if (uri == null) throw new IOException("MediaStore insert failed");
        boolean published = false;
        try {
            try (OutputStream os = cr.openOutputStream(uri)) {
                if (os == null) throw new IOException("cannot open output");
                long written = copy(in, os, Long.MAX_VALUE);
                if (size >= 0 && written != size) throw new IOException("incomplete download");
            }
            if (pid != null && !current(ctx, pid)) return null;
            v.clear();
            v.put(MediaStore.MediaColumns.IS_PENDING, 0);
            if (cr.update(uri, v, null, null) != 1) throw new IOException("cannot publish download");
            published = true;
            return uri;
        } finally {
            if (!published) cr.delete(uri, null, null);
        }
    }

    static boolean view(Context ctx, String uri, String mime) {
        Uri u = Uri.parse(uri);
        if (!"content".equals(u.getScheme())) return false;
        try {
            Intent i = new Intent(Intent.ACTION_VIEW)
                    .setDataAndType(u, mime.isEmpty() ? ctx.getContentResolver().getType(u) : mime)
                    .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(i);
            return true;
        } catch (ActivityNotFoundException | SecurityException | IllegalArgumentException e) {
            return false;
        }
    }

    private static final class Pick {
        final MainActivity act;
        final Bridge bridge;
        final String id, path, pid;
        final int request;
        File photo;
        Uri output;
        boolean uploading;

        Pick(MainActivity act, Bridge bridge, String id, String path, String pid) {
            this.act = act;
            this.bridge = bridge;
            this.id = id;
            this.path = path;
            this.pid = pid;
            request = nextRequest++;
            if (nextRequest > 65535) nextRequest = 100;
        }

        void revoke() {
            if (output == null) return;
            AttachmentProvider.release(output);
            act.revokeUriPermission(output, CAMERA_GRANT);
            output = null;
        }
    }

    // Only the activity thread changes the current request, including worker completion.
    static void pick(MainActivity act, Bridge bridge, String id, String path, String accept, String pid) {
        if (pending != null) {
            bridge.answer(id, Core.error("picker_busy"));
            return;
        }
        if (act.isFinishing() || act.isDestroyed() || !current(act, pid)) {
            bridge.answer(id, Core.error("profile_changed"));
            return;
        }
        Pick p = new Pick(act, bridge, id, path, pid);
        pending = p;
        boolean camera = "camera".equals(accept);
        try {
            Intent i;
            if (camera) {
                p.photo = File.createTempFile("capture-", ".jpg", act.getCacheDir());
                p.output = AttachmentProvider.capture(p.photo);
                i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                        .putExtra(MediaStore.EXTRA_OUTPUT, p.output)
                        .addFlags(CAMERA_GRANT);
                i.setClipData(ClipData.newRawUri("photo", p.output));
            } else {
                i = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                String[] types = mimeTypes(accept);
                i.setType(types.length == 1 ? types[0] : "*/*");
                if (types.length > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, types);
            }
            act.startActivityForResult(i, p.request);
        } catch (IOException | ActivityNotFoundException | SecurityException | IllegalArgumentException e) {
            finish(p, Core.error(camera ? "camera_unavailable" : "picker_unavailable"));
        }
    }

    static void onPicked(MainActivity act, int req, int res, Intent data) {
        Pick p = pending;
        if (p == null || p.act != act || p.request != req || p.uploading) return;
        p.revoke();
        if (res != Activity.RESULT_OK) {
            finish(p, res == Activity.RESULT_CANCELED ? CANCELLED : Core.error("read_failed"));
            return;
        }
        Uri uri = data == null || p.photo != null ? null : data.getData();
        if (p.photo == null && (uri == null || !"content".equals(uri.getScheme()))) {
            finish(p, Core.error("read_failed"));
            return;
        }
        p.uploading = true;
        Context app = act.getApplicationContext();
        Core.POOL.execute(() -> {
            String result = upload(app, p, uri);
            act.runOnUiThread(() -> finish(p, result));
        });
    }

    static void detach(Bridge bridge) {
        Pick p = pending;
        if (p != null && p.bridge == bridge) finish(p, CANCELLED);
    }

    private static void finish(Pick p, String json) {
        if (pending != p) return;
        pending = null;
        p.revoke();
        if (!p.uploading && p.photo != null) discard(p.photo);
        p.bridge.answer(p.id, json);
    }

    private static String upload(Context ctx, Pick p, Uri uri) {
        File file = p.photo;
        try {
            if (pending != p || !current(ctx, p.pid)) return Core.error("profile_changed");
            String name = "photo.jpg";
            String mime = "image/jpeg";
            if (file == null) {
                ContentResolver cr = ctx.getContentResolver();
                name = "file";
                try (Cursor cur = cr.query(uri, new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE}, null, null, null)) {
                    if (cur != null && cur.moveToFirst()) {
                        int label = cur.getColumnIndex(OpenableColumns.DISPLAY_NAME);
                        int size = cur.getColumnIndex(OpenableColumns.SIZE);
                        if (label >= 0 && !cur.isNull(label)) name = safeName(cur.getString(label));
                        if (size >= 0 && !cur.isNull(size) && cur.getLong(size) > MAX_UPLOAD) return Core.error("too_large");
                    }
                }
                mime = safeMime(cr.getType(uri));
                file = File.createTempFile("upload-", null, ctx.getCacheDir());
                try (InputStream in = cr.openInputStream(uri); OutputStream out = new FileOutputStream(file)) {
                    if (in == null) return Core.error("read_failed");
                    if (copy(in, out, MAX_UPLOAD) > MAX_UPLOAD) return Core.error("too_large");
                }
            }
            long n = file.length();
            if (n == 0) return Core.error("read_failed");
            if (n > MAX_UPLOAD) return Core.error("too_large");
            if (pending != p || !current(ctx, p.pid)) return Core.error("profile_changed");
            JSONObject c = Core.cmd("upload");
            c.put("pid", p.pid);
            c.put("path", p.path);
            c.put("file", file.getAbsolutePath());
            c.put("name", name);
            c.put("mime", mime);
            JSONObject r = Core.runJson(ctx, c);
            if (!current(ctx, p.pid)) return Core.error("profile_changed");
            r.put("name", name);
            r.put("size", n);
            r.put("mime", mime);
            r.put("cancelled", false);
            return r.toString();
        } catch (IOException | RuntimeException | JSONException e) {
            return Core.error("read_failed");
        } finally {
            if (file != null) discard(file);
        }
    }

    static void discard(File file) {
        if (!file.delete() && file.exists()) Log.w(TAG, "temporary file not deleted");
    }

    static String safeName(String value) {
        String name = value.replaceAll("[\\p{Cc}\\p{Cf}\\\\/:*?\"<>|]", "_").trim().replaceFirst("^\\.+", "");
        if (name.isEmpty()) return "file";
        if (name.length() <= 80) return name;
        int dot = name.lastIndexOf('.');
        String suffix = dot > name.length() - 12 ? name.substring(dot) : "";
        int end = 80 - suffix.length();
        if (Character.isHighSurrogate(name.charAt(end - 1))) end--;
        return name.substring(0, end) + suffix;
    }

    static String safeMime(String type) {
        if (type != null) {
            String mime = type.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
            if (mime.matches("[a-z0-9!#$&^_.+-]+/[a-z0-9!#$&^_.+-]+")) return mime;
        }
        return "application/octet-stream";
    }

    private static String[] mimeTypes(String accept) {
        List<String> out = new ArrayList<>();
        for (String part : accept.split(",")) {
            String t = part.trim();
            if (t.indexOf('/') > 0) out.add(t);
        }
        if (out.isEmpty()) out.add("*/*");
        return out.toArray(new String[0]);
    }

    private static long copy(InputStream in, OutputStream os, long limit) throws IOException {
        byte[] buf = new byte[64 * 1024];
        long total = 0;
        int n;
        while ((n = in.read(buf)) != -1) {
            total += n;
            if (total > limit) break;
            os.write(buf, 0, n);
        }
        return total;
    }
}

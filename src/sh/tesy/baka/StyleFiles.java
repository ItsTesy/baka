package sh.tesy.baka;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.provider.OpenableColumns;
import android.util.Base64;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;

final class StyleFiles {
    static final int REQUEST = 50;
    private static final int LIMIT = 2 * 1024 * 1024;
    private Bridge pending;
    private String callback;
    private String kind;

    void pick(MainActivity activity, Bridge bridge, String id, String kind) {
        if (pending != null) {
            bridge.answer(id, Core.error("busy"));
            return;
        }
        boolean image = "image".equals(kind) || "icon".equals(kind);
        if (!image && !"font".equals(kind)) {
            bridge.answer(id, Core.error("invalid"));
            return;
        }
        // Document providers often report fonts as application/octet-stream.
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .putExtra(Intent.EXTRA_LOCAL_ONLY, true)
                .setType(image ? "image/*" : "*/*");
        try {
            activity.startActivityForResult(intent, REQUEST);
            pending = bridge;
            callback = id;
            this.kind = kind;
        } catch (RuntimeException e) {
            bridge.answer(id, Core.error("picker"));
        }
    }

    void onResult(MainActivity activity, int result, Intent data) {
        Bridge bridge = pending;
        if (bridge == null) return;
        String id = callback;
        String picked = kind;
        pending = null;
        callback = null;
        kind = null;
        if (result == Activity.RESULT_CANCELED) {
            bridge.answer(id, "{\"ok\":false,\"cancelled\":true}");
            return;
        }
        Uri uri = data == null ? null : data.getData();
        if (result != Activity.RESULT_OK || uri == null || !ContentResolver.SCHEME_CONTENT.equals(uri.getScheme())) {
            bridge.answer(id, Core.error("picker"));
            return;
        }
        ContentResolver resolver = activity.getApplicationContext().getContentResolver();
        Core.POOL.execute(() -> {
            String reply;
            try {
                reply = "font".equals(picked) ? font(resolver, uri) : image(resolver, uri, "icon".equals(picked));
            } catch (IOException | RuntimeException e) {
                reply = Core.error("file");
            }
            bridge.answer(id, reply);
        });
    }

    private static String image(ContentResolver resolver, Uri uri, boolean icon) throws IOException {
        Bitmap bitmap = ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri), (decoder, info, source) -> {
            int edge = Math.max(info.getSize().getWidth(), info.getSize().getHeight());
            decoder.setTargetSampleSize(1 + (edge - 1) / (icon ? 640 : 1920));
            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
        });
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            if (icon) {
                if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)) return Core.error("image");
                if (out.size() > LIMIT) return Core.error("large");
                return encoded("image/png", "", out.toByteArray());
            }
            if (!bitmap.compress(Bitmap.CompressFormat.JPEG, 85, out)) return Core.error("image");
            if (out.size() > LIMIT) {
                out.reset();
                if (!bitmap.compress(Bitmap.CompressFormat.JPEG, 65, out)) return Core.error("image");
            }
        } finally {
            bitmap.recycle();
        }
        if (out.size() > LIMIT) return Core.error("large");
        return encoded("image/jpeg", "", out.toByteArray());
    }

    private static String font(ContentResolver resolver, Uri uri) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) return Core.error("file");
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) != -1;) {
                if (out.size() + n > LIMIT) return Core.error("large");
                out.write(buf, 0, n);
            }
        }
        byte[] bytes = out.toByteArray();
        if (bytes.length < 12) return Core.error("invalid");
        String type;
        switch (java.nio.ByteBuffer.wrap(bytes).getInt()) {
            case 0x00010000:
            case 0x74727565: type = "ttf"; break;
            case 0x4f54544f: type = "otf"; break;
            case 0x774f4646: type = "woff"; break;
            case 0x774f4632: type = "woff2"; break;
            default: return Core.error("invalid");
        }
        String name = "";
        try (Cursor c = resolver.query(uri, new String[]{OpenableColumns.DISPLAY_NAME}, null, null, null)) {
            if (c != null && c.moveToFirst() && !c.isNull(0)) name = c.getString(0);
        }
        return encoded("font/" + type, name.substring(0, Math.min(96, name.length())), bytes);
    }

    private static String encoded(String mime, String name, byte[] bytes) {
        return "{\"ok\":true,\"name\":" + JSONObject.quote(name) + ",\"data\":\"data:" + mime + ";base64,"
                + Base64.encodeToString(bytes, Base64.NO_WRAP) + "\"}";
    }
}

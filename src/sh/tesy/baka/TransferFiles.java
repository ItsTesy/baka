package sh.tesy.baka;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.util.Base64;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

final class TransferFiles {
    static final int REQUEST = 49;
    private static final int LIMIT = 4 * 1024 * 1024;
    private static final String PREFIX = "BAKAPROFILY1:";
    private static final String RECORDS = "BAKARECORDS1:";
    private Bridge pending;
    private String callback;
    private String value;

    // empty opens a profile file, qr opens an image, prefixed data saves a file
    void pick(MainActivity activity, Bridge bridge, String id, String code) {
        if (pending != null) {
            bridge.answer(id, Core.error("busy"));
            return;
        }
        boolean image = "qr".equals(code);
        boolean save = !image && code != null && !code.isEmpty();
        boolean records = save && code.startsWith(RECORDS + "{");
        if (records && code.length() > 32 * 1024 * 1024) {
            bridge.answer(id, Core.error("large"));
            return;
        }
        if (code == null || (save && !records && (!code.startsWith(PREFIX) || code.length() > LIMIT))) {
            bridge.answer(id, Core.error("invalid"));
            return;
        }
        Intent intent = new Intent(save ? Intent.ACTION_CREATE_DOCUMENT : Intent.ACTION_OPEN_DOCUMENT)
                .addCategory(Intent.CATEGORY_OPENABLE)
                .putExtra(Intent.EXTRA_LOCAL_ONLY, true)
                .setType(image ? "image/*" : records ? "application/json" : "text/plain");
        if (save) intent.putExtra(Intent.EXTRA_TITLE, records ? "baka-records.json" : "baka-profiles.txt");
        try {
            activity.startActivityForResult(intent, REQUEST);
            pending = bridge;
            callback = id;
            value = code;
        } catch (RuntimeException e) {
            bridge.answer(id, Core.error("picker"));
        }
    }

    void onResult(MainActivity activity, int result, Intent data) {
        Bridge bridge = pending;
        if (bridge == null) return;
        String id = callback;
        String code = value;
        pending = null;
        callback = null;
        value = null;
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
                reply = transfer(resolver, uri, code);
            } catch (IOException | RuntimeException e) {
                reply = Core.error("file");
            }
            bridge.answer(id, reply);
        });
    }

    private static String transfer(ContentResolver resolver, Uri uri, String code) throws IOException {
        if ("qr".equals(code)) {
            // The profile photo picker crops and downsamples the QR quiet zone.
            Bitmap image = ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver, uri), (decoder, info, source) -> {
                int edge = Math.max(info.getSize().getWidth(), info.getSize().getHeight());
                decoder.setTargetSampleSize(1 + (edge - 1) / 1600);
                decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            });
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            try {
                if (!image.compress(Bitmap.CompressFormat.JPEG, 95, bytes)) return Core.error("image");
            } finally {
                image.recycle();
            }
            return "{\"ok\":true,\"image\":\"data:image/jpeg;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP) + "\"}";
        }
        if (!code.isEmpty()) {
            try (OutputStream out = resolver.openOutputStream(uri, "wt")) {
                if (out == null) return Core.error("file");
                try (java.io.Writer writer = new java.io.OutputStreamWriter(out, StandardCharsets.UTF_8)) {
                    int start = code.startsWith(RECORDS) ? RECORDS.length() : 0;
                    writer.write(code, start, code.length() - start);
                }
            }
            return "{\"ok\":true}";
        }
        try (InputStream in = resolver.openInputStream(uri)) {
            if (in == null) return Core.error("file");
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            for (int n; (n = in.read(buf)) != -1;) {
                if (bytes.size() + n > LIMIT) return Core.error("large");
                bytes.write(buf, 0, n);
            }
            String text = bytes.toString("UTF-8").trim();
            if (!text.startsWith(PREFIX)) return Core.error("invalid");
            return "{\"ok\":true,\"code\":" + JSONObject.quote(text) + "}";
        }
    }
}

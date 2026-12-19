package sh.tesy.baka;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.ImageDecoder;
import android.graphics.Paint;
import android.graphics.Rect;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.ByteArrayOutputStream;

final class ImagePick {
    private static final String TAG = "baka.img";
    private static final int SIZE = 256;

    private static Bridge pendingBridge;
    private static String pendingId;

    private ImagePick() {}

    static void pick(MainActivity act, Bridge bridge, String id) {
        synchronized (ImagePick.class) {
            if (pendingBridge != null) pendingBridge.answer(pendingId, result(null, true));
            pendingBridge = bridge;
            pendingId = id;
        }
        Intent i = new Intent(MediaStore.ACTION_PICK_IMAGES).setType("image/*");
        try {
            act.startActivityForResult(i, MainActivity.REQ_IMAGE);
        } catch (ActivityNotFoundException e) {
            finish(Core.error("no photo picker"));
        }
    }

    static void onPicked(Context ctx, Uri uri) {
        if (uri == null) {
            finish(result(null, true));
            return;
        }
        Context app = ctx.getApplicationContext();
        Core.POOL.execute(() -> finish(encode(app, uri)));
    }

    private static void finish(String json) {
        Bridge b;
        String id;
        synchronized (ImagePick.class) {
            b = pendingBridge;
            id = pendingId;
            pendingBridge = null;
            pendingId = null;
        }
        if (b != null) b.answer(id, json);
    }

    private static String encode(Context ctx, Uri uri) {
        try {
            ImageDecoder.Source src = ImageDecoder.createSource(ctx.getContentResolver(), uri);
            Bitmap bmp = ImageDecoder.decodeBitmap(src, (dec, info, s) -> {
                dec.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
                int w = info.getSize().getWidth();
                int h = info.getSize().getHeight();
                int sample = Math.max(1, Math.min(w, h) / (SIZE * 2));
                if (sample > 1) dec.setTargetSampleSize(sample);
            });
            int w = bmp.getWidth();
            int h = bmp.getHeight();
            int side = Math.min(w, h);
            Rect from = new Rect((w - side) / 2, (h - side) / 2, (w - side) / 2 + side, (h - side) / 2 + side);
            Bitmap out = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888);
            Canvas c = new Canvas(out);
            c.drawColor(0xFFFFFFFF);
            c.drawBitmap(bmp, from, new Rect(0, 0, SIZE, SIZE), new Paint(Paint.FILTER_BITMAP_FLAG));
            bmp.recycle();
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            out.compress(Bitmap.CompressFormat.JPEG, 85, bytes);
            out.recycle();
            return result("data:image/jpeg;base64," + Base64.encodeToString(bytes.toByteArray(), Base64.NO_WRAP), false);
        } catch (Exception | OutOfMemoryError e) {
            Log.w(TAG, "decode failed", e);
            return Core.error("cannot read image");
        }
    }

    private static String result(String dataUrl, boolean cancelled) {
        JSONObject o = new JSONObject();
        try {
            o.put("ok", dataUrl != null);
            o.put("cancelled", cancelled);
            if (dataUrl != null) o.put("dataUrl", dataUrl);
        } catch (JSONException ignored) {
        }
        return o.toString();
    }
}

package sh.tesy.baka;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import android.util.Log;

import java.security.GeneralSecurityException;
import java.security.KeyStore;
import java.security.SecureRandom;

import javax.crypto.AEADBadTagException;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

final class Vault {
    private static final String ALIAS = "baka-vault";
    private static final String PREFS = "vault";
    private static final String PREF_KEY = "key";

    private Vault() { }

    static synchronized byte[] dataKey(Context ctx) throws GeneralSecurityException, java.io.IOException {
        SharedPreferences p = ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        String stored = p.getString(PREF_KEY, null);
        if (stored != null && ks.containsAlias(ALIAS)) {
            try {
                return unwrap((SecretKey) ks.getKey(ALIAS, null), stored);
            } catch (KeyPermanentlyInvalidatedException | AEADBadTagException | IllegalArgumentException e) {
                Log.w("baka.vault", "stored key unusable", e);
            }
        }
        if (ks.containsAlias(ALIAS)) ks.deleteEntry(ALIAS);
        SecretKey wrap = newWrapKey();
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        if (!p.edit().putString(PREF_KEY, wrap(wrap, key)).commit()) {
            throw new GeneralSecurityException("cannot persist data key");
        }
        return key;
    }

    private static SecretKey newWrapKey() throws GeneralSecurityException {
        KeyGenerator kg = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        kg.init(new KeyGenParameterSpec.Builder(ALIAS,
                KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build());
        return kg.generateKey();
    }

    private static String wrap(SecretKey k, byte[] plain) throws GeneralSecurityException {
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.ENCRYPT_MODE, k);
        byte[] iv = c.getIV();
        byte[] ct = c.doFinal(plain);
        return Base64.encodeToString(iv, Base64.NO_WRAP) + ":" + Base64.encodeToString(ct, Base64.NO_WRAP);
    }

    private static byte[] unwrap(SecretKey k, String stored) throws GeneralSecurityException {
        int sep = stored.indexOf(':');
        if (sep <= 0 || k == null) throw new IllegalArgumentException("malformed vault entry");
        byte[] iv = Base64.decode(stored.substring(0, sep), Base64.NO_WRAP);
        byte[] ct = Base64.decode(stored.substring(sep + 1), Base64.NO_WRAP);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, k, new GCMParameterSpec(128, iv));
        byte[] key = c.doFinal(ct);
        if (key.length != 32) throw new IllegalArgumentException("bad key length");
        return key;
    }
}

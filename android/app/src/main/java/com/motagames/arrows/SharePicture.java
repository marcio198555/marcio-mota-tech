package com.motagames.arrows;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.util.Log;

import androidx.annotation.Nullable;
import androidx.core.content.FileProvider;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;

/**
 * 2.1: a picture made by the game, ready for Android's share sheet. There is
 * one file, cache/share/fletch.png, replaced at each share: nothing piles up.
 */
final class SharePicture {

    private static final int MAX_BYTES = 4 * 1024 * 1024;
    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A};

    private SharePicture() {
    }

    /**
     * Writes the picture and returns its address, or null when it is not a PNG
     * of a reasonable size or cannot be written. Call it away from the main thread.
     */
    @Nullable
    static synchronized Uri write(Context c, @Nullable String base64) {
        if (base64 == null || base64.length() > MAX_BYTES / 3 * 4 + 4) return null;
        try {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);
            if (!isPng(data)) return null;
            File dir = new File(c.getCacheDir(), "share");
            if (!dir.isDirectory() && !dir.mkdirs()) return null;
            // Written beside, then put in place: an app still reading the last picture is not disturbed.
            File part = new File(dir, "fletch.part");
            try (FileOutputStream out = new FileOutputStream(part)) {
                out.write(data);
            }
            File file = new File(dir, "fletch.png");
            if (!part.renameTo(file)) return null;
            return FileProvider.getUriForFile(c, c.getPackageName() + ".share", file);
        } catch (IOException | IllegalArgumentException e) {
            Log.w(MainActivity.TAG, "share: picture not written", e);
            return null;
        }
    }

    private static final int MAX_FILM = 16 * 1024 * 1024;

    /** 5.0: the same for the film of a victory (MP4 or WebM): cache/share/fletch.mp4 or .webm. */
    @Nullable
    static synchronized Uri writeFilm(Context c, @Nullable String base64, boolean mp4) {
        if (base64 == null || base64.length() > MAX_FILM / 3 * 4 + 4) return null;
        try {
            byte[] data = Base64.decode(base64, Base64.DEFAULT);
            if (data.length < 12 || data.length > MAX_FILM || !isFilm(data, mp4)) return null;
            File dir = new File(c.getCacheDir(), "share");
            if (!dir.isDirectory() && !dir.mkdirs()) return null;
            File part = new File(dir, "film.part");
            try (FileOutputStream out = new FileOutputStream(part)) {
                out.write(data);
            }
            File file = new File(dir, mp4 ? "fletch.mp4" : "fletch.webm");
            if (!part.renameTo(file)) return null;
            return FileProvider.getUriForFile(c, c.getPackageName() + ".share", file);
        } catch (IOException | IllegalArgumentException e) {
            Log.w(MainActivity.TAG, "share: film not written", e);
            return null;
        }
    }

    /** MP4: "ftyp" after four bytes; WebM: the EBML mark. */
    private static boolean isFilm(byte[] d, boolean mp4) {
        if (mp4) return d[4] == 'f' && d[5] == 't' && d[6] == 'y' && d[7] == 'p';
        return d[0] == 0x1A && d[1] == 0x45 && d[2] == (byte) 0xDF && d[3] == (byte) 0xA3;
    }

    private static boolean isPng(byte[] data) {
        if (data.length <= PNG.length || data.length > MAX_BYTES) return false;
        for (int i = 0; i < PNG.length; i++) if (data[i] != PNG[i]) return false;
        return true;
    }

    /** Share sheet for the picture with its text. Only the app the player picks may read the file. */
    static Intent chooser(Uri picture, String text) {
        return chooser(picture, text, "image/png");
    }

    static Intent chooser(Uri picture, String text, String type) {
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType(type);
        send.putExtra(Intent.EXTRA_STREAM, picture);
        send.putExtra(Intent.EXTRA_TEXT, text);
        send.setClipData(ClipData.newRawUri("Fletch", picture));
        send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        return Intent.createChooser(send, null);
    }
}

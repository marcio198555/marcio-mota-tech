package com.motagames.arrows;

import android.app.ActivityManager;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.SystemClock;
import android.util.Log;
import android.webkit.WebView;

import androidx.annotation.NonNull;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.RandomAccessFile;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * 3.0.2: the trail. What the app did around an ad, a pause or a restart, as short lines of text kept on the phone. Nothing
 * of it leaves the phone by itself: the player can send it from the settings ("Send a report"), through the share sheet,
 * to whoever asked for it. That is how a bug gets found on a phone nobody of us has.
 *
 * Only technical events: no name, no account, no location, no advertising id.
 */
final class Trail {
    private static final String FILE = "trail.txt";
    /** The file is cut back to its newer half when it passes this size. */
    private static final int MOST = 96 * 1024;
    /** What a report holds at most: it has to fit into one chat message. */
    private static final int REPORT = 14000;

    private static final ExecutorService WRITER = Executors.newSingleThreadExecutor(r -> {
        Thread t = new Thread(r, "trail");
        t.setDaemon(true);
        return t;
    });
    private static final SimpleDateFormat CLOCK = new SimpleDateFormat("dd HH:mm:ss.SSS", Locale.US);
    private static volatile File file;
    private static long last;

    private Trail() {
    }

    static void open(@NonNull Context context) {
        if (file == null) file = new File(context.getApplicationContext().getFilesDir(), FILE);
    }

    /** One line. Safe from any thread; the disk is written elsewhere. */
    static void add(@NonNull String what) {
        Log.i(MainActivity.TAG, what);
        final File f = file;
        if (f == null) return;
        final long now = System.currentTimeMillis();
        final long up = SystemClock.uptimeMillis();
        final String text = what.length() > 300 ? what.substring(0, 300) : what;
        WRITER.execute(() -> {
            // the time of day, and how long after the line before (what took long is what we look for)
            String line = CLOCK.format(new Date(now)) + " +" + (last == 0 ? 0 : up - last) + " " + text.replace('\n', ' ') + "\n";
            last = up;
            try {
                if (f.length() > MOST) halve(f);
                try (FileOutputStream out = new FileOutputStream(f, true)) {
                    out.write(line.getBytes(StandardCharsets.UTF_8));
                }
            } catch (IOException | RuntimeException ignored) {
                // a full disk must never stop the game
            }
        });
    }

    private static void halve(File f) throws IOException {
        byte[] keep;
        try (RandomAccessFile in = new RandomAccessFile(f, "r")) {
            long from = in.length() - MOST / 2;
            in.seek(from);
            keep = new byte[(int) (in.length() - from)];
            in.readFully(keep);
        }
        int start = 0;
        while (start < keep.length && keep[start] != '\n') start++; // from a whole line on
        try (FileOutputStream out = new FileOutputStream(f, false)) {
            out.write(keep, Math.min(start + 1, keep.length), Math.max(0, keep.length - start - 1));
        }
    }

    private static String chip() {
        if (Build.VERSION.SDK_INT >= 31) return Build.SOC_MANUFACTURER + " " + Build.SOC_MODEL;
        return Build.HARDWARE;
    }

    /** The phone and the app, in a few lines. */
    @NonNull
    static String head(@NonNull Context context) {
        StringBuilder s = new StringBuilder("Fletch ").append(BuildConfig.VERSION_NAME).append(" (").append(BuildConfig.VERSION_CODE).append(")\n");
        s.append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append(", Android ").append(Build.VERSION.RELEASE)
                .append(" (").append(Build.VERSION.SDK_INT).append("), ").append(chip()).append('\n');
        try {
            PackageInfo web = Build.VERSION.SDK_INT >= 26 ? WebView.getCurrentWebViewPackage() : null;
            if (web != null) s.append("WebView ").append(web.packageName).append(' ').append(web.versionName).append('\n');
        } catch (RuntimeException ignored) {
            // some phones answer with an error instead of nothing
        }
        ActivityManager am = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
        if (am != null) {
            ActivityManager.MemoryInfo m = new ActivityManager.MemoryInfo();
            am.getMemoryInfo(m);
            s.append("memory ").append(m.totalMem >> 20).append(" MB, free ").append(m.availMem >> 20).append(" MB, class ")
                    .append(am.getMemoryClass()).append(am.isLowRamDevice() ? ", small phone" : "").append('\n');
        }
        return s.toString();
    }

    /** The report: the phone, then the newest lines. Waits for the lines still on their way to the disk. */
    @NonNull
    static String report(@NonNull Context context, @NonNull String page) {
        final File f = file;
        String lines = "";
        if (f != null) {
            try {
                WRITER.submit(() -> {
                }).get();
                try (RandomAccessFile in = new RandomAccessFile(f, "r")) {
                    long from = Math.max(0, in.length() - REPORT);
                    in.seek(from);
                    byte[] b = new byte[(int) (in.length() - from)];
                    in.readFully(b);
                    lines = new String(b, StandardCharsets.UTF_8);
                    if (from > 0) lines = lines.substring(Math.max(0, lines.indexOf('\n') + 1));
                }
            } catch (Exception ignored) {
                lines = "(no trail)\n";
            }
        }
        return head(context) + (page.isEmpty() ? "" : page + "\n") + "---\n" + lines;
    }
}

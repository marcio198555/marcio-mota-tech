package com.motagames.arrows;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.os.Build;
import android.util.Log;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

import java.util.Calendar;
import java.util.Locale;

/**
 * The daily challenge reminder: one quiet notification a day, only for players
 * who said yes, never when today's challenge is already done.
 *
 * The alarm is inexact (no "alarms and reminders" permission is needed) and is
 * set again after each reminder, after a restart of the phone, after an app
 * update and after a change of time zone. Everything here is kept in its own
 * small preferences file, outside the phone backup: a new phone asks again.
 */
final class Reminder {

    static final String CHANNEL = "daily";
    static final String ACTION_FIRE = "com.motagames.arrows.action.DAILY_REMINDER";
    static final String EXTRA_OPEN = "open";
    private static final int NOTIFICATION_ID = 1;
    private static final int REQUEST_ALARM = 10;
    private static final int REQUEST_OPEN = 11;
    private static final String PREFS = "fletch_reminder";
    /** Local time of the reminder. */
    static final int HOUR = 18;
    static final int MINUTE = 0;
    /** Languages the reminder text exists in (the game's own six). */
    private static final String[] LANGS = {"en", "fr", "pt", "es", "de", "it", "ja", "ko", "zh-cn", "zh-tw", "ru", "uk", "pl", "tr", "nl", "hi", "id", "vi", "th", "ar"};

    /** True while the game is on screen: no reminder is posted over it. */
    static volatile boolean gameVisible;

    private Reminder() {
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static boolean enabled(Context c) {
        return prefs(c).getBoolean("on", false);
    }

    static boolean offered(Context c) {
        return prefs(c).getBoolean("offered", false);
    }

    static void markOffered(Context c) {
        prefs(c).edit().putBoolean("offered", true).apply();
    }

    /** Has the player already asked for the permission once (Android 13+)? */
    static boolean permissionAsked(Context c) {
        return prefs(c).getBoolean("asked", false);
    }

    static void markPermissionAsked(Context c) {
        prefs(c).edit().putBoolean("asked", true).apply();
    }

    /** Can this app show notifications at all (permission and system switch)? */
    static boolean allowed(Context c) {
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            return false;
        }
        return NotificationManagerCompat.from(c).areNotificationsEnabled();
    }

    static void setEnabled(Context c, boolean on) {
        prefs(c).edit().putBoolean("on", on).putBoolean("offered", true).apply();
        if (on) {
            ensureChannel(c);
            schedule(c);
        } else {
            cancelAlarm(c);
            NotificationManagerCompat.from(c).cancel(NOTIFICATION_ID);
        }
    }

    /**
     * The game tells which language it speaks and whether today's challenge is
     * done. A done day removes a reminder already on screen.
     */
    static void sync(Context c, String lang, boolean doneToday) {
        SharedPreferences p = prefs(c);
        SharedPreferences.Editor e = p.edit();
        if (lang != null && lang.matches("[a-z]{2}")) e.putString("lang", lang);
        String today = today();
        if (doneToday) {
            e.putString("done", today);
        } else if (today.equals(p.getString("done", ""))) {
            e.remove("done"); // the saved game was erased
        }
        e.apply();
        if (doneToday) NotificationManagerCompat.from(c).cancel(NOTIFICATION_ID);
        if (lang != null) ensureChannel(c); // the channel name follows the game language
    }

    /** Sets the next alarm when the reminder is on. Safe to call any number of times. */
    static void schedule(Context c) {
        if (!enabled(c)) return;
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Calendar next = Calendar.getInstance();
        next.set(Calendar.HOUR_OF_DAY, HOUR);
        next.set(Calendar.MINUTE, MINUTE);
        next.set(Calendar.SECOND, 0);
        next.set(Calendar.MILLISECOND, 0);
        if (next.getTimeInMillis() <= System.currentTimeMillis() + 60_000L) next.add(Calendar.DAY_OF_YEAR, 1);
        try {
            // Inexact: Android may move it a little to save battery. That is fine for a reminder.
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.getTimeInMillis(), alarmIntent(c));
        } catch (RuntimeException ex) {
            Log.w(MainActivity.TAG, "reminder: alarm not set", ex);
        }
    }

    private static void cancelAlarm(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(alarmIntent(c));
    }

    private static PendingIntent alarmIntent(Context c) {
        Intent i = new Intent(c, ReminderReceiver.class).setAction(ACTION_FIRE);
        return PendingIntent.getBroadcast(c, REQUEST_ALARM, i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    /** Called by the alarm: shows the reminder if it is still useful, then sets tomorrow's. */
    static void fire(Context c) {
        try {
            Calendar now = Calendar.getInstance();
            boolean timeOk = now.get(Calendar.HOUR_OF_DAY) >= HOUR - 1; // not too early after a clock change
            if (enabled(c) && timeOk && !today().equals(prefs(c).getString("done", ""))
                    && !gameVisible && allowed(c)) {
                post(c);
            }
        } catch (RuntimeException ex) {
            Log.w(MainActivity.TAG, "reminder: not shown", ex);
        }
        schedule(c);
    }

    static void post(Context c) {
        ensureChannel(c);
        Context l = localized(c);
        Intent open = new Intent(c, MainActivity.class)
                .setAction(Intent.ACTION_VIEW)
                .putExtra(EXTRA_OPEN, "daily")
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        PendingIntent tap = PendingIntent.getActivity(c, REQUEST_OPEN, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Calendar midnight = Calendar.getInstance();
        midnight.add(Calendar.DAY_OF_YEAR, 1);
        midnight.set(Calendar.HOUR_OF_DAY, 0);
        midnight.set(Calendar.MINUTE, 0);
        midnight.set(Calendar.SECOND, 0);
        long untilMidnight = Math.max(60_000L, midnight.getTimeInMillis() - System.currentTimeMillis());
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CHANNEL)
                .setSmallIcon(R.drawable.ic_stat_fletch)
                .setColor(ContextCompat.getColor(c, R.color.accent))
                .setContentTitle(l.getString(R.string.reminder_title))
                .setContentText(l.getString(R.string.reminder_text))
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setOnlyAlertOnce(true)
                .setAutoCancel(true)
                .setTimeoutAfter(untilMidnight) // tomorrow brings a new challenge
                .setContentIntent(tap);
        try {
            NotificationManagerCompat.from(c).notify(NOTIFICATION_ID, b.build());
        } catch (SecurityException ex) {
            Log.w(MainActivity.TAG, "reminder: notifications not allowed", ex);
        }
    }

    /** A quiet channel (no sound, no vibration). Its name follows the game language. */
    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm == null) return;
        Context l = localized(c);
        NotificationChannel ch = new NotificationChannel(CHANNEL,
                l.getString(R.string.reminder_channel), NotificationManager.IMPORTANCE_LOW);
        ch.setDescription(l.getString(R.string.reminder_channel_info));
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch); // updates the name when the channel exists
    }

    /** The game language as last told by the game ("" before that). */
    static String language(Context c) {
        return prefs(c).getString("lang", "");
    }

    /**
     * Resources in the language the game uses (English when it is not one of the twenty).
     * The app bundle keeps every language in every install (build.gradle: enableSplit = false).
     */
    @SuppressLint("AppBundleLocaleChanges")
    static Context localized(Context c) {
        String lang = prefs(c).getString("lang", "");
        if (lang.isEmpty()) return c; // the phone's own language
        boolean known = false;
        for (String k : LANGS) known |= k.equals(lang);
        Configuration conf = new Configuration(c.getResources().getConfiguration());
        conf.setLocale(Locale.forLanguageTag(known ? lang : "en"));
        return c.createConfigurationContext(conf);
    }

    private static String today() {
        Calendar d = Calendar.getInstance();
        return String.format(Locale.US, "%04d-%02d-%02d",
                d.get(Calendar.YEAR), d.get(Calendar.MONTH) + 1, d.get(Calendar.DAY_OF_MONTH));
    }
}

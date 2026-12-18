package com.motagames.arrows;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/**
 * Wakes up for the daily reminder alarm, and after events that wipe or shift
 * alarms (phone restart, app update, new time or time zone) to set it again.
 */
public final class ReminderReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent != null ? intent.getAction() : null;
        if (Reminder.ACTION_FIRE.equals(action)) {
            Reminder.fire(context);
        } else if (Intent.ACTION_LOCALE_CHANGED.equals(action)) {
            Reminder.ensureChannel(context);
        } else {
            // BOOT_COMPLETED, MY_PACKAGE_REPLACED, TIME_SET, TIMEZONE_CHANGED
            Reminder.schedule(context);
        }
    }
}

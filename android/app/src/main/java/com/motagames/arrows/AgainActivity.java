package com.motagames.arrows;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;
import android.os.Process;

import androidx.annotation.Nullable;

/**
 * 3.0.1: starts the game again in a fresh process. It lives for a moment in a process of its own (android:process in the
 * manifest), because the old one has to end first: only that gives a phone its graphics back when they are beyond help
 * (MainActivity.newProcess). Its window shows the start picture of the game.
 */
public class AgainActivity extends Activity {
    static final String OLD = "old";

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        int old = getIntent() == null ? 0 : getIntent().getIntExtra(OLD, 0);
        if (old > 0 && old != Process.myPid()) Process.killProcess(old);
        // 3.0.2: the new game knows that it is a rung of the ladder after an ad, and which picture covers it
        final int rung = getIntent() == null ? 0 : getIntent().getIntExtra(MainActivity.RUNG, 0);
        final String land = getIntent() == null ? null : getIntent().getStringExtra(MainActivity.LAND);
        startActivity(new Intent(this, MainActivity.class)
                .putExtra(Reminder.EXTRA_OPEN, "continue")
                .putExtra(MainActivity.RUNG, rung)
                .putExtra(MainActivity.LAND, land)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK));
        finish();
        overridePendingTransition(0, 0);
        Runtime.getRuntime().exit(0);
    }
}

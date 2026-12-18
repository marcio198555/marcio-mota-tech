package com.motagames.arrows;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;

import androidx.activity.ComponentActivity;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.IntentSenderRequest;
import androidx.activity.result.contract.ActivityResultContracts;

import com.google.android.play.core.appupdate.AppUpdateInfo;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.InstallStatus;
import com.google.android.play.core.install.model.UpdateAvailability;

/**
 * Google Play in-app updates, "flexible" kind: when Play has a newer version,
 * Play's own small dialog offers to download it while the game goes on; once
 * it is downloaded, the game offers a restart at a calm moment.
 *
 * Each new version is offered once. Nothing happens, and nothing is shown,
 * when the app was not installed from Google Play or when anything fails.
 */
final class Updates {

    interface Listener {
        /** A newer version can be downloaded: the game calls {@link #start()} when it suits it. */
        void updateAvailable();

        /** The new version is downloaded: the game may offer {@link #complete()}. */
        void updateReady();
    }

    private final Listener listener;
    private final SharedPreferences prefs;
    private final ActivityResultLauncher<IntentSenderRequest> launcher;
    private AppUpdateManager manager;
    private AppUpdateInfo pending;
    private final InstallStateUpdatedListener installListener;

    /** Must be created before the activity is started (it registers for an activity result). */
    Updates(ComponentActivity activity, Listener listener) {
        this.listener = listener;
        this.prefs = activity.getSharedPreferences("fletch_update", Context.MODE_PRIVATE);
        this.launcher = activity.registerForActivityResult(
                new ActivityResultContracts.StartIntentSenderForResult(), result -> {
                    // Accepted or declined: Play reports the download itself, nothing to do here.
                });
        this.installListener = state -> {
            if (state.installStatus() == InstallStatus.DOWNLOADED) listener.updateReady();
        };
        try {
            manager = AppUpdateManagerFactory.create(activity);
            manager.registerListener(installListener);
        } catch (RuntimeException e) {
            manager = null;
        }
    }

    /** Asks Play whether a newer version exists (at start) or is waiting to be installed. */
    void check() {
        if (manager == null) return;
        try {
            manager.getAppUpdateInfo()
                    .addOnSuccessListener(info -> {
                        if (info.installStatus() == InstallStatus.DOWNLOADED) {
                            listener.updateReady();
                        } else if (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                                && info.isUpdateTypeAllowed(AppUpdateType.FLEXIBLE)
                                && prefs.getInt("offered", 0) < info.availableVersionCode()) {
                            pending = info;
                            listener.updateAvailable();
                        }
                    })
                    .addOnFailureListener(e -> {
                        // Not installed from Google Play, no network...: stay silent.
                    });
        } catch (RuntimeException e) {
            // Same: no updates through Play here.
        }
    }

    /** Shows Play's download dialog for the version found by {@link #check()}. */
    void start() {
        AppUpdateInfo info = pending;
        pending = null;
        if (manager == null || info == null) return;
        prefs.edit().putInt("offered", info.availableVersionCode()).apply();
        try {
            manager.startUpdateFlowForResult(info, launcher,
                    AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build());
        } catch (RuntimeException e) {
            Log.w(MainActivity.TAG, "update: dialog not shown", e);
        }
    }

    /** Installs the downloaded version; Play restarts the game. */
    void complete() {
        if (manager == null) return;
        try {
            manager.completeUpdate();
        } catch (RuntimeException e) {
            Log.w(MainActivity.TAG, "update: not installed", e);
        }
    }

    void stop() {
        if (manager == null) return;
        try {
            manager.unregisterListener(installListener);
        } catch (RuntimeException ignored) {
            // already gone
        }
    }
}

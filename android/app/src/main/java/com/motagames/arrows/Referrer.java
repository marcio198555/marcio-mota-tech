package com.motagames.arrows;

import android.content.Context;
import android.net.Uri;
import android.os.RemoteException;

import androidx.annotation.Nullable;

import com.android.installreferrer.api.InstallReferrerClient;
import com.android.installreferrer.api.InstallReferrerStateListener;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * 2.1: a player who installs the app from the web version has already done the
 * first levels there. The link to Google Play carries the level reached
 * (utm_source=web&utm_medium=game&lv=12) and Google Play hands it to the app.
 *
 * Asked once, at the very first launch. Nothing is kept and nothing is sent;
 * when anything goes wrong, the game simply starts at level 1.
 */
final class Referrer {

    interface Listener {
        /** Called on the main thread, only when there is a level to start from. */
        void level(int level);
    }

    private static final Pattern LEVEL = Pattern.compile("(?:^|&)lv=(\\d{1,2})(?:&|$)");
    private static final int FIRST = 2;
    private static final int LAST = 60;

    private Referrer() {
    }

    static void read(Context context, Listener listener) {
        try {
            final InstallReferrerClient client = InstallReferrerClient.newBuilder(context).build();
            client.startConnection(new InstallReferrerStateListener() {
                @Override
                public void onInstallReferrerSetupFinished(int responseCode) {
                    int level = 0;
                    try {
                        if (responseCode == InstallReferrerClient.InstallReferrerResponse.OK) {
                            level = levelIn(client.getInstallReferrer().getInstallReferrer());
                        }
                        client.endConnection();
                    } catch (RemoteException | RuntimeException ignored) {
                        // Google Play did not answer: level 1, as for everyone.
                    }
                    if (level > 0) listener.level(level);
                }

                @Override
                public void onInstallReferrerServiceDisconnected() {
                    // Asked once: no second try.
                }
            });
        } catch (RuntimeException ignored) {
            // No Google Play on this device.
        }
    }

    /** The level in a referrer text, 0 when there is none (or not one from 2 to 60). */
    static int levelIn(@Nullable String referrer) {
        if (referrer == null) return 0;
        Matcher m = LEVEL.matcher(Uri.decode(referrer));
        if (!m.find()) return 0;
        int level = Integer.parseInt(m.group(1));
        return level >= FIRST && level <= LAST ? level : 0;
    }
}

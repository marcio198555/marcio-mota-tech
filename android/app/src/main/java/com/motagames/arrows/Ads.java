package com.motagames.arrows;

import android.content.Context;
import android.os.Handler;
import android.util.Log;

import androidx.activity.ComponentActivity;
import androidx.annotation.NonNull;

import com.google.android.libraries.ads.mobile.sdk.MobileAds;
import com.google.android.libraries.ads.mobile.sdk.common.AdLoadCallback;
import com.google.android.libraries.ads.mobile.sdk.common.AdRequest;
import com.google.android.libraries.ads.mobile.sdk.common.AgeRestrictedTreatment;
import com.google.android.libraries.ads.mobile.sdk.common.FullScreenContentError;
import com.google.android.libraries.ads.mobile.sdk.common.LoadAdError;
import com.google.android.libraries.ads.mobile.sdk.common.RequestConfiguration;
import com.google.android.libraries.ads.mobile.sdk.initialization.InitializationConfig;
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAd;
import com.google.android.libraries.ads.mobile.sdk.interstitial.InterstitialAdEventCallback;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAd;
import com.google.android.libraries.ads.mobile.sdk.rewarded.RewardedAdEventCallback;
import com.google.android.ump.ConsentForm;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Google AdMob (Google Mobile Ads "Next-Gen" SDK): one full-screen ad kept
 * ready for the break between two levels, and one rewarded video kept ready
 * for hints and extra hearts.
 *
 * No ad is requested before the consent step has run (required in Europe and
 * Switzerland). 3.0: Google's question is loaded in silence and shown only when
 * the game says so, between two boards: ask(). The SDK reports its events on background threads; everything
 * here is brought back to the main thread before any state is touched.
 */
final class Ads {

    interface Listener {
        void interstitialDone();

        void rewardedDone(boolean earned);

        /** 3.0: answer to ask(): true when Google's consent question was on screen. */
        void consentDone(boolean shown);

        /** 3.0.1: the ad has taken the screen. */
        void adOnScreen();
    }

    private final ComponentActivity activity;
    private final Listener listener;
    private final Handler main;
    private final AtomicBoolean started = new AtomicBoolean(false);
    private ConsentInformation consent;
    private InterstitialAd interstitial;
    private RewardedAd rewarded;
    private volatile boolean rewardedReady;
    private boolean loadingInterstitial;
    private boolean loadingRewarded;
    private int failedInterstitial;
    private int failedRewarded;
    private boolean stopped;
    private boolean ready;
    private boolean muted;
    private boolean consentBusy;
    private int consentFailures;
    /** 3.0: Google's question, loaded and waiting for a calm moment. */
    private ConsentForm form;
    private boolean formBusy;
    /** 3.0: the question is on screen. */
    private boolean asking;
    /** Ends the ad on screen, whichever way it ends. Null when no ad is showing. */
    private Runnable closeShowing;
    /** True once the ad asked for has really taken the screen. */
    private boolean covered;
    /** 3.0.1: the game itself is in front. */
    private boolean front = true;
    /** 3.0.1: the closed ad whose answer the game gets once it is in front again. */
    private Runnable waiting;
    private volatile boolean breakReady;
    /** 3.0.2: false on a phone where no way back from an ad break works (MainActivity, rung 4). */
    private volatile boolean breaks = true;
    /** 5.0: see begin(). */
    private boolean young;

    Ads(ComponentActivity activity, Listener listener, Handler main) {
        this.activity = activity;
        this.listener = listener;
        this.main = main;
    }

    private void ui(Runnable r) {
        main.post(r);
    }

    // ---- consent ----

    /**
     * 2.1: starts once, whatever the number of calls. 3.0: nothing appears on screen. 5.0: `minor`: the player has said
     * that he is 13 to 15 (younger players never get here): no question to him, only advertisements fit for children, and
     * none that is chosen by what he did elsewhere.
     */
    void begin(boolean minor) {
        if (consent != null || stopped) return;
        young = minor;
        start();
    }

    private void start() {
        consent = UserMessagingPlatform.getConsentInformation(activity);
        requestConsent();
        // Consent given in an earlier session is still valid: start right away.
        initIfAllowed();
    }

    /** Called when something else takes the screen: an ad, or another app. */
    void pause() {
        front = false;
        if (closeShowing != null) covered = true;
    }

    /** 3.0.1: from here on nobody sees the game: Android's own curtain is put in front of it (MainActivity). */
    private void onScreen() {
        if (closeShowing == null) return; // closed already
        covered = true;
        listener.adOnScreen();
    }

    /**
     * 3.0.1: the ad says that it is closed. The game goes on when it is really in front again: a board that begins under
     * the ad loses its entrance, and the phone has enough to do in that moment.
     */
    private void ended(Runnable close) {
        Trail.add("ads: ended, game " + (front ? "in front" : "not in front yet")); // 3.0.2
        if (front) close.run();
        else {
            waiting = close;
            main.postDelayed(close, 1500); // at the latest
        }
    }

    /** 3.0.1: a break between two boards would really show an ad now. Read by the page, on another thread. */
    boolean breakReady() {
        return breakReady && breaks;
    }

    /** 3.0.2 */
    void setBreaks(boolean on) {
        breaks = on;
    }

    /** 3.0.1: an ad has the screen, or is about to. */
    boolean showing() {
        return closeShowing != null;
    }

    /** 3.0.1: the next ad is fetched later: loading it takes the breath of a small phone just when the player is back. */
    private void loadLater(Runnable load, long ms) {
        main.postDelayed(() -> {
            if (!stopped) load.run();
        }, ms);
    }

    /**
     * An ad was asked to show. If nothing has taken the screen a few seconds
     * later, it never will: give the game its answer instead of leaving the
     * player waiting.
     */
    private void expectCover(Runnable close) {
        covered = false;
        main.postDelayed(() -> {
            if (closeShowing == close && !covered) {
                Trail.add("ads: nothing appeared, moving on");
                close.run();
            }
        }, 8000);
    }

    /** Called each time the game comes back to the front. */
    void resume() {
        front = true; // 3.0.1
        final Runnable next = waiting;
        waiting = null;
        if (next != null) main.postDelayed(next, 60);
        if (consent != null && !started.get() && !stopped && !asking) {
            consentFailures = 0;
            requestConsent();
        }
        // The game is in front again, so no ad covers it any more. If the SDK
        // did not say that the ad was closed, do not leave the player waiting.
        final Runnable pending = closeShowing;
        if (pending != null) main.postDelayed(pending, 2500);
    }

    private void requestConsent() {
        if (stopped || consentBusy) return;
        consentBusy = true;
        ConsentRequestParameters params = new ConsentRequestParameters.Builder()
                .setTagForUnderAgeOfConsent(young) // 5.0
                .build();
        consent.requestConsentInfoUpdate(activity, params,
                () -> ui(() -> {
                    consentBusy = false;
                    consentFailures = 0;
                    if (stopped) return;
                    if (questionWaits()) loadForm();
                    else initIfAllowed();
                }),
                requestError -> ui(() -> {
                    initIfAllowed();
                    if (!consentBusy) return; // the same failure can be reported twice
                    consentBusy = false;
                    Trail.add("consent request: " + requestError.getMessage());
                    // Usually a slow network at launch: ask again a little later.
                    if (!stopped && !started.get() && ++consentFailures <= 6) {
                        main.postDelayed(this::requestConsent, 4000L << Math.min(consentFailures - 1, 5));
                    }
                }));
    }

    /** 3.0: the law asks for an answer that this player has not given yet. */
    private boolean questionWaits() {
        return consent != null && consent.isConsentFormAvailable()
                && consent.getConsentStatus() == ConsentInformation.ConsentStatus.REQUIRED;
    }

    private void loadForm() {
        if (stopped || form != null || formBusy || asking) return;
        formBusy = true;
        UserMessagingPlatform.loadConsentForm(activity, loaded -> ui(() -> {
            formBusy = false;
            if (stopped || !questionWaits()) return;
            form = loaded;
            Trail.add("consent form: ready");
        }), error -> ui(() -> {
            formBusy = false;
            Trail.add("consent form: " + error.getMessage());
        }));
    }

    /** 3.0: a calm moment between two boards: the question, if one waits. The game always gets an answer. */
    void ask() {
        final ConsentForm ready = questionWaits() ? form : null;
        if (stopped || asking || closeShowing != null || ready == null) {
            // Not loaded yet (a slow network): it gets ready for the next calm moment.
            if (questionWaits()) loadForm();
            listener.consentDone(false);
            return;
        }
        form = null;
        asking = true;
        ready.show(activity, formError -> ui(() -> {
            if (!asking) return;
            asking = false;
            if (formError != null) Trail.add("consent form: " + formError.getMessage());
            else Trail.add("consent form: answered");
            initIfAllowed();
            if (!stopped) listener.consentDone(true);
        }));
    }

    boolean adChoicesRequired() {
        return consent != null
                && consent.getPrivacyOptionsRequirementStatus()
                == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED;
    }

    void showAdChoices() {
        if (stopped) return;
        UserMessagingPlatform.showPrivacyOptionsForm(activity, formError -> {
        });
    }

    // ---- start-up ----

    private static RequestConfiguration.MaxAdContentRating rating() {
        switch (BuildConfig.AD_RATING) {
            case "G":
                return RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_G;
            case "T":
                return RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_T;
            case "MA":
                return RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_MA;
            default:
                return RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_PG;
        }
    }

    private void initIfAllowed() {
        if (stopped || consent == null || !consent.canRequestAds()) return;
        if (!started.compareAndSet(false, true)) return;
        final Context app = activity.getApplicationContext();
        final InitializationConfig config = new InitializationConfig.Builder(BuildConfig.ADMOB_APP_ID)
                .setRequestConfiguration(new RequestConfiguration.Builder()
                        .setMaxAdContentRating(young ? RequestConfiguration.MaxAdContentRating.MAX_AD_CONTENT_RATING_G : rating())
                        .setAgeRestrictedTreatment(young // 5.0
                                ? AgeRestrictedTreatment.CHILD
                                : AgeRestrictedTreatment.UNSPECIFIED)
                        .build())
                .build();
        // The SDK must be started away from the main thread.
        new Thread(() -> {
            try {
                MobileAds.initialize(app, config);
            } catch (RuntimeException e) {
                Log.e(MainActivity.TAG, "ads: could not start", e);
                return;
            }
            ui(() -> {
                if (stopped) return;
                ready = true;
                MobileAds.setUserMutedApp(muted);
                Trail.add("ads: ready");
                loadInterstitial();
                loadRewarded();
            });
        }, "ads-start").start();
    }

    void stop() {
        stopped = true;
        interstitial = null;
        rewarded = null;
        rewardedReady = false;
        closeShowing = null;
        form = null;
    }

    /** Ads start silent when the player has turned the game sound off. */
    void setMuted(boolean value) {
        muted = value;
        if (ready && !stopped) MobileAds.setUserMutedApp(value);
    }

    private void later(Runnable r, int failures) {
        if (stopped) return;
        long delay = Math.min(300000L, 15000L * (1L << Math.min(failures - 1, 5)));
        main.postDelayed(() -> {
            if (!stopped) r.run();
        }, delay);
    }

    // ---- the ad between two levels ----

    private void loadInterstitial() {
        if (stopped || !ready || interstitial != null || loadingInterstitial) return;
        loadingInterstitial = true;
        InterstitialAd.load(new AdRequest.Builder(BuildConfig.INTERSTITIAL_ID).build(),
                new AdLoadCallback<InterstitialAd>() {
                    @Override
                    public void onAdLoaded(@NonNull InterstitialAd ad) {
                        ui(() -> {
                            loadingInterstitial = false;
                            failedInterstitial = 0;
                            if (stopped) return;
                            interstitial = ad;
                            breakReady = true;
                            Trail.add("ads: break ad loaded");
                        });
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError error) {
                        ui(() -> {
                            Trail.add("ads: break ad not loaded: " + error.getMessage());
                            loadingInterstitial = false;
                            later(Ads.this::loadInterstitial, ++failedInterstitial);
                        });
                    }
                });
    }

    /** Shows the ad if one is ready. The game always gets an answer. */
    void showInterstitial() {
        if (stopped || !breaks || closeShowing != null || interstitial == null) {
            listener.interstitialDone();
            loadInterstitial();
            return;
        }
        Trail.add("ads: break ad asked"); // 3.0.2
        final InterstitialAd ad = interstitial;
        interstitial = null;
        breakReady = false;
        final Runnable close = new Runnable() {
            @Override
            public void run() {
                if (closeShowing != this) return; // already ended
                closeShowing = null;
                listener.interstitialDone();
                loadLater(Ads.this::loadInterstitial, 20000);
            }
        };
        closeShowing = close;
        ad.setAdEventCallback(new InterstitialAdEventCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                Trail.add("ads: break ad on screen");
                ui(Ads.this::onScreen);
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                Trail.add("ads: closed"); // 3.0.2
                ui(() -> ended(close));
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull FullScreenContentError error) {
                Trail.add("ads: break ad not shown: " + error.getMessage());
                ui(close);
            }
        });
        expectCover(close);
        ad.show(activity);
    }

    // ---- the video the player chooses to watch ----

    private void loadRewarded() {
        if (stopped || !ready || rewarded != null || loadingRewarded) return;
        loadingRewarded = true;
        RewardedAd.load(new AdRequest.Builder(BuildConfig.REWARDED_ID).build(),
                new AdLoadCallback<RewardedAd>() {
                    @Override
                    public void onAdLoaded(@NonNull RewardedAd ad) {
                        ui(() -> {
                            loadingRewarded = false;
                            failedRewarded = 0;
                            if (stopped) return;
                            rewarded = ad;
                            rewardedReady = true;
                            Trail.add("ads: video loaded");
                        });
                    }

                    @Override
                    public void onAdFailedToLoad(@NonNull LoadAdError error) {
                        ui(() -> {
                            Trail.add("ads: video not loaded: " + error.getMessage());
                            loadingRewarded = false;
                            rewardedReady = false;
                            later(Ads.this::loadRewarded, ++failedRewarded);
                        });
                    }
                });
    }

    boolean rewardedReady() {
        return rewardedReady;
    }

    void showRewarded() {
        if (stopped || closeShowing != null || rewarded == null) {
            listener.rewardedDone(false);
            loadRewarded();
            return;
        }
        Trail.add("ads: video asked"); // 3.0.2
        final RewardedAd ad = rewarded;
        rewarded = null;
        rewardedReady = false;
        final AtomicBoolean earned = new AtomicBoolean(false);
        final Runnable close = new Runnable() {
            @Override
            public void run() {
                if (closeShowing != this) return; // already ended
                closeShowing = null;
                listener.rewardedDone(earned.get());
                loadLater(Ads.this::loadRewarded, 7000);
            }
        };
        closeShowing = close;
        ad.setAdEventCallback(new RewardedAdEventCallback() {
            @Override
            public void onAdShowedFullScreenContent() {
                Trail.add("ads: video on screen");
                ui(Ads.this::onScreen);
            }

            @Override
            public void onAdDismissedFullScreenContent() {
                Trail.add("ads: closed"); // 3.0.2
                ui(() -> ended(close));
            }

            @Override
            public void onAdFailedToShowFullScreenContent(@NonNull FullScreenContentError error) {
                Trail.add("ads: video not shown: " + error.getMessage());
                ui(close);
            }
        });
        expectCover(close);
        ad.show(activity, reward -> earned.set(true));
    }
}

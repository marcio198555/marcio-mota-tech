package com.motagames.arrows;

import android.media.AudioManager;
import android.media.AudioDeviceInfo;
import android.media.AudioDeviceCallback;
import android.Manifest;
import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.PixelCopy;
import android.view.View;
import android.util.Log;
import android.view.ViewGroup;
import android.view.ViewTreeObserver;
import android.webkit.ConsoleMessage;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.ProgressBar;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.content.ContextCompat;
import androidx.core.content.pm.ShortcutInfoCompat;
import androidx.core.content.pm.ShortcutManagerCompat;
import androidx.core.graphics.Insets;
import androidx.core.graphics.drawable.IconCompat;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

import com.google.android.play.core.review.ReviewManager;
import com.google.android.play.core.review.ReviewManagerFactory;

import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * The whole game is a web page shipped inside the app. This activity shows it
 * full screen and gives it what a web page cannot do alone: ads, vibration,
 * the back button, a backed-up copy of the saved game.
 */
public final class MainActivity extends ComponentActivity implements Ads.Listener, Updates.Listener {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/assets/index.html";
    private static final String PREFS = "fletch";
    static final String TAG = "Fletch";
    private static final int NIGHT = 0xFF0A0E1D;
    private static final int DAY = 0xFFECE7DC;
    /** 2.1: the site of the play links (the same host as in the manifest). */
    private static final String LINK_HOST = "marcio198555.github.io";
    private static final Pattern LINK_CODE = Pattern.compile("[A-Za-z0-9-]{2,24}");

    private final Handler main = new Handler(Looper.getMainLooper());
    private FrameLayout root;
    private WebView web;
    private Ads ads;
    private SharedPreferences prefs;
    private boolean pageReady;
    /** 3.0: the page has taken the place of the start picture (res/drawable/start.xml). */
    private boolean shown;
    private int pageColor = NIGHT;
    private String insetsJs = "";
    // 2.0.1 native: screens asked from outside (shortcut, notification), updates, reminder.
    /** Screen to open once the page is ready ("daily", "continue"...). */
    private final AtomicReference<String> pendingOpen = new AtomicReference<>(null);
    /** 2.1: code of the play link that opened the app, until the page takes it. */
    private final AtomicReference<String> pendingLink = new AtomicReference<>(null);
    /** 2.1: a picture is on its way to the share sheet. */
    private final AtomicBoolean sharing = new AtomicBoolean(false);
    /** Calls into the page made before it finished loading. */
    private final List<String> queuedJs = new ArrayList<>();
    /** 3.0.1: the game is in front (no ad, no other app over it). */
    private boolean front;
    /** 3.0.1: the system has ended the page's process. */
    private boolean pageGone;
    /** 3.0.1: it happened during an ad, so the player was between two boards. */
    private boolean goneInAd;
    /** 3.0.1: the new activity after such an end opens the board of the player. */
    private static boolean goOn;
    private static long lastGone = -60001;
    /** 3.0.1: in front of the game while an ad is on screen, until the game is painted again: see adOnScreen(). */
    private ImageView cover;
    private ProgressBar coverWait;
    /** The landscape of the board, very small: what the page shows behind the ad too. */
    private Bitmap land;
    /** Counts the covers: a check that belongs to an older one ends. */
    private int coverRun;
    private boolean coverAsked;
    private boolean leaving;
    /** This activity was made again (recreate). */
    private boolean again;
    private Updates updates;
    private ActivityResultLauncher<String> notificationPermission;
    /** The player said yes but notifications are off in the phone settings. */
    private boolean reminderWanted;
    /** Shortcuts on the app icon as last published ("lang|ids"), to publish only changes. */
    private String shortcutKey = null;
    /** Shortcuts the game wants (Blitz only once it is unlocked). */
    private String shortcutIds = "daily,continue";
    private OnBackPressedCallback backCallback;

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        applyBars(true);
        super.onCreate(savedInstanceState);
        // 4.0.1: a phone holds the game upright: lying on its side, the flat board was tiny and cut at the bottom, and the
        // names covered the egg. Tablets and desktop windows turn freely (res/values-sw600dp).
        if (getResources().getBoolean(R.bool.portrait_only)) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        Trail.open(this); // 3.0.2
        Trail.add("start" + (savedInstanceState != null ? " (made again)" : "") + ", process " + Process.myPid());
        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
        if (BuildConfig.DEBUG && savedInstanceState == null && getIntent() != null && getIntent().hasExtra("care")) {
            // Test builds only (emulator test): the rung of the ladder this phone is on.
            prefs.edit().putInt(CARE, getIntent().getIntExtra("care", 1)).apply();
        }
        readCare(); // 3.0.2
        updates = new Updates(this, this);
        notificationPermission = registerForActivityResult(
                new ActivityResultContracts.RequestPermission(), this::onNotificationPermission);

        root = new FrameLayout(this);
        root.setBackgroundResource(R.drawable.start);
        web = new WebView(this);
        web.setAlpha(0f);
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        cover = new ImageView(this);
        cover.setScaleType(ImageView.ScaleType.CENTER_CROP);
        cover.setVisibility(View.GONE);
        cover.setClickable(true); // a touch does not reach a game that nobody sees
        root.addView(cover, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        coverWait = new ProgressBar(this);
        coverWait.setVisibility(View.GONE);
        root.addView(coverWait, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER));
        setContentView(root);

        // The page draws under the status and navigation bars. Their sizes are
        // handed to it so that buttons never sit under a bar or a camera cut-out.
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            // 3.0.1: an ad in full screen hides the bars for a moment: the game under it keeps its places, so that nothing
            // jumps when the player comes back.
            Insets bars = insets.getInsetsIgnoringVisibility(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            float d = getResources().getDisplayMetrics().density;
            String now = String.format(Locale.US,
                    "(function(){var s=document.documentElement.style;"
                            + "s.setProperty('--sat','%.1fpx');s.setProperty('--sab','%.1fpx');"
                            + "s.setProperty('--sal','%.1fpx');s.setProperty('--sar','%.1fpx');"
                            + "window.dispatchEvent(new Event('resize'));})()",
                    bars.top / d, bars.bottom / d, bars.left / d, bars.right / d);
            if (now.equals(insetsJs)) return WindowInsetsCompat.CONSUMED; // 3.0.1
            insetsJs = now;
            if (pageReady) js(insetsJs);
            return WindowInsetsCompat.CONSUMED;
        });

        setUpWeb();
        ads = new Ads(this, this, main);
        ads.setBreaks(care < 4); // 3.0.2
        // 3.0.2: this start is a rung of the ladder after an ad (a new web view, or a new process): the same picture
        // stays in front until the new page is well.
        int rung = nextRung;
        Bitmap kept = nextLand;
        nextRung = 0;
        nextLand = null;
        if (rung == 0 && savedInstanceState == null && getIntent() != null) {
            rung = getIntent().getIntExtra(RUNG, 0);
            String name = getIntent().getStringExtra(LAND);
            getIntent().removeExtra(RUNG);
            if (rung > 0 && name != null && name.matches("[a-z]{1,16}(-day)?")) {
                landName = name;
                kept = landscape(name);
            }
        }
        final boolean rungStart = rung == 2 || rung == 3;
        if (rungStart) {
            Trail.add("this start is rung " + rung);
            freshRung = rung;
            land = kept;
            shown = true;
            web.setAlpha(1f);
            putCover();
        } else {
            holdSplash();
        }

        // Back (button or gesture, predictive back included): the game closes its
        // dialog or goes back one screen; on the home screen Android does what it
        // does for any app (back to the launcher, with its animation).
        backCallback = new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (!pageReady) {
                    systemBack();
                    return;
                }
                web.evaluateJavascript(
                        "(function(){try{return !!(window.__fletch&&window.__fletch.back())}catch(e){return false}})()",
                        value -> {
                            if (!"true".equals(value)) systemBack();
                        });
            }
        };
        getOnBackPressedDispatcher().addCallback(this, backCallback);

        if (savedInstanceState == null) takeOpen(getIntent());
        else if (goOn) { // 3.0.1: see startAgain()
            Trail.add("the game goes on with the board of the player");
            pendingOpen.set("continue");
        }
        goOn = false;
        if (BuildConfig.DEBUG && savedInstanceState == null && getIntent() != null
                && getIntent().getBooleanExtra("reminder_test", false)) {
            // Test builds only (emulator test): reminder on, and shown once right away.
            Reminder.setEnabled(this, true);
            Reminder.post(this);
        }
        // 2.1: very first launch, no saved game (not even from a phone backup): the player may come from the web version.
        if (savedInstanceState == null && !prefs.contains("save")) readReferrer();
        again = savedInstanceState != null;
        freshAt = SystemClock.uptimeMillis(); // 4.0.2
        web.loadUrl(startUrl());
        if (rungStart) awaitFresh(coverRun, SystemClock.uptimeMillis()); // 3.0.2
        // 2.1: ads start when the page says so (Bridge.startAds). 3.0: after the first levels, and nothing appears before a calm moment.
        Reminder.schedule(this); // the alarm may have been lost (app stopped by force)
        // App shortcuts are published when the page tells which ones it wants (shortcuts()).
    }

    // ---- 2.0.1 native: splash, back, screens from outside ----

    /** 3.0: the game appears softly over the start picture, once its first picture is really there. */
    private void showPage() {
        if (shown) return;
        shown = true;
        web.animate().alpha(1f).setDuration(260).withEndAction(() -> root.setBackgroundColor(pageColor));
    }

    /** Asks the page a few times a second whether its first landscape is there (game/src/scenery.ts, landed). */
    private void awaitPage(long until) {
        if (shown || isDestroyed()) return;
        if (SystemClock.uptimeMillis() > until) {
            showPage();
            return;
        }
        web.evaluateJavascript("document.documentElement.dataset.ready==='1'", value -> {
            if (!"true".equals(value)) {
                main.postDelayed(() -> awaitPage(until), 50);
                return;
            }
            web.postVisualStateCallback(1, new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long id) {
                    showPage();
                }
            });
            main.postDelayed(this::showPage, 400); // at the latest
        });
    }

    /** Keeps the splash screen (Android 12+) or the start picture until the page is drawn. */
    private void holdSplash() {
        final View content = findViewById(android.R.id.content);
        final long until = SystemClock.uptimeMillis() + 1800;
        content.getViewTreeObserver().addOnPreDrawListener(new ViewTreeObserver.OnPreDrawListener() {
            @Override
            public boolean onPreDraw() {
                if (pageReady || SystemClock.uptimeMillis() > until) {
                    content.getViewTreeObserver().removeOnPreDrawListener(this);
                    return true;
                }
                return false;
            }
        });
    }

    /** What Android does on back when the game has nothing to close. */
    private void systemBack() {
        backCallback.setEnabled(false);
        getOnBackPressedDispatcher().onBackPressed();
        backCallback.setEnabled(true);
    }

    @Override
    protected void onNewIntent(@NonNull Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        takeOpen(intent);
    }

    /** A shortcut or the reminder asks for a screen: open it now, or once the page is ready. */
    private void takeOpen(@Nullable Intent intent) {
        if (intent == null || (intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        takeLink(intent); // 2.1
        String screen = intent.getStringExtra(Reminder.EXTRA_OPEN);
        intent.removeExtra(Reminder.EXTRA_OPEN);
        if (screen == null || !screen.matches("[a-z]{1,16}")) return;
        try {
            ShortcutManagerCompat.reportShortcutUsed(this, screen);
        } catch (RuntimeException ignored) {
            // shortcut statistics only
        }
        if (pageReady) {
            pendingOpen.set(null);
            js("window.fletchOpen&&window.fletchOpen('" + screen + "')");
        } else {
            pendingOpen.set(screen);
        }
    }

    // ---- 2.1: play links (App Links), pictures to share, players from the web version ----

    /**
     * A friend's play link asks for a board: open it now, or once the page is
     * ready. One link opens one board, once: a new start from the recent apps
     * or after Android closed the app does not bring it back (see takeOpen and onCreate).
     */
    private void takeLink(Intent intent) {
        String code = linkCode(intent);
        if (code == null) return;
        intent.setData(null);
        if (pageReady) {
            pendingLink.set(null);
            openLink(code);
        } else {
            pendingLink.set(code);
        }
    }

    private void openLink(String code) {
        js("window.fletchLink&&window.fletchLink('" + code + "')");
    }

    /**
     * L37-3-83 from https://marcio198555.github.io/play/?c=L37-3-83, or null when
     * the link names no board. Only letters, digits and dashes ever reach the
     * page; a code made of anything else becomes "none", and the game says that
     * the link is unknown.
     */
    @Nullable
    private static String linkCode(Intent intent) {
        Uri uri = intent.getData();
        if (uri == null || !Intent.ACTION_VIEW.equals(intent.getAction()) || !uri.isHierarchical()
                || !"https".equals(uri.getScheme()) || !LINK_HOST.equals(uri.getHost())) {
            return null;
        }
        String path = uri.getPath();
        if (path == null || !path.startsWith("/play")) return null;
        // 3.0: a musical card (game/src/cards.ts): the page reads "card=<code>" like the address of the browser.
        String card = uri.getQueryParameter("card");
        if (card != null && card.matches("[A-Za-z0-9_-]{8,180}")) return "card=" + card;
        // 5.0: a board of the workshop (game/src/workshop.ts) stands behind the #, never sent to a server.
        String frag = uri.getFragment();
        if (frag != null && frag.matches("w=[A-Za-z0-9_-]{8,900}")) return frag;
        // 5.0: the code of a friend's kart race over the net (game/src/links.ts: kartLink)
        if (frag != null && frag.matches("kart=[0-3]{10}")) return frag;
        String code = uri.getQueryParameter("c");
        if (code == null) return null;
        Matcher m = LINK_CODE.matcher(code);
        return m.lookingAt() ? m.group() : "none";
    }

    /** The level reached in the browser, passed on by Google Play (Referrer.java): the game starts there. */
    private void readReferrer() {
        String test = BuildConfig.DEBUG && getIntent() != null ? getIntent().getStringExtra("referrer") : null;
        if (test != null) {
            // Test builds only: there is no Google Play install on the emulator.
            fromBrowser(Referrer.levelIn(test));
        } else {
            Referrer.read(this, this::fromBrowser);
        }
    }

    private void fromBrowser(int level) {
        if (level > 0 && !isDestroyed()) event("level", String.valueOf(level));
    }

    /** Share sheet with a picture (PNG in base64) and a text; the text alone when the picture cannot be used. */
    private void shareImage(String base64, String text) {
        if (text == null || text.isEmpty() || text.length() > 1000) return;
        if (!sharing.compareAndSet(false, true)) return; // a second tap while the first picture is being written
        new Thread(() -> {
            final Uri picture = SharePicture.write(getApplicationContext(), base64);
            main.post(() -> {
                sharing.set(false);
                if (isDestroyed()) return;
                if (picture == null) {
                    doShare(text);
                    return;
                }
                try {
                    startActivity(SharePicture.chooser(picture, text));
                } catch (ActivityNotFoundException ignored) {
                    // Nothing can share a picture on this device.
                }
            });
        }, "share-picture").start();
    }

    /** 5.0: share sheet with the film of a victory and a text; the text alone when the film cannot be used. */
    private void shareVideo(String base64, String mime, String text) {
        if (text == null || text.isEmpty() || text.length() > 1000) return;
        final boolean mp4 = "video/mp4".equals(mime);
        if (!mp4 && !"video/webm".equals(mime)) return;
        if (!sharing.compareAndSet(false, true)) return;
        new Thread(() -> {
            final Uri film = SharePicture.writeFilm(getApplicationContext(), base64, mp4);
            main.post(() -> {
                sharing.set(false);
                if (isDestroyed()) return;
                if (film == null) {
                    doShare(text);
                    return;
                }
                try {
                    startActivity(SharePicture.chooser(film, text, mime));
                } catch (ActivityNotFoundException ignored) {
                    // Nothing can share a film on this device.
                }
            });
        }, "share-film").start();
    }

    /**
     * Long press on the app icon, in the game language. The game says which
     * shortcuts it wants (shortcuts(ids)); the page opens them with
     * window.fletchOpen(id). A new one needs a line here and a line in main.ts.
     */
    private void publishShortcuts() {
        String key = Reminder.language(this) + "|" + shortcutIds;
        if (key.equals(shortcutKey)) return;
        shortcutKey = key;
        try {
            android.content.Context l = Reminder.localized(this);
            List<ShortcutInfoCompat> list = new ArrayList<>();
            for (String id : shortcutIds.split(",")) {
                if ("daily".equals(id)) {
                    list.add(shortcut(l, id, list.size(), R.string.shortcut_daily, R.string.shortcut_daily_long, R.drawable.ic_shortcut_daily));
                } else if ("blitz".equals(id)) {
                    list.add(shortcut(l, id, list.size(), R.string.shortcut_blitz, R.string.shortcut_blitz_long, R.drawable.ic_shortcut_blitz));
                } else if ("continue".equals(id)) {
                    list.add(shortcut(l, id, list.size(), R.string.shortcut_continue, R.string.shortcut_continue_long, R.drawable.ic_shortcut_play));
                }
            }
            ShortcutManagerCompat.setDynamicShortcuts(this, list);
        } catch (RuntimeException e) {
            Log.w(TAG, "shortcuts not set", e);
        }
    }

    private ShortcutInfoCompat shortcut(android.content.Context l, String id, int rank, int label, int longLabel, int icon) {
        Intent open = new Intent(this, MainActivity.class)
                .setAction(Intent.ACTION_VIEW)
                .putExtra(Reminder.EXTRA_OPEN, id);
        return new ShortcutInfoCompat.Builder(this, id)
                .setShortLabel(l.getString(label))
                .setLongLabel(l.getString(longLabel))
                .setIcon(IconCompat.createWithResource(this, icon))
                .setIntent(open)
                .setRank(rank)
                .build();
    }

    /** Sends a small event to the page (queued until the page is ready). Values are fixed words. */
    private void event(String kind, String value) {
        String code = "window.__fletch&&window.__fletch.event&&window.__fletch.event('" + kind + "','" + value + "')";
        if (pageReady) js(code);
        else queuedJs.add(code);
    }

    // ---- 3.0: headphones, for the sound around the head ----

    private final AudioDeviceCallback phones = new AudioDeviceCallback() {
        @Override
        public void onAudioDevicesAdded(AudioDeviceInfo[] added) {
            tellPhones();
        }

        @Override
        public void onAudioDevicesRemoved(AudioDeviceInfo[] removed) {
            tellPhones();
        }
    };
    private String phonesNow = "";

    private void tellPhones() {
        AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (am == null) return;
        String now = "0";
        for (AudioDeviceInfo d : am.getDevices(AudioManager.GET_DEVICES_OUTPUTS)) {
            int t = d.getType();
            if (t == AudioDeviceInfo.TYPE_WIRED_HEADPHONES || t == AudioDeviceInfo.TYPE_WIRED_HEADSET
                    || t == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || t == 22 /* USB headset */ || t == 26 /* BLE headset */) now = "1";
        }
        if (now.equals(phonesNow)) return;
        phonesNow = now;
        event("phones", now);
    }

    // ---- 2.0.1 native: daily reminder ----

    private String reminderInfo() {
        return String.format(Locale.US, "{\"on\":%b,\"allowed\":%b,\"offered\":%b,\"hour\":%d,\"minute\":%d}",
                Reminder.enabled(this), Reminder.allowed(this), Reminder.offered(this), Reminder.HOUR, Reminder.MINUTE);
    }

    /** The player turned the reminder on or off (Settings switch or the one-time offer). */
    private void reminderSet(boolean on) {
        Reminder.markOffered(this);
        reminderWanted = false;
        if (!on) {
            Reminder.setEnabled(this, false);
            event("reminder", "off");
            return;
        }
        if (Reminder.allowed(this)) {
            Reminder.setEnabled(this, true);
            event("reminder", "on");
            return;
        }
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED
                && (!Reminder.permissionAsked(this)
                || shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS))) {
            Reminder.markPermissionAsked(this);
            try {
                notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS);
                return;
            } catch (RuntimeException e) {
                Log.w(TAG, "reminder: permission not asked", e);
            }
        }
        // Android will not ask again: only the phone settings can allow notifications now.
        reminderWanted = true;
        event("reminder", "blocked");
    }

    private void onNotificationPermission(boolean granted) {
        if (granted && Reminder.allowed(this)) {
            Reminder.setEnabled(this, true);
            event("reminder", "on");
        } else {
            Reminder.setEnabled(this, false);
            event("reminder", granted ? "blocked" : "denied");
            reminderWanted = granted;
        }
    }

    private void openNotificationSettings() {
        Intent i;
        if (Build.VERSION.SDK_INT >= 26) {
            i = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
        } else {
            i = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()));
        }
        try {
            startActivity(i);
        } catch (ActivityNotFoundException e) {
            try {
                startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + getPackageName())));
            } catch (ActivityNotFoundException ignored) {
                // no settings screen on this device
            }
        }
    }

    // ---- 2.0.1 native: in-app updates (Google Play) ----

    @Override
    public void updateAvailable() {
        main.post(() -> event("update", "available"));
    }

    @Override
    public void updateReady() {
        main.post(() -> event("update", "ready"));
    }

    @SuppressLint({"SetJavaScriptEnabled", "ClickableViewAccessibility"})
    private void setUpWeb() {
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setTextZoom(100);
        web.setBackgroundColor(NIGHT);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setHapticFeedbackEnabled(true);
        web.setLongClickable(false);
        web.setOnLongClickListener(v -> true);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOST.equals(uri.getHost())) return false;
                openExternal(uri.toString());
                return true;
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                pageReady = true;
                if (!insetsJs.isEmpty()) js(insetsJs);
                if (!shown) awaitPage(SystemClock.uptimeMillis() + 2200);
                // 2.0.1 native: what arrived while the page was loading.
                for (String code : queuedJs) js(code);
                queuedJs.clear();
                String screen = pendingOpen.getAndSet(null);
                if (screen != null) js("window.fletchOpen&&window.fletchOpen('" + screen + "')");
                String code = pendingLink.getAndSet(null); // 2.1
                if (code != null) openLink(code);
            }

            @Override
            public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                // The system killed the page's process (low memory): start again cleanly.
                Trail.add("page: its process is gone, " + (front ? "starting again" : "starts again when the player is back"));
                pageReady = false;
                pageGone = true;
                goneInAd = ads.showing();
                root.setBackgroundResource(R.drawable.start);
                root.removeView(web);
                if (front) startAgain();
                else if (goneInAd) main.postDelayed(MainActivity.this::endDeadAd, 400);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onConsoleMessage(ConsoleMessage m) {
                // Page errors show up in the device log, which is how bugs get found.
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) {
                    Trail.add("page: " + m.message() + " (line " + m.lineNumber() + ")");
                } else if (BuildConfig.DEBUG) {
                    Log.d(TAG, "page: " + m.message());
                }
                return true;
            }
        });
        web.addJavascriptInterface(new Bridge(), "FletchNative");
    }

    /** Test builds can pass options to the page, e.g. to make it play by itself. */
    private String startUrl() {
        if (BuildConfig.DEBUG) {
            String q = getIntent() != null ? getIntent().getStringExtra("q") : null;
            if (q != null && (again || madeNew)) q = q.replaceAll("&(video|break)=[0-9]+", ""); // the test ad comes only once
            if (q != null && q.matches("[a-z0-9=&]{1,60}")) return HOME + "?" + q;
        }
        return HOME;
    }

    private void js(String code) {
        if (web != null && !pageGone) web.evaluateJavascript(code, null);
    }

    private void openExternal(String url) {
        if (url == null || !url.startsWith("https://")) return;
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (ActivityNotFoundException ignored) {
            // No browser on this device: nothing to open.
        }
    }

    private void doHaptic(String kind) {
        int c;
        if (kind != null && kind.startsWith("beat:")) {
            // 3.0: taps along with the notes of an arrow; the page has cut the list and the times already.
            String[] at = kind.substring(5).split(",");
            for (int i = 0; i < at.length && i < 8; i++) {
                final int tick = i == 0 ? HapticFeedbackConstants.KEYBOARD_TAP : HapticFeedbackConstants.CLOCK_TICK;
                int ms;
                try {
                    ms = Integer.parseInt(at[i]);
                } catch (NumberFormatException e) {
                    return;
                }
                if (ms <= 0) web.performHapticFeedback(tick);
                else if (ms <= 1500) main.postDelayed(() -> web.performHapticFeedback(tick), ms);
            }
            return;
        }
        if (kind != null && kind.startsWith("feel:")) {
            // 5.0: the collections: a tap of its own for what lies under the finger.
            String feel = kind.substring(5);
            if ("glass".equals(feel) || "chalk".equals(feel) || "thread".equals(feel) || "neon".equals(feel)) c = HapticFeedbackConstants.CLOCK_TICK;
            else if ("stone".equals(feel) || "metal".equals(feel)) c = HapticFeedbackConstants.CONTEXT_CLICK;
            else if ("leather".equals(feel) || "stars".equals(feel)) c = HapticFeedbackConstants.VIRTUAL_KEY;
            else c = HapticFeedbackConstants.KEYBOARD_TAP;
        } else if ("bump".equals(kind)) {
            c = Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.REJECT : HapticFeedbackConstants.LONG_PRESS;
        } else if ("win".equals(kind)) {
            c = Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM : HapticFeedbackConstants.VIRTUAL_KEY;
        } else {
            c = HapticFeedbackConstants.KEYBOARD_TAP;
        }
        web.performHapticFeedback(c);
    }

    private void applyTheme(boolean dark) {
        int color = dark ? NIGHT : DAY;
        pageColor = color;
        if (shown && web.getAlpha() == 1f) root.setBackgroundColor(color);
        web.setBackgroundColor(color);
        applyBars(dark);
    }

    /**
     * The game draws under see-through system bars (Android 15+ requires it,
     * older versions get the same look). Bar icons are light on the dark theme
     * and dark on the light one, whatever the phone's own dark mode says.
     */
    private void applyBars(boolean dark) {
        SystemBarStyle style = dark
                ? SystemBarStyle.dark(Color.TRANSPARENT)
                : SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT);
        EdgeToEdge.enable(this, style, style);
    }

    /** System share sheet with a short text (the "Challenge a friend" button). */
    private void doShare(String text) {
        if (text == null || text.isEmpty() || text.length() > 1000) return;
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain");
        send.putExtra(Intent.EXTRA_TEXT, text);
        try {
            startActivity(Intent.createChooser(send, null));
        } catch (ActivityNotFoundException ignored) {
            // Nothing can share text on this device.
        }
    }

    /** E-mail app with a message ready to write (the "Send feedback" button). */
    private void doMail(String to, String subject, String body) {
        if (to == null || !to.matches("[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}")) return;
        Intent mail = new Intent(Intent.ACTION_SENDTO, Uri.parse("mailto:"));
        mail.putExtra(Intent.EXTRA_EMAIL, new String[] {to});
        mail.putExtra(Intent.EXTRA_SUBJECT, subject == null ? "" : subject);
        mail.putExtra(Intent.EXTRA_TEXT, body == null ? "" : body);
        try {
            startActivity(mail);
        } catch (ActivityNotFoundException ignored) {
            // No e-mail app on this device.
        }
    }

    private void askReview() {
        try {
            ReviewManager manager = ReviewManagerFactory.create(this);
            manager.requestReviewFlow().addOnCompleteListener(task -> {
                if (task.isSuccessful() && !isFinishing() && !isDestroyed()) {
                    manager.launchReviewFlow(this, task.getResult());
                }
            });
        } catch (RuntimeException ignored) {
            // Rating sheet not available (app not installed from Google Play).
        }
    }

    // ---- ads -> page ----

    @Override
    public void interstitialDone() {
        // 3.0.2: an ad really had the screen (our cover is in front): the game goes on in a page made new
        if (covering() && !pageGone && !resigned && care < 4) {
            if (front) afterBreak();
            else breakOver = true; // as soon as the game is in front
            return;
        }
        web.resumeTimers();
        js("window.__fletch&&window.__fletch.interstitialDone()");
    }

    @Override
    public void rewardedDone(boolean earned) {
        web.resumeTimers(); // 3.0.2
        js("window.__fletch&&window.__fletch.rewardedDone(" + (earned ? "true" : "false") + ")");
    }

    /** 3.0 */
    @Override
    public void consentDone(boolean shown) {
        js("window.__fletch&&window.__fletch.consentDone(" + (shown ? "true" : "false") + ")");
    }

    // ---- 3.0.1 / 3.0.2: back from an ad ----
    //
    // During an ad a phone may take the graphics memory of the game away, and on some phones it does not come back: the
    // page lives, but its big canvases stay white, and Android shows old pictures in turn. 3.0.1 waited for the browser
    // to repair that. 3.0.2 does not wait and does not trust: after every ad break the page is LOADED AFRESH behind a
    // picture of our own (every canvas new, as at a start of the app, the one state known to work), the page is ASKED
    // whether each canvas is there, and Android LOOKS at the real picture on the screen once the cover is gone. If
    // that is not enough on a phone, the next rung of a ladder is taken, at once and from then on:
    //   1 a fresh page (web.reload)   2 a new web view (recreate)   3 a new process   4 no more ad breaks on this phone
    // The rung is kept per app version and web view version. Every step is written to the trail (Trail.java).

    private static final String CARE = "care";
    private static final String CARE_FOR = "careFor";
    static final String RUNG = "rung";
    static final String LAND = "land";
    /** The page must be well this long after it began to load (rungs 1 to 3), or after the return (in place). */
    private static final long FRESH_MS = 6500;
    /**
     * 4.0.2: ... but a page that lives and only needs its time is not a broken one. A slow phone, or one still busy with
     * putting the ad away, gets this long. Before, its page was given up after 6.5 s and made new again and again: 20 s
     * and more behind the cover, and no ad breaks on that phone afterwards (seen on the slow emulator, 28.12.2026).
     */
    private static final long SLOW_MS = 16000;
    /** 4.0.2: a page that is ready and says for this long that something is wrong with it is broken, not slow. */
    private static final long SICK_MS = 2000;
    private static final long AWAKE_MS = 3500;
    private static final long RETURN_MS = 12000;
    /** After the cover is gone Android looks at the screen at these moments (ms). */
    private static final long[] LOOKS = {350, 1000, 2500};

    /** The rung this phone starts on after an ad break (1 to 4). */
    private int care = 1;
    /** The rung that made the page now on its way (0: none is on its way). */
    private int freshRung;
    /** 4.0.2: when the page made new began to load, and when the newest page asked for the saved game (= it lives; any thread). */
    private long freshAt;
    private volatile long pageBorn;
    /** 4.0.2: since when the page made new, ready as it is, says that it is not well (0: it does not say so). */
    private long sickSince;
    /** Over a recreate(): the rung, and the picture of the cover. */
    private static int nextRung;
    private static Bitmap nextLand;
    /** Name of the landscape of the cover ("winter-day"), for a new process. */
    private String landName = "";
    /** The break was over while the ad still had the screen: the fresh page starts when the game is in front. */
    private boolean breakOver;
    /** This start of the game has given up making itself new: the player gets the game as it is. */
    private boolean resigned;
    /** The page of this activity was loaded again (rung 1). */
    private boolean madeNew;
    private long lastHealthLog;

    private void readCare() {
        String browser = "";
        try {
            android.content.pm.PackageInfo p = Build.VERSION.SDK_INT >= 26 ? WebView.getCurrentWebViewPackage() : null;
            if (p != null) browser = p.versionName;
        } catch (RuntimeException ignored) {
            // some phones answer with an error instead of nothing
        }
        String key = BuildConfig.VERSION_CODE + "/" + browser;
        if (!key.equals(prefs.getString(CARE_FOR, ""))) prefs.edit().putString(CARE_FOR, key).putInt(CARE, 1).apply();
        care = Math.max(1, Math.min(4, prefs.getInt(CARE, 1)));
        if (care > 1) Trail.add("this phone is on rung " + care + " after an ad");
    }

    @Override
    public void adOnScreen() {
        if (pageGone) return;
        putCover();
    }

    /** Our own picture in front of the game: the landscape of the board, or the colour of the page. */
    private void putCover() {
        coverRun++;
        coverAsked = false;
        cover.animate().cancel();
        if (land != null) cover.setImageBitmap(land);
        cover.setBackgroundColor(pageColor);
        cover.setAlpha(1f);
        cover.setVisibility(View.VISIBLE);
        coverWait.setVisibility(View.GONE);
    }

    private boolean covering() {
        return cover.getVisibility() == View.VISIBLE;
    }

    private static boolean well(@Nullable String health) {
        return health != null && health.replace("\\\"", "\"").contains("\"ok\":true");
    }

    /** 4.0.2: the page is ready and says itself that it is not well: lost canvases, dead timers. (A slow one is not ready yet.) */
    private static boolean sick(@Nullable String health) {
        return health != null && health.replace("\\\"", "\"").contains("\"ready\":true");
    }

    private void logHealth(String what, @Nullable String health) {
        long now = SystemClock.uptimeMillis();
        if (now - lastHealthLog < 1000) return;
        lastHealthLog = now;
        Trail.add(what + ": " + (health == null ? "no answer" : health.replace("\\\"", "\"")));
    }

    private static final String ASK_HEALTH = "(function(){try{var f=window.__fletch;"
            + "return f&&f.health?f.health():(f&&(!f.awake||f.awake())?'{\"ok\":true}':'{\"ok\":false}')}catch(e){return ''}})()";

    /** An ad break is over (the ad was really on the screen): the game goes on in a page made new. */
    private void afterBreak() {
        breakOver = false;
        if (pageGone || isFinishing() || isDestroyed()) return;
        if (resigned || care >= 4) { // nothing new can be made here: the old way
            web.resumeTimers();
            js("window.__fletch&&window.__fletch.interstitialDone()");
            return;
        }
        fresh(care, "ad break over");
    }

    /** Makes the game new on the rung given. The page has written down where it goes on (game/src/after.ts). */
    private void fresh(int rung, String why) {
        if (leaving || isFinishing() || isDestroyed()) return;
        if (resigned) {
            uncover();
            return;
        }
        if (!covering()) putCover();
        else coverRun++;
        coverAsked = false;
        Trail.add("made new, rung " + rung + ": " + why);
        if (rung <= 1) {
            freshRung = 1;
            pageReady = false;
            queuedJs.clear();
            madeNew = true;
            sickSince = 0;
            freshAt = SystemClock.uptimeMillis(); // 4.0.2
            web.resumeTimers();
            web.loadUrl(startUrl()); // the same address: a page made new
            awaitFresh(coverRun, SystemClock.uptimeMillis());
        } else if (rung == 2) {
            nextRung = 2;
            nextLand = land;
            goOn = false;
            leaving = true;
            main.post(this::recreate);
        } else if (rung == 3) {
            newProcess();
        } else {
            giveUp();
        }
    }

    /** The rung just taken was not enough: the next one, now and from now on. */
    private void climb(String why) {
        int next = Math.min(Math.max(care, freshRung) + 1, 4);
        care = next;
        prefs.edit().putInt(CARE, care).apply();
        Trail.add("rung " + next + " from now on: " + why);
        if (ads != null) ads.setBreaks(care < 4);
        fresh(next, why);
    }

    private void giveUp() {
        resigned = true;
        freshRung = 0;
        Trail.add("nothing more to try: the game as it is, and no more ad breaks on this phone");
        uncover();
    }

    /** A page made new is loading under the cover: shown when it says that it is well and its picture has arrived. */
    private void awaitFresh(final int run, final long from) {
        if (run != coverRun || pageGone || isFinishing() || isDestroyed()) return;
        if (!front) { // the clock runs while the game is in front
            main.postDelayed(() -> awaitFresh(run, SystemClock.uptimeMillis()), 200);
            return;
        }
        if (coverAsked) return; // 4.0.2: it has said that it is well: the cover goes within 700 ms (`show`), no clock any more
        final long now = SystemClock.uptimeMillis();
        final long ms = now - from;
        final boolean slow = pageBorn >= freshAt && (sickSince == 0 || now - sickSince < SICK_MS); // 4.0.2: it lives and does not complain
        if (ms > (slow ? SLOW_MS : FRESH_MS)) {
            Trail.add("made new, but not well after " + ms + " ms");
            climb("not well");
            return;
        }
        if (ms > 1600) coverWait.setVisibility(View.VISIBLE);
        main.postDelayed(() -> awaitFresh(run, from), 80); // whether or not the page answers
        if (!pageReady) return;
        web.evaluateJavascript(ASK_HEALTH, value -> {
            if (run != coverRun || coverAsked) return;
            if (!well(value)) {
                if (!sick(value)) sickSince = 0;
                else if (sickSince == 0) sickSince = SystemClock.uptimeMillis();
                logHealth("the new page", value);
                return;
            }
            coverAsked = true;
            final Runnable show = () -> {
                if (run != coverRun) return;
                Trail.add("the new page is well after " + (SystemClock.uptimeMillis() - from) + " ms (rung " + freshRung + ")");
                uncover();
                look(0);
            };
            web.postVisualStateCallback(3, new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long id) {
                    show.run();
                }
            });
            main.postDelayed(show, 700); // a phone that never says that the picture has arrived
        });
    }

    /** The game is in front again and its page was kept (after a video, or back from another app): is it well? */
    private void awaitAwake(final int run, final long from) {
        if (run != coverRun || !front || pageGone || isFinishing() || isDestroyed()) return;
        final long ms = SystemClock.uptimeMillis() - from;
        if (ms > (covering() ? AWAKE_MS : RETURN_MS)) {
            Trail.add("back in the game: it is not well after " + ms + " ms");
            js("window.__fletch&&window.__fletch.keep&&window.__fletch.keep()"); // where the fresh page goes on
            final int rung = Math.min(care, 3);
            main.postDelayed(() -> {
                if (run != coverRun) return;
                if (freshRung > 0) climb("not well after the return"); // this page was made new already
                else fresh(rung, "not well after the return");
            }, 120);
            return;
        }
        if (ms > 1100 && covering()) coverWait.setVisibility(View.VISIBLE);
        main.postDelayed(() -> awaitAwake(run, from), covering() ? 60 : 400); // whether or not the page answers
        if (coverAsked) return;
        web.evaluateJavascript(ASK_HEALTH, value -> {
            if (coverAsked || run != coverRun) return;
            if (!well(value)) {
                if (covering() || ms > 1500) logHealth("back in the game", value);
                return;
            }
            coverAsked = true;
            final boolean covered = covering();
            final Runnable show = () -> {
                if (run != coverRun) return;
                Trail.add("back in the game: well after " + (SystemClock.uptimeMillis() - from) + " ms");
                uncover();
                if (covered) look(0);
            };
            web.postVisualStateCallback(2, new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long id) {
                    show.run();
                }
            });
            main.postDelayed(show, 700);
        });
    }

    private void uncover() {
        coverRun++;
        if (!covering()) return;
        coverWait.setVisibility(View.GONE);
        cover.animate().alpha(0f).setDuration(180).withEndAction(() -> cover.setVisibility(View.GONE));
    }

    /**
     * 3.0.2: Android looks at what is really on the screen. A canvas whose graphics are lost is painted white by the
     * browser, whatever the page believes; a screen that is mostly pure white is never the game.
     */
    private void look(final int n) {
        if (Build.VERSION.SDK_INT >= 26 && n < LOOKS.length) {
            lookNow(n);
            return;
        }
        if (freshRung > 0 && n >= LOOKS.length) Trail.add("the picture on the screen is right (rung " + freshRung + ")");
        freshRung = 0;
        js("window.__fletch&&window.__fletch.settled&&window.__fletch.settled()"); // the page forgets where it had to go on
    }

    @androidx.annotation.RequiresApi(26)
    private void lookNow(final int n) {
        final int run = coverRun;
        main.postDelayed(() -> {
            if (run != coverRun || !front || covering() || isFinishing() || isDestroyed()) return;
            final int w = 27, h = 60;
            final Bitmap shot = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            try {
                PixelCopy.request(getWindow(), shot, result -> {
                    if (run != coverRun || !front || covering()) return;
                    if (result != PixelCopy.SUCCESS) {
                        Trail.add("look " + n + ": no picture (" + result + ")");
                        look(n + 1);
                        return;
                    }
                    int[] px = new int[w * h];
                    shot.getPixels(px, 0, w, 0, 0, w, h);
                    int white = 0;
                    long light = 0;
                    for (int p : px) {
                        int r = (p >> 16) & 255, g = (p >> 8) & 255, b = p & 255;
                        light += r + g + b;
                        if (r >= 252 && g >= 252 && b >= 252) white++;
                    }
                    int share = white * 100 / px.length;
                    Trail.add("look " + n + ": white " + share + " %, light " + light / (3L * px.length));
                    if (share >= (pageColor == NIGHT ? 45 : 85)) {
                        js("window.__fletch&&window.__fletch.keep&&window.__fletch.keep()");
                        putCover();
                        main.postDelayed(() -> climb("a white picture on the screen"), 120);
                    } else {
                        look(n + 1);
                    }
                }, main);
            } catch (IllegalArgumentException e) {
                look(n + 1); // a window without a surface, for a moment
            }
        }, n == 0 ? LOOKS[0] : LOOKS[n] - LOOKS[n - 1]);
    }

    /** Rung 3: a new process, which opens where the page said it goes on. */
    private void newProcess() {
        if (leaving || isFinishing() || isDestroyed()) return;
        leaving = true;
        coverRun++;
        js("window.__fletch&&window.__fletch.pause()"); // saves the game
        main.postDelayed(() -> {
            prefs.edit().putLong("newProcess", System.currentTimeMillis()).commit(); // and writes that game down too
            startActivity(new Intent(this, AgainActivity.class)
                    .putExtra(AgainActivity.OLD, Process.myPid())
                    .putExtra(RUNG, 3)
                    .putExtra(LAND, landName)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
            overridePendingTransition(0, 0);
        }, 200);
    }

    /** The small picture assets/worlds/c/NAME.webp of the game, out of focus (tools/clay/curtains.py). */
    @Nullable
    private Bitmap landscape(String name) {
        try (InputStream in = getAssets().open("assets/worlds/c/" + name + ".webp")) {
            return BitmapFactory.decodeStream(in);
        } catch (IOException e) {
            return null;
        }
    }

    // ---- lifecycle ----

    /**
     * 3.0.1: the ad was drawn by the same process as the page: it is gone too, a black screen without a button to close
     * it (seen on Android 15). The game comes to the front, which ends the ad; onResume() starts the page again.
     */
    private void endDeadAd() {
        if (!pageGone || front || isFinishing() || isDestroyed() || !ads.showing()) return;
        Trail.add("the ad on screen is dead too: back to the game");
        startActivity(new Intent(this, MainActivity.class)
                .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP));
    }

    /** 3.0.1: the page's process is gone: a new page. */
    private void startAgain() {
        if (!pageGone || isFinishing() || isDestroyed()) return;
        pageGone = false;
        long now = SystemClock.elapsedRealtime();
        // After an ad the next board opens; the second time within a minute it is the home screen, as at any other time.
        goOn = goneInAd && now - lastGone > 60000;
        lastGone = now;
        main.post(this::recreate);
    }

    @Override
    protected void onPause() {
        Trail.add("pause" + (ads != null && ads.showing() ? " (ad)" : "") + (isFinishing() ? " (finishing)" : "")); // 3.0.2
        front = false; // 3.0.1
        Reminder.gameVisible = false;
        if (pageReady) js("window.__fletch&&window.__fletch.pause()");
        if (ads != null) ads.pause();
        // 3.0.2: on a phone that has lost its graphics under an ad before, the page is not put to sleep under our own
        // ad: a page that never sleeps has nothing to wake up. (The ad's window is see-through for Android: only this
        // call hides the page.)
        if (care >= 2 && ads != null && ads.showing()) Trail.add("the page stays awake under the ad");
        else web.onPause();
        AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (am != null) am.unregisterAudioDeviceCallback(phones);
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        Trail.add("resume" + (pageGone ? " (page gone)" : "") + (pageReady ? "" : " (page not ready)")); // 3.0.2
        front = true; // 3.0.1
        if (pageGone) {
            startAgain();
            return;
        }
        web.onResume();
        web.resumeTimers(); // 3.0.2: timers are stopped for ALL web views of an app at once, an ad's own may have done it
        if (pageReady) {
            coverAsked = false;
            awaitAwake(++coverRun, SystemClock.uptimeMillis());
        }
        if (ads != null) ads.resume();
        if (breakOver) afterBreak(); // 3.0.2
        if (pageReady) js("window.__fletch&&window.__fletch.resume()");
        // 3.0: called at once with the devices that are there, and then whenever one comes or goes
        AudioManager am = (AudioManager) getSystemService(AUDIO_SERVICE);
        if (am != null) am.registerAudioDeviceCallback(phones, main);
        // 2.0.1 native
        Reminder.gameVisible = true;
        if (reminderWanted && Reminder.allowed(this)) {
            // Back from the phone settings with notifications now allowed.
            reminderWanted = false;
            Reminder.setEnabled(this, true);
            event("reminder", "on");
        }
        updates.check();
    }

    // 3.0.2: what the phone does to the game while something else has the screen
    @Override
    protected void onStop() {
        Trail.add("stop");
        super.onStop();
    }

    @Override
    protected void onStart() {
        super.onStart();
        Trail.add("start again in front");
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        Trail.add("trim memory " + level);
        if (pageReady) event("memory", String.valueOf(level)); // 5.0: the page gives back what it only keeps to be quick (game/src/kept.ts)
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        Trail.add(hasFocus ? "focus" : "no focus");
    }

    @Override
    protected void onDestroy() {
        Trail.add("destroy");
        ads.stop();
        updates.stop();
        main.removeCallbacksAndMessages(null);
        root.removeView(web);
        web.destroy();
        super.onDestroy();
    }

    /** Methods the game page can call. They arrive on a background thread. */
    private final class Bridge {
        /** 2.1: the ads wake up, once per start of the page. 3.0: in silence: Google's question (Europe) waits for askConsent(). */
        @JavascriptInterface
        public void startAds() {
            main.post(() -> {
                if (!isFinishing() && !isDestroyed()) ads.begin(false);
            });
        }

        /** 5.0: the same for a player of 13 to 15 (game/src/age.ts). Nobody younger, and nobody of unknown age, wakes them up. */
        @JavascriptInterface
        public void startAdsYoung() {
            main.post(() -> {
                if (!isFinishing() && !isDestroyed()) ads.begin(true);
            });
        }

        /** 3.0: a calm moment between two boards: Google's consent question, if one waits. Answer: consentDone(shown). */
        @JavascriptInterface
        public void askConsent() {
            main.post(() -> {
                if (!isFinishing() && !isDestroyed()) ads.ask();
            });
        }

        @JavascriptInterface
        public void showInterstitial() {
            main.post(() -> ads.showInterstitial());
        }

        @JavascriptInterface
        public void showRewarded(String tag) {
            main.post(() -> ads.showRewarded());
        }

        /** 3.0.1: a break between two boards would really show an ad now. */
        @JavascriptInterface
        public boolean breakReady() {
            return ads.breakReady();
        }

        /** 3.0.1: an ad comes: this landscape covers the game. */
        @JavascriptInterface
        public void curtain(String name) {
            if (name == null || !name.matches("[a-z]{1,16}(-day)?")) return;
            final Bitmap picture = landscape(name);
            main.post(() -> {
                land = picture;
                landName = name; // 3.0.2
            });
        }

        /** 3.0.2: pictures come but no timer fires: something stopped the timers of every web view of this app. */
        @JavascriptInterface
        public void wake() {
            main.post(() -> {
                Trail.add("timers of the page started again");
                web.resumeTimers();
            });
        }

        /** 3.0.2: a line of the page for the trail (Trail.java). */
        @JavascriptInterface
        public void trail(String line) {
            if (line != null && !line.isEmpty()) Trail.add("page: " + line);
        }

        /** 3.0.2: the report the player sends: the phone, what the page says about itself, the newest lines of the trail. */
        @JavascriptInterface
        public void sendReport(String page) {
            final String text = Trail.report(MainActivity.this, page == null ? "" : page.substring(0, Math.min(page.length(), 1500)));
            main.post(() -> {
                Intent send = new Intent(Intent.ACTION_SEND);
                send.setType("text/plain");
                send.putExtra(Intent.EXTRA_SUBJECT, "Fletch " + BuildConfig.VERSION_NAME);
                send.putExtra(Intent.EXTRA_TEXT, text);
                try {
                    startActivity(Intent.createChooser(send, null));
                } catch (ActivityNotFoundException ignored) {
                    // Nothing can share text on this device.
                }
            });
        }

        /** 3.0.1: the page cannot paint any more, and it does not get better. */
        @JavascriptInterface
        public void broken() {
            main.post(() -> {
                if (!front || pageGone) return;
                Trail.add("the page says that its canvases are lost");
                // 3.0.2: the ladder, not a new process at once
                if (freshRung > 0) climb("lost canvases");
                else fresh(Math.min(care, 3), "lost canvases");
            });
        }

        @JavascriptInterface
        public boolean rewardedReady() {
            return ads.rewardedReady();
        }

        @JavascriptInterface
        public void haptic(String kind) {
            main.post(() -> doHaptic(kind));
        }

        @JavascriptInterface
        public void openUrl(String url) {
            main.post(() -> openExternal(url));
        }

        @JavascriptInterface
        public void exitApp() {
            main.post(MainActivity.this::finish);
        }

        @JavascriptInterface
        public String appVersion() {
            return BuildConfig.VERSION_NAME;
        }

        @JavascriptInterface
        public void saveState(String json) {
            if (json != null && json.length() < 4000000) // 5.0: ten times as much (a longer one was not copied, without a word)
                 prefs.edit().putString("save", json).apply();
        }

        @JavascriptInterface
        public String loadState() {
            pageBorn = SystemClock.uptimeMillis(); // 4.0.2: every page asks for this once, first of all
            return prefs.getString("save", "");
        }

        @JavascriptInterface
        public void review() {
            main.post(MainActivity.this::askReview);
        }

        @JavascriptInterface
        public void share(String text) {
            main.post(() -> doShare(text));
        }

        @JavascriptInterface
        public void mail(String to, String subject, String body) {
            main.post(() -> doMail(to, subject, body));
        }

        @JavascriptInterface
        public boolean adChoicesRequired() {
            return ads.adChoicesRequired();
        }

        @JavascriptInterface
        public void showAdChoices() {
            main.post(() -> ads.showAdChoices());
        }

        @JavascriptInterface
        public void setTheme(boolean dark) {
            main.post(() -> applyTheme(dark));
        }

        @JavascriptInterface
        public void setSound(boolean on) {
            main.post(() -> ads.setMuted(!on));
        }

        // ---- 2.1 ----

        /** Code of the play link that started the app, or "". Given once. */
        @JavascriptInterface
        public String takeLink() {
            String s = pendingLink.getAndSet(null);
            return s == null ? "" : s;
        }

        /** Share sheet with a PNG picture (base64, no "data:" in front) and a text. */
        @JavascriptInterface
        public void shareImage(String base64Png, String text) {
            MainActivity.this.shareImage(base64Png, text);
        }

        @JavascriptInterface
        public void shareVideo(String base64, String mime, String text) {
            MainActivity.this.shareVideo(base64, mime, text);
        }

        // ---- 2.0.1 native ----

        /** Screen asked by a shortcut or the reminder before the page was ready, or "". */
        @JavascriptInterface
        public String takeOpen() {
            String s = pendingOpen.getAndSet(null);
            return s == null ? "" : s;
        }

        /** JSON: on, allowed (notifications can be shown), offered, hour, minute. */
        @JavascriptInterface
        public String reminderInfo() {
            return MainActivity.this.reminderInfo();
        }

        /** Turns the reminder on or off; the answer comes back as event('reminder', ...). */
        @JavascriptInterface
        public void reminderSet(boolean on) {
            main.post(() -> MainActivity.this.reminderSet(on));
        }

        /** The one-time offer was shown and declined. */
        @JavascriptInterface
        public void reminderOffered() {
            Reminder.markOffered(MainActivity.this);
        }

        /** Game language and whether today's daily challenge is done. */
        @JavascriptInterface
        public void reminderSync(String lang, boolean doneToday) {
            main.post(() -> {
                Reminder.sync(MainActivity.this, lang, doneToday);
                publishShortcuts();
            });
        }

        /** Shortcuts the game wants on the app icon, e.g. "daily,blitz,continue" (known ids only). */
        @JavascriptInterface
        public void shortcuts(String ids) {
            if (ids == null || !ids.matches("[a-z]{1,16}(,[a-z]{1,16}){0,4}")) return;
            main.post(() -> {
                shortcutIds = ids;
                publishShortcuts();
            });
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            main.post(MainActivity.this::openNotificationSettings);
        }

        /** Shows Play's download dialog for the newer version announced by event('update', 'available'). */
        @JavascriptInterface
        public void updateStart() {
            main.post(() -> updates.start());
        }

        /** Installs the downloaded version (announced by event('update', 'ready')); the game restarts. */
        @JavascriptInterface
        public void updateRestart() {
            main.post(() -> updates.complete());
        }
    }
}

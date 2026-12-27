package com.motagames.arrows;

import android.media.AudioManager;
import android.media.AudioDeviceInfo;
import android.media.AudioDeviceCallback;
import android.Manifest;
import android.annotation.SuppressLint;
import android.content.ActivityNotFoundException;
import android.content.Intent;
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
        Trail.open(this); // 3.0.2
        Trail.add("start" + (savedInstanceState != null ? " (made again)" : "") + ", process " + Process.myPid());
        prefs = getSharedPreferences(PREFS, MODE_PRIVATE);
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
        holdSplash();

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
        web.loadUrl(startUrl());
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
            if (q != null && again) q = q.replaceAll("&video=[0-9]+", ""); // the test video comes only once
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
        if ("bump".equals(kind)) {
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
        js("window.__fletch&&window.__fletch.interstitialDone()");
    }

    @Override
    public void rewardedDone(boolean earned) {
        js("window.__fletch&&window.__fletch.rewardedDone(" + (earned ? "true" : "false") + ")");
    }

    /** 3.0 */
    @Override
    public void consentDone(boolean shown) {
        js("window.__fletch&&window.__fletch.consentDone(" + (shown ? "true" : "false") + ")");
    }

    // ---- 3.0.1: back from an ad ----
    //
    // During an ad a phone may take the graphics memory of the game away. Then the page has nothing to show for a while,
    // and Android shows its two last pictures in turn: the game seems to hang and to flicker. So a picture of our own
    // stands in front of it from the moment the ad covers the screen until the page says that everything is painted
    // again AND its picture has really arrived. Should that not happen, the game starts again by itself, on its board.

    // The same check, without the picture, runs each time the game comes back from anywhere else.

    private static final long AWAKE_MS = 7000;
    private static final long RETURN_MS = 12000;

    @Override
    public void adOnScreen() {
        if (pageGone) return;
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

    private void awaitAwake(final int run, final long from) {
        if (run != coverRun || !front || pageGone || isFinishing() || isDestroyed()) return;
        final long ms = SystemClock.uptimeMillis() - from;
        if (ms > (covering() ? AWAKE_MS : RETURN_MS)) {
            Trail.add("back in the game: it is not painted after " + ms + " ms");
            newProcess();
            return;
        }
        if (ms > 1100 && covering()) coverWait.setVisibility(View.VISIBLE);
        main.postDelayed(() -> awaitAwake(run, from), covering() ? 60 : 400); // whether or not the page answers
        if (coverAsked) return;
        web.evaluateJavascript("!!(window.__fletch&&(!window.__fletch.awake||window.__fletch.awake()))", value -> {
            if (!"true".equals(value) || coverAsked || run != coverRun) return;
            coverAsked = true;
            web.postVisualStateCallback(2, new WebView.VisualStateCallback() {
                @Override
                public void onComplete(long id) {
                    if (run != coverRun) return;
                    Trail.add("back in the game: painted after " + (SystemClock.uptimeMillis() - from) + " ms");
                    uncover();
                }
            });
        });
    }

    private void uncover() {
        coverRun++;
        if (!covering()) return;
        coverWait.setVisibility(View.GONE);
        cover.animate().alpha(0f).setDuration(180).withEndAction(() -> cover.setVisibility(View.GONE));
    }

    /**
     * The graphics of this process are beyond help: a new one, which opens the board of the player. If that has just been
     * tried, the game is left as it is.
     */
    private void newProcess() {
        long now = System.currentTimeMillis();
        long last = prefs.getLong("newProcess", 0);
        if (leaving || isFinishing() || isDestroyed()) return;
        if (now >= last && now - last < 180000) {
            uncover();
            return;
        }
        leaving = true;
        coverRun++;
        js("window.__fletch&&window.__fletch.pause()"); // saves the game
        main.postDelayed(() -> {
            prefs.edit().putLong("newProcess", now).commit(); // and writes that game down too
            startActivity(new Intent(this, AgainActivity.class)
                    .putExtra(AgainActivity.OLD, Process.myPid())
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
        web.onPause();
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
                if (!isFinishing() && !isDestroyed()) ads.begin();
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
            main.post(() -> land = picture);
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
                Trail.add("the page has lost its canvases for good");
                newProcess();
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
            if (json != null && json.length() < 400000) prefs.edit().putString("save", json).apply();
        }

        @JavascriptInterface
        public String loadState() {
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

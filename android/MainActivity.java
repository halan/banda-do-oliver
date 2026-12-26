package br.com.halan.bandadooliver;

import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

public final class MainActivity extends Activity {
    private WebView player;
    private WebChromeClient.CustomViewCallback fullscreen;
    private static final String ORIGIN = "https://appassets.androidplatform.net";

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);
        player = new WebView(this);
        player.setBackgroundColor(0xffffedcb);
        player.setOnLongClickListener(new View.OnLongClickListener() {
            @Override public boolean onLongClick(View view) { return true; }
        });
        WebSettings settings = player.getSettings();
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(false);
        player.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view,
                    android.webkit.WebResourceRequest request) {
                return true;
            }
        });
        player.setWebChromeClient(new WebChromeClient() {
            private View overlay;
            @Override public void onShowCustomView(View view, CustomViewCallback callback) {
                overlay = view;
                fullscreen = callback;
                addContentView(view, new ViewGroup.LayoutParams(-1, -1));
                view.setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            }
            @Override public void onHideCustomView() {
                if (overlay == null) return;
                ((ViewGroup) overlay.getParent()).removeView(overlay);
                overlay = null;
                fullscreen = null;
            }
        });
        setContentView(player);
        // A stable HTTPS origin gives the bundled page its own localStorage.
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(
                getAssets().open("Banda-do-Oliver.html"), StandardCharsets.UTF_8))) {
            StringBuilder html = new StringBuilder();
            char[] buffer = new char[8192];
            int count;
            while ((count = reader.read(buffer)) != -1) html.append(buffer, 0, count);
            player.loadDataWithBaseURL(ORIGIN + "/",
                    html.toString(), "text/html", "UTF-8", null);
        } catch (IOException error) {
            throw new IllegalStateException(error);
        }
    }

    @Override public void onBackPressed() {
        if (fullscreen != null) fullscreen.onCustomViewHidden();
        else super.onBackPressed();
    }

    @Override protected void onPause() {
        player.evaluateJavascript("window.dispatchEvent(new Event('pagehide'))", null);
        player.onPause();
        super.onPause();
    }

    @Override protected void onResume() {
        super.onResume();
        player.onResume();
    }

    @Override protected void onDestroy() {
        ((ViewGroup) player.getParent()).removeView(player);
        player.destroy();
        super.onDestroy();
    }
}

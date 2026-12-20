package com.felix.millenialtv;

import android.app.Activity;
import android.app.UiModeManager;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONObject;

/** Shows the FTV page from the app's own files. The https address is virtual and never leaves the device. */
public class MainActivity extends Activity {
  static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/index.html";
  FrameLayout root; WebView web; View custom; WebChromeClient.CustomViewCallback customCb;
  boolean tv, full, loaded; long lastBack; String shared; int open; volatile boolean noAds = true; static volatile boolean visible;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    requestWindowFeature(Window.FEATURE_NO_TITLE);
    UiModeManager m = (UiModeManager) getSystemService(Context.UI_MODE_SERVICE);
    tv = (m != null && m.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION)
      || getPackageManager().hasSystemFeature("android.software.leanback") || getPackageManager().hasSystemFeature("amazon.hardware.fire_tv");
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    root = new FrameLayout(this); root.setBackgroundColor(0xff0d1220); setContentView(root);
    if (b == null) take(getIntent());
    start();
    bars();
  }

  void start() {
    try { web = new WebView(this); } catch (Throwable t) { message("This device has no working Android System WebView. Install or enable it, then open FTV again."); return; }
    root.addView(web, new FrameLayout.LayoutParams(-1, -1));
    web.setBackgroundColor(0xff0d1220); web.setFocusable(true); web.setFocusableInTouchMode(true); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false); web.setHorizontalScrollBarEnabled(false);
    WebSettings s = web.getSettings();
    Matcher v = Pattern.compile("Chrome/(\\d+)").matcher(s.getUserAgentString());
    if (v.find() && Integer.parseInt(v.group(1)) < 80) { root.removeView(web); web.destroy(); web = null; message("Android System WebView is too old on this device (version " + v.group(1) + "). Update it or the system software, then open FTV again."); return; }
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false);
    s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW); s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true);
    s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setSupportZoom(false); s.setCacheMode(WebSettings.LOAD_DEFAULT);
    s.setUserAgentString(s.getUserAgentString() + (tv ? " FTV-TV/1.2" : " FTV/1.2"));
    web.addJavascriptInterface(new Bridge(), "MTV");
    web.setWebViewClient(new Client()); web.setWebChromeClient(new Chrome());
    web.loadUrl(HOME); web.requestFocus();
  }

  void message(String t) {
    TextView x = new TextView(this); x.setText(t); x.setTextColor(Color.WHITE); x.setTextSize(20); x.setGravity(android.view.Gravity.CENTER); x.setPadding(80, 80, 80, 80);
    root.addView(x, new FrameLayout.LayoutParams(-1, -1));
  }

  class Bridge {
    @JavascriptInterface public void share(final String t) {
      if (t == null || t.length() > 200000) return;
      runOnUiThread(new Runnable() { public void run() {
        Intent i = new Intent(Intent.ACTION_SEND); i.setType("text/plain"); i.putExtra(Intent.EXTRA_SUBJECT, "FTV log"); i.putExtra(Intent.EXTRA_TEXT, t);
        try { startActivity(Intent.createChooser(i, "Share")); } catch (Exception e) { }
      } });
    }
    /** Stores the reminders and sets one alarm for each, so a notification appears while the app is closed. */
    @JavascriptInterface public void reminders(String json) { if (json != null && json.length() < 60000) Reminder.store(MainActivity.this, json); }
    @JavascriptInterface public void askNotify() { if (Build.VERSION.SDK_INT >= 33 && !tv) runOnUiThread(new Runnable() { public void run() { if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0) requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 7); } }); }
    @JavascriptInterface public void adblock(boolean on) { noAds = on; }
    @JavascriptInterface public int crashes() {
      android.content.SharedPreferences p = getSharedPreferences("mtv", MODE_PRIVATE); int n = p.getInt("crash", 0); p.edit().putInt("crash", 0).apply(); return n;
    }
    @JavascriptInterface public void state(final boolean f, final boolean asleep) {
      runOnUiThread(new Runnable() { public void run() {
        full = f; bars();
        if (asleep) getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
      } });
    }
  }

  class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
      Uri u = r.getUrl(); if (!HOST.equals(u.getHost())) return noAds && ad(u) ? new WebResourceResponse("text/plain", "utf-8", 403, "Blocked", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0])) : null;
      String p = u.getPath();
      if ("/page".equals(p)) return page(r, u.getQueryParameter("u"));
      if (p != null && p.startsWith("/yt/")) return youtube(p.substring(4), u.getQueryParameter("q"));
      try {
        if (p == null || p.equals("/") || p.equals("/index.html")) {
          Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
          return new WebResourceResponse("text/html", "utf-8", 200, "OK", h, getAssets().open("index.html"));
        }
      } catch (IOException e) { /* fall through to 404 */ }
      return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }
    /** Reads a public playlist or channel list from YouTube. No account, no cookies; runs on a WebView worker thread. */
    WebResourceResponse youtube(String ep, String q) {
      String path = "browse".equals(ep) ? "browse" : "resolve".equals(ep) ? "navigation/resolve_url" : null;
      if (path == null || q == null || q.length() > 9000) return text(404, "{}");
      HttpURLConnection c = null;
      try {
        JSONObject b = new JSONObject(q), cl = new JSONObject(); Locale l = Locale.getDefault();
        cl.put("clientName", "WEB").put("clientVersion", "2.20251201.00.00").put("hl", l.getLanguage()).put("gl", l.getCountry().length() == 2 ? l.getCountry() : "DE");
        b.put("context", new JSONObject().put("client", cl));
        c = (HttpURLConnection) new URL("https://www.youtube.com/youtubei/v1/" + path + "?prettyPrint=false").openConnection();
        c.setConnectTimeout(12000); c.setReadTimeout(20000); c.setRequestMethod("POST"); c.setDoOutput(true);
        c.setRequestProperty("Content-Type", "application/json"); c.setRequestProperty("User-Agent", "Mozilla/5.0"); c.setRequestProperty("Origin", "https://www.youtube.com");
        OutputStream o = c.getOutputStream(); o.write(b.toString().getBytes("UTF-8")); o.close();
        if (c.getResponseCode() != 200) return text(502, "{}");
        InputStream in = c.getInputStream(); ByteArrayOutputStream a = new ByteArrayOutputStream(); byte[] f = new byte[16384]; int n;
        while ((n = in.read(f)) > 0) { a.write(f, 0, n); if (a.size() > 12000000) break; }
        return new WebResourceResponse("application/json", "utf-8", 200, "OK", new HashMap<String, String>(), new ByteArrayInputStream(a.toByteArray()));
      } catch (Exception e) { return text(502, "{}"); } finally { if (c != null) c.disconnect(); }
    }
    /** Ad and tracking servers that YouTube's player talks to. */
    boolean ad(Uri u) {
      String h = u.getHost(), p = u.getPath(); if (h == null) return false; if (p == null) p = "";
      for (String d : new String[] { "doubleclick.net", "googlesyndication.com", "googleadservices.com", "googletagservices.com", "googletagmanager.com", "google-analytics.com", "2mdn.net", "adservice.google.com", "adservice.google.de", "imasdk.googleapis.com" }) if (h.equals(d) || h.endsWith("." + d)) return true;
      return (h.endsWith("youtube.com") || h.endsWith("youtube-nocookie.com")) && (p.startsWith("/pagead/") || p.startsWith("/ptracking") || p.startsWith("/api/stats/ads") || p.startsWith("/get_midroll_"));
    }
    /** Reads one web page as text so the search can look for videos in it. Only our own page may ask. */
    WebResourceResponse page(WebResourceRequest r, String a) {
      String o = r.getRequestHeaders() == null ? null : r.getRequestHeaders().get("Origin"); if (o != null && !o.equals("https://" + HOST)) return text(404, "");
      if (a == null || a.length() > 2000 || !(a.startsWith("https://") || a.startsWith("http://"))) return text(404, "");
      HttpURLConnection c = null;
      try {
        for (int i = 0; i < 5; i++) {
          c = (HttpURLConnection) new URL(a).openConnection(); c.setInstanceFollowRedirects(false); c.setConnectTimeout(10000); c.setReadTimeout(15000);
          c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"); c.setRequestProperty("Accept", "text/html,application/xhtml+xml,text/plain");
          int s = c.getResponseCode(); String l = c.getHeaderField("Location");
          if (s >= 300 && s < 400 && l != null) { a = new URL(new URL(a), l).toString(); c.disconnect(); if (!a.startsWith("http")) return text(502, ""); continue; }
          String t = c.getContentType(); if (s != 200 || t != null && !t.startsWith("text/") && !t.contains("html") && !t.contains("xml")) return text(502, "");
          String cs = "utf-8"; if (t != null) { Matcher m = Pattern.compile("charset=\"?([\\w-]+)").matcher(t); if (m.find()) cs = m.group(1); }
          InputStream in = c.getInputStream(); ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] f = new byte[16384]; int n; while ((n = in.read(f)) > 0) { b.write(f, 0, n); if (b.size() > 4000000) break; }
          return new WebResourceResponse("text/plain", "utf-8", 200, "OK", new HashMap<String, String>(), new ByteArrayInputStream(new String(b.toByteArray(), cs).getBytes("UTF-8")));
        }
        return text(502, "");
      } catch (Exception e) { return text(502, ""); } finally { if (c != null) c.disconnect(); }
    }
    WebResourceResponse text(int code, String t) { return new WebResourceResponse("application/json", "utf-8", code, code == 404 ? "Not Found" : "Bad Gateway", new HashMap<String, String>(), new ByteArrayInputStream(t.getBytes())); }
    @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { return r.isForMainFrame() && outside(r.getUrl()); }
    @SuppressWarnings("deprecation") @Override public boolean shouldOverrideUrlLoading(WebView w, String u) { return !u.contains("/embed/") && !u.contains("player.") && outside(Uri.parse(u)); }
    boolean outside(Uri u) {
      if (HOST.equals(u.getHost())) return false;
      String s = u.getScheme();
      if ("https".equals(s) || "http".equals(s)) try { startActivity(new Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); } catch (Exception e) { /* no browser on this device */ }
      return true;
    }
    @Override public void onPageFinished(WebView w, String u) { loaded = true; w.requestFocus(); share(); }
    @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) {
      android.content.SharedPreferences p = getSharedPreferences("mtv", MODE_PRIVATE); p.edit().putInt("crash", p.getInt("crash", 0) + 1).commit();
      hideCustom(); root.removeView(w); w.destroy(); web = null; loaded = false; start(); return true;
    }
  }

  ValueCallback<Uri[]> pick;
  @Override protected void onActivityResult(int q, int r, Intent i) {
    super.onActivityResult(q, r, i); if (q != 7 || pick == null) return;
    pick.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(r, i)); pick = null;
  }
  class Chrome extends WebChromeClient {
    @Override public boolean onShowFileChooser(WebView w, ValueCallback<Uri[]> cb, FileChooserParams p) {
      if (pick != null) pick.onReceiveValue(null); pick = cb;
      try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), 7); return true; }
      catch (Exception e) { pick = null; cb.onReceiveValue(null); return true; }
    }
    @Override public void onShowCustomView(View v, CustomViewCallback cb) {
      if (custom != null) { cb.onCustomViewHidden(); return; }
      custom = v; customCb = cb; v.setBackgroundColor(Color.BLACK); root.addView(v, new FrameLayout.LayoutParams(-1, -1, 17)); if (web != null) web.setVisibility(View.INVISIBLE); v.requestFocus(); bars();
    }
    @Override public void onHideCustomView() { hideCustom(); }
    @Override public android.graphics.Bitmap getDefaultVideoPoster() { return android.graphics.Bitmap.createBitmap(1, 1, android.graphics.Bitmap.Config.ARGB_8888); }
  }

  void hideCustom() {
    if (custom == null) return; root.removeView(custom); custom = null;
    if (customCb != null) customCb.onCustomViewHidden(); customCb = null;
    if (web != null) { web.setVisibility(View.VISIBLE); web.requestFocus(); } bars();
  }

  @SuppressWarnings("deprecation") void bars() {
    boolean hide = tv || full || custom != null;
    if (Build.VERSION.SDK_INT >= 28) { WindowManager.LayoutParams p = getWindow().getAttributes(); p.layoutInDisplayCutoutMode = hide ? 1 : 0; getWindow().setAttributes(p); }
    getWindow().getDecorView().setSystemUiVisibility(hide ? View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
      | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION : View.SYSTEM_UI_FLAG_VISIBLE);
  }

  /** "Share" from YouTube or a browser turns a link into a channel. */
  void take(Intent i) { if (i != null && i.hasExtra("ch")) { open = i.getIntExtra("ch", 0); i.removeExtra("ch"); } if (i != null && Intent.ACTION_SEND.equals(i.getAction())) { CharSequence t = i.getCharSequenceExtra(Intent.EXTRA_TEXT); if (t != null && t.length() < 2000) shared = t.toString(); } }
  void share() { if (open > 0 && loaded && web != null) { int n = open; open = 0; js("window.nativeOpen&&nativeOpen(" + n + ")"); } if (shared != null && loaded && web != null) { String t = shared; shared = null; js("window.nativeShare&&nativeShare(" + JSONObject.quote(t) + ")"); } }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); take(i); share(); }

  void js(String c) { if (web != null && loaded) web.evaluateJavascript(c, null); }

  static String keyName(int k) {
    switch (k) {
      case KeyEvent.KEYCODE_MENU: case KeyEvent.KEYCODE_SETTINGS: return "Menu";
      case KeyEvent.KEYCODE_CHANNEL_UP: return "ChannelUp";
      case KeyEvent.KEYCODE_CHANNEL_DOWN: return "ChannelDown";
      case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE: case KeyEvent.KEYCODE_MEDIA_PLAY: case KeyEvent.KEYCODE_MEDIA_PAUSE: return "MediaPlayPause";
      case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: return "MediaFastForward";
      case KeyEvent.KEYCODE_MEDIA_REWIND: return "MediaRewind";
      case KeyEvent.KEYCODE_MEDIA_NEXT: return "MediaTrackNext";
      case KeyEvent.KEYCODE_MEDIA_PREVIOUS: return "ChannelDown";
      case KeyEvent.KEYCODE_GUIDE: return "g";
      case KeyEvent.KEYCODE_SEARCH: return "/";
      default: return null;
    }
  }

  @Override public boolean dispatchKeyEvent(KeyEvent e) {
    int k = e.getKeyCode(); String n = keyName(k);
    if (n != null) { if (e.getAction() == KeyEvent.ACTION_DOWN) js("window.nativeKey&&nativeKey('" + n + "')"); return true; }
    if (k == KeyEvent.KEYCODE_BUTTON_A) return super.dispatchKeyEvent(new KeyEvent(e.getAction(), KeyEvent.KEYCODE_DPAD_CENTER));
    if (k == KeyEvent.KEYCODE_BACK || k == KeyEvent.KEYCODE_BUTTON_B) { if (e.getAction() == KeyEvent.ACTION_UP && !e.isCanceled()) back(); return true; }
    return super.dispatchKeyEvent(e);
  }

  void back() {
    if (custom != null) { hideCustom(); return; }
    if (web == null || !loaded) { finish(); return; }
    web.evaluateJavascript("!!(window.nativeBack&&nativeBack())", new android.webkit.ValueCallback<String>() { public void onReceiveValue(String v) {
      if ("true".equals(v)) return;
      long t = System.currentTimeMillis();
      if (t - lastBack < 2500) finish(); else { lastBack = t; js("toast('Press Back again to leave FTV.')"); }
    } });
  }
  @Override public void onBackPressed() { back(); }

  @Override protected void onPause() { super.onPause(); visible = false; js("window.nativePause&&nativePause()"); }
  @Override protected void onStop() { super.onStop(); if (web != null) web.onPause(); }
  @Override protected void onStart() { super.onStart(); if (web != null) web.onResume(); }
  @Override protected void onResume() { super.onResume(); visible = true; if (web != null) { web.onResume(); web.requestFocus(); } js("window.nativeResume&&nativeResume()"); bars(); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) bars(); }
  @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); bars(); }
  @Override protected void onDestroy() { if (web != null) { root.removeView(web); web.destroy(); web = null; } super.onDestroy(); }
}

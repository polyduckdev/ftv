package com.felix.millenialtv;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONObject;

/** Shows "starts now" notifications for reminders while FTV is closed. Also restores the alarms after a restart. */
public class Reminder extends BroadcastReceiver {
  static final int MAX = 40, MUTE = Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0;

  static synchronized void store(Context c, String json) {
    try { new JSONArray(json); } catch (Exception e) { return; }
    c.getSharedPreferences("mtv", Context.MODE_PRIVATE).edit().putString("remind", json).apply(); schedule(c, json);
  }

  static void schedule(Context c, String json) {
    AlarmManager m = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE); if (m == null) return;
    for (int i = 0; i < MAX; i++) m.cancel(PendingIntent.getBroadcast(c, i, new Intent(c, Reminder.class), PendingIntent.FLAG_UPDATE_CURRENT | MUTE));
    try {
      JSONArray a = new JSONArray(json);
      for (int i = 0, k = 0; i < a.length() && k < MAX; i++) {
        JSONObject o = a.getJSONObject(i); long at = o.getLong("s") - 60000; if (at < System.currentTimeMillis()) continue;
        Intent x = new Intent(c, Reminder.class).putExtra("n", o.getInt("n")).putExtra("t", o.optString("t")).putExtra("c", o.optString("c"));
        PendingIntent p = PendingIntent.getBroadcast(c, k++, x, PendingIntent.FLAG_UPDATE_CURRENT | MUTE);
        if (Build.VERSION.SDK_INT >= 23) m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, p); else m.set(AlarmManager.RTC_WAKEUP, at, p);
      }
    } catch (Exception e) { /* unreadable list: no alarms */ }
  }

  @SuppressWarnings("deprecation") @Override public void onReceive(Context c, Intent i) {
    if (Intent.ACTION_BOOT_COMPLETED.equals(i.getAction()) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(i.getAction())) { SharedPreferences p = c.getSharedPreferences("mtv", Context.MODE_PRIVATE); schedule(c, p.getString("remind", "[]")); return; }
    int n = i.getIntExtra("n", 0); if (n < 1 || MainActivity.visible) return;
    NotificationManager m = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE); if (m == null) return;
    Notification.Builder b;
    if (Build.VERSION.SDK_INT >= 26) { m.createNotificationChannel(new NotificationChannel("remind", "Reminders", NotificationManager.IMPORTANCE_HIGH)); b = new Notification.Builder(c, "remind"); } else b = new Notification.Builder(c).setPriority(Notification.PRIORITY_HIGH);
    Intent o = new Intent(c, MainActivity.class).putExtra("ch", n).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
    b.setSmallIcon(R.drawable.note).setContentTitle(i.getStringExtra("t")).setContentText("Starting on " + i.getStringExtra("c")).setAutoCancel(true).setContentIntent(PendingIntent.getActivity(c, 1000 + n, o, PendingIntent.FLAG_UPDATE_CURRENT | MUTE));
    m.notify(n, b.build());
  }
}

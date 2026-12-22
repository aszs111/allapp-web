package allapp.trial;

import android.Manifest;
import android.app.Activity;
import android.app.Application;
import android.content.*;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.location.*;
import android.net.Uri;
import android.os.*;
import android.telephony.TelephonyManager;
import android.view.*;
import android.widget.*;
import java.io.*;
import java.security.MessageDigest;
import java.util.*;
import org.json.*;

/** بوابة النسخة التجريبية: تُحقن في ملف APK وتعمل قبل واجهة التطبيق. */
public class Gate extends ContentProvider implements Application.ActivityLifecycleCallbacks {
    static final long DAY = 86400000L;
    static final int REQ = 7391;
    SharedPreferences p;
    JSONObject c;
    static Gate me;
    Activity top;
    Typeface font;
    Location loc;
    boolean counted, placeOk, asked, toasted;
    long since;
    final Handler h = new Handler(Looper.getMainLooper());
    final Runnable tick = new Runnable() { public void run() { if (top != null) { spend(); show(top); h.postDelayed(this, 20000); } } };

    @Override public boolean onCreate() {
        me = this;
        try {
            Context x = getContext();
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            InputStream in = x.getAssets().open("allapp_trial.json");
            byte[] b = new byte[4096];
            for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
            c = new JSONObject(o.toString("UTF-8"));
            p = x.getSharedPreferences("allapp_trial", 0);
            try { font = Typeface.createFromAsset(x.getAssets(), "allapp_trial.ttf"); } catch (Throwable t) { font = Typeface.SERIF; }
            ((Application) x.getApplicationContext()).registerActivityLifecycleCallbacks(this);
        } catch (Throwable t) { throw new RuntimeException("trial", t); }
        return true;
    }

    /** أكبر وقت رآه التطبيق، فلا يفيد إرجاع ساعة الجوال. */
    long now() {
        long t = Math.max(System.currentTimeMillis(), p.getLong("seen", 0));
        SharedPreferences.Editor e = p.edit().putLong("seen", t);
        if (!p.contains("first")) e.putLong("first", t);
        e.apply();
        return t;
    }

    void spend() {
        long t = SystemClock.elapsedRealtime();
        if (since > 0) p.edit().putLong("used", p.getLong("used", 0) + t - since).apply();
        since = t;
    }

    /** يعيد سبب المنع، أو null إن تحققت الشروط. الرمز «؟» يعني انتظار الموقع، و«#» طلب الرمز. */
    String blocked(Activity a) {
        long t = now();
        if (c.has("endMs") && t >= c.optLong("endMs")) return "انتهى تاريخ هذه النسخة التجريبية.";
        if (c.has("days") && t - p.getLong("first", t) >= c.optInt("days") * DAY) return "انتهت أيام التجربة.";
        if (c.has("opens") && p.getInt("opens", 0) > c.optInt("opens")) return "انتهى عدد مرات الفتح المسموح بها.";
        if (c.has("minutes") && p.getLong("used", 0) >= c.optLong("minutes") * 60000L) return "انتهت مدة الاستعمال المسموح بها.";
        JSONArray cs = c.optJSONArray("countries");
        if (cs != null && cs.length() > 0) {
            String k = country(a);
            boolean ok = false;
            for (int i = 0; i < cs.length(); i++) ok |= cs.optString(i).equalsIgnoreCase(k);
            if (!ok) return "هذه النسخة لا تعمل في هذا البلد.";
        }
        if (c.has("codeHash") && !p.getBoolean("code", false)) return "#";
        JSONObject ar = c.optJSONObject("area");
        if (ar != null && !placeOk) {
            if (loc == null) return "؟";
            float[] r = new float[1];
            Location.distanceBetween(loc.getLatitude(), loc.getLongitude(), ar.optDouble("lat"), ar.optDouble("lng"), r);
            if (r[0] > ar.optDouble("km") * 1000) return "هذه النسخة تعمل داخل منطقة محددة، وأنت خارجها الآن.";
            placeOk = true;
        }
        return null;
    }

    String country(Context x) {
        try {
            TelephonyManager m = (TelephonyManager) x.getSystemService(Context.TELEPHONY_SERVICE);
            String k = m.getNetworkCountryIso();
            if (k == null || k.isEmpty()) k = m.getSimCountryIso();
            if (k != null && !k.isEmpty()) return k;
        } catch (Throwable t) { /* جهاز بلا هاتف */ }
        return Locale.getDefault().getCountry();
    }

    String left() {
        List<String> l = new ArrayList<>();
        long t = now(), end = Long.MAX_VALUE;
        if (c.has("days")) end = p.getLong("first", t) + c.optInt("days") * DAY;
        if (c.has("endMs")) end = Math.min(end, c.optLong("endMs"));
        if (end != Long.MAX_VALUE) l.add("الأيام الباقية: " + (long) Math.ceil((end - t) / (double) DAY));
        if (c.has("opens")) l.add("مرات الفتح الباقية: " + Math.max(0, c.optInt("opens") - p.getInt("opens", 0)));
        if (c.has("minutes")) l.add("الدقائق الباقية: " + Math.max(0, c.optLong("minutes") - p.getLong("used", 0) / 60000));
        StringBuilder s = new StringBuilder("نسخة تجريبية");
        for (String x : l) s.append(" · ").append(x);
        return s.toString();
    }

    void show(final Activity a) {
        String why = blocked(a);
        boolean wall = a instanceof Wall;
        if (why == null) {
            if (wall) { a.finish(); return; }
            if (!toasted) { toasted = true; Toast.makeText(a, left(), Toast.LENGTH_LONG).show(); }
            return;
        }
        if (!wall) {
            a.startActivity(new Intent(a, Wall.class).addFlags(Intent.FLAG_ACTIVITY_REORDER_TO_FRONT | Intent.FLAG_ACTIVITY_NO_ANIMATION));
            return;
        }
        if (why.equals("؟")) { locate(a); why = "جارٍ التحقق من موقعك. فعّل الموقع واسمح به إن طُلب منك."; }
        boolean code = why.equals("#");
        if (code) why = "أدخل رمز التفعيل الذي وصلك.";
        TextView v = (TextView) a.findViewById(REQ);
        if (v != null && code == (a.findViewById(REQ + 1) != null)) { v.setText(why); return; }
        a.setContentView(build(a, why, code));
    }

    View build(final Activity a, String why, boolean code) {
        float k = a.getResources().getDisplayMetrics().density;
        int s = (int) (24 * k);
        LinearLayout v = new LinearLayout(a);
        v.setOrientation(LinearLayout.VERTICAL);
        v.setGravity(Gravity.CENTER);
        v.setPadding(s, s, s, s);
        v.setBackgroundColor(Color.rgb(20, 48, 58));
        v.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        v.addView(text(a, "نسخة تجريبية", 34, Color.WHITE));
        TextView m = text(a, why, 22, Color.rgb(214, 228, 230));
        m.setId(REQ);
        m.setPadding(0, s / 2, 0, s);
        v.addView(m);
        if (code) {
            final EditText e = new EditText(a);
            e.setId(REQ + 1);
            e.setSingleLine();
            e.setTextColor(Color.WHITE);
            e.setGravity(Gravity.CENTER);
            e.setTextSize(22);
            v.addView(e, new LinearLayout.LayoutParams((int) (240 * k), ViewGroup.LayoutParams.WRAP_CONTENT));
            v.addView(button(a, "تفعيل", new View.OnClickListener() { public void onClick(View w) {
                if (sha(c.optString("salt") + e.getText().toString().trim().toUpperCase(Locale.ROOT)).equals(c.optString("codeHash"))) { p.edit().putBoolean("code", true).apply(); show(a); }
                else e.setError("الرمز غير صحيح");
            } }));
        }
        v.addView(button(a, "إغلاق التطبيق", new View.OnClickListener() { public void onClick(View w) { a.finishAffinity(); } }));
        return v;
    }

    TextView text(Context x, String t, int sp, int col) {
        TextView v = new TextView(x);
        v.setText(t); v.setTextSize(sp); v.setTextColor(col); v.setTypeface(font); v.setGravity(Gravity.CENTER);
        return v;
    }

    View button(Context x, String t, View.OnClickListener l) {
        Button b = new Button(x);
        float k = x.getResources().getDisplayMetrics().density;
        GradientDrawable g = new GradientDrawable();
        g.setColor(Color.rgb(242, 107, 76)); g.setCornerRadius(14 * k);
        b.setBackground(g); b.setText(t); b.setTextSize(20); b.setTextColor(Color.rgb(28, 16, 12)); b.setTypeface(font); b.setOnClickListener(l);
        LinearLayout.LayoutParams q = new LinearLayout.LayoutParams((int) (240 * k), (int) (52 * k));
        q.topMargin = (int) (12 * k);
        b.setLayoutParams(q);
        return b;
    }

    static String sha(String s) {
        try {
            StringBuilder o = new StringBuilder();
            for (byte b : MessageDigest.getInstance("SHA-256").digest(s.getBytes("UTF-8"))) o.append(String.format(Locale.ROOT, "%02x", b));
            return o.toString();
        } catch (Exception e) { return ""; }
    }

    void locate(Activity a) {
        if (Build.VERSION.SDK_INT >= 23 && a.checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED
                && a.checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
            if (!asked) { asked = true; a.requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION}, REQ); }
            return;
        }
        LocationManager m = (LocationManager) a.getSystemService(Context.LOCATION_SERVICE);
        LocationListener l = new LocationListener() {
            public void onLocationChanged(Location x) { loc = x; if (top != null) show(top); }
            public void onStatusChanged(String s, int i, Bundle b) { }
            public void onProviderEnabled(String s) { }
            public void onProviderDisabled(String s) { }
        };
        for (String n : m.getProviders(true)) try {
            Location x = m.getLastKnownLocation(n);
            if (x != null && System.currentTimeMillis() - x.getTime() < 30 * 60000L && loc == null) loc = x;
            m.requestSingleUpdate(n, l, Looper.getMainLooper());
        } catch (Throwable t) { /* مزوّد غير متاح */ }
        if (loc != null) h.post(new Runnable() { public void run() { if (top != null) show(top); } });
    }

    public void onActivityCreated(Activity a, Bundle b) { if (!counted && !(a instanceof Wall)) { counted = true; p.edit().putInt("opens", p.getInt("opens", 0) + 1).apply(); } }
    public void onActivityResumed(Activity a) { top = a; since = SystemClock.elapsedRealtime(); show(a); h.removeCallbacks(tick); h.postDelayed(tick, 20000); }
    public void onActivityPaused(Activity a) { spend(); since = 0; if (top == a) { top = null; h.removeCallbacks(tick); } }
    public void onActivityStarted(Activity a) { }
    public void onActivityStopped(Activity a) { }
    public void onActivitySaveInstanceState(Activity a, Bundle b) { }
    public void onActivityDestroyed(Activity a) { }

    @Override public Cursor query(Uri u, String[] a, String b, String[] e, String f) { return null; }
    @Override public String getType(Uri u) { return null; }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}

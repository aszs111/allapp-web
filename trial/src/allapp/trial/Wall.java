package allapp.trial;

import android.app.Activity;
import android.os.Bundle;

/** شاشة المنع: تغطي التطبيق كله، والرجوع منها يغلقه. */
public class Wall extends Activity {
    @Override protected void onCreate(Bundle b) {
        setTheme(android.R.style.Theme_DeviceDefault_NoActionBar);
        super.onCreate(null);
    }
    @Override public void onBackPressed() { finishAffinity(); }
}

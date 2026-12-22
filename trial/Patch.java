import com.reandroid.apk.ApkModule;
import com.reandroid.archive.ByteInputSource;
import com.reandroid.arsc.chunk.xml.*;
import java.io.File;
import java.nio.file.*;

/** java -cp ARSCLib.jar:. Patch in.apk out.apk classes.dex config.json font.ttf */
public class Patch {
    public static void main(String[] a) throws Exception {
        ApkModule m = ApkModule.loadApkFile(new File(a[0]));
        int n = 1;
        while (m.containsFile(n == 1 ? "classes.dex" : "classes" + n + ".dex")) n++;
        put(m, "classes" + n + ".dex", a[2]);
        put(m, "assets/allapp_trial.json", a[3]);
        put(m, "assets/allapp_trial.ttf", a[4]);
        var man = m.getAndroidManifest();
        if (Files.readString(Path.of(a[3])).contains("\"area\"")) {
            man.addUsesPermission("android.permission.ACCESS_FINE_LOCATION");
            man.addUsesPermission("android.permission.ACCESS_COARSE_LOCATION");
        }
        ResXmlElement p = man.getApplicationElement().newElement("provider");
        p.getOrCreateAndroidAttribute("name", 0x01010003).setValueAsString("allapp.trial.Gate");
        p.getOrCreateAndroidAttribute("authorities", 0x01010018).setValueAsString(man.getPackageName() + ".allapp.trial");
        p.getOrCreateAndroidAttribute("exported", 0x01010010).setValueAsBoolean(false);
        p.getOrCreateAndroidAttribute("initOrder", 0x0101001a).setValueAsDecimal(9999);
        ResXmlElement w = man.getApplicationElement().newElement("activity");
        w.getOrCreateAndroidAttribute("name", 0x01010003).setValueAsString("allapp.trial.Wall");
        w.getOrCreateAndroidAttribute("exported", 0x01010010).setValueAsBoolean(false);
        w.getOrCreateAndroidAttribute("enableOnBackInvokedCallback", 0x0101066c).setValueAsBoolean(false);
        man.refreshFull();
        System.out.println(man.getPackageName() + " dex" + n);
        m.writeApk(new File(a[1]));
    }
    static void put(ApkModule m, String name, String f) throws Exception { m.add(new ByteInputSource(Files.readAllBytes(Path.of(f)), name)); }
}

package fr.astronix.sofubo;

import android.content.Intent;
import android.os.Bundle;
import android.os.Environment;
import com.getcapacitor.BridgeActivity;
import java.io.File;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ShareTargetPlugin.class);
        // Android killed the app and restores it with its first intent: a photo shared back then
        // would come again, even once sent.
        if (savedInstanceState != null) setIntent(new Intent(Intent.ACTION_MAIN));
        deleteCameraPhotos();
        super.onCreate(savedInstanceState);
    }

    /** "Take a photo": Capacitor keeps every original in this folder, private to the app. */
    private void deleteCameraPhotos() {
        File folder = getExternalFilesDir(Environment.DIRECTORY_PICTURES);
        File[] photos = folder == null ? null : folder.listFiles();
        if (photos != null) for (File photo : photos) photo.delete();
    }
}

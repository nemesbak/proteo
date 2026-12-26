package io.github.nemesbak.proteo;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(DescargasPlugin.class);
        super.onCreate(savedInstanceState);
        // descargas servidas con saltos de verdad (ver ClienteLocal)
        bridge.setWebViewClient(new ClienteLocal(bridge));
        EdgeToEdge.enable(this);
    }
}

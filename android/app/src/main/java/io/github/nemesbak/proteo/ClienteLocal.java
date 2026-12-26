package io.github.nemesbak.proteo;

import android.net.Uri;
import android.os.Environment;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeWebViewClient;
import java.io.File;
import java.io.FileInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/**
 * Sirve las descargas en /_proteo_/<nombre> con peticiones por rangos de verdad.
 * El servidor local de Capacitor no salta a la posición pedida y calcula mal el tamaño
 * de archivos de más de 2 GB, así que adelantar una película descargada fallaba.
 */
public class ClienteLocal extends BridgeWebViewClient {

    static final String PREFIJO = "/_proteo_/";
    private final File carpeta;

    public ClienteLocal(Bridge bridge) {
        super(bridge);
        carpeta = bridge.getContext().getExternalFilesDir(Environment.DIRECTORY_MOVIES);
    }

    @Override
    public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
        Uri u = request.getUrl();
        String ruta = u.getPath();
        if (ruta == null || !ruta.startsWith(PREFIJO) || carpeta == null) return super.shouldInterceptRequest(view, request);
        return servir(ruta.substring(PREFIJO.length()), request.getRequestHeaders());
    }

    WebResourceResponse servir(String nombre, Map<String, String> pide) {
        Map<String, String> cab = new HashMap<>();
        cab.put("Accept-Ranges", "bytes");
        cab.put("Cache-Control", "no-store");
        File f = new File(carpeta, nombre);
        try {
            // solo archivos sueltos de la propia carpeta de descargas
            if (nombre.isEmpty() || nombre.contains("/") || nombre.contains("..") || !f.isFile()
                || !f.getCanonicalFile().getParentFile().equals(carpeta.getCanonicalFile())) {
                return new WebResourceResponse("text/plain", null, 404, "Not Found", cab, null);
            }
            long total = f.length(), desde = 0, hasta = total - 1;
            String rango = pide.get("Range");
            if (rango == null) rango = pide.get("range");
            boolean parcial = false;
            if (rango != null && rango.startsWith("bytes=")) {
                String[] p = rango.substring(6).split(",")[0].trim().split("-", -1);
                try {
                    if (p[0].isEmpty()) { // bytes=-N: los últimos N
                        desde = Math.max(0, total - Long.parseLong(p[1]));
                    } else {
                        desde = Long.parseLong(p[0]);
                        if (p.length > 1 && !p[1].isEmpty()) hasta = Math.min(Long.parseLong(p[1]), total - 1);
                    }
                    parcial = true;
                } catch (NumberFormatException e) {
                    parcial = false;
                }
                if (parcial && (desde >= total || desde > hasta)) {
                    cab.put("Content-Range", "bytes */" + total);
                    return new WebResourceResponse("text/plain", null, 416, "Range Not Satisfiable", cab, null);
                }
            }
            FileInputStream fis = new FileInputStream(f);
            fis.getChannel().position(desde);
            long largo = hasta - desde + 1;
            cab.put("Content-Length", String.valueOf(largo));
            if (parcial) cab.put("Content-Range", "bytes " + desde + "-" + hasta + "/" + total);
            return new WebResourceResponse(tipo(nombre), null, parcial ? 206 : 200, parcial ? "Partial Content" : "OK", cab, new Tope(fis, largo));
        } catch (IOException e) {
            return new WebResourceResponse("text/plain", null, 500, "Error", cab, null);
        }
    }

    static String tipo(String n) {
        String x = n.toLowerCase();
        if (x.endsWith(".mp4")) return "video/mp4";
        if (x.endsWith(".vtt")) return "text/vtt";
        if (x.endsWith(".jpg") || x.endsWith(".jpeg")) return "image/jpeg";
        if (x.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }

    /** Corta la lectura al final del rango pedido. */
    static class Tope extends FilterInputStream {
        private long queda;

        Tope(InputStream in, long largo) {
            super(in);
            queda = largo;
        }

        @Override
        public int read() throws IOException {
            if (queda <= 0) return -1;
            int b = super.read();
            if (b >= 0) queda--;
            return b;
        }

        @Override
        public int read(byte[] b, int off, int len) throws IOException {
            if (queda <= 0) return -1;
            int n = super.read(b, off, (int) Math.min(len, queda));
            if (n > 0) queda -= n;
            return n;
        }

        @Override
        public int available() throws IOException {
            return (int) Math.min(Integer.MAX_VALUE, Math.min(queda, super.available()));
        }
    }
}

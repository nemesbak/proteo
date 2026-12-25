package io.github.nemesbak.proteo;

import android.app.DownloadManager;
import android.content.Context;
import android.database.Cursor;
import android.net.Uri;
import android.os.Environment;
import android.os.StatFs;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.util.Iterator;
import org.json.JSONException;

/**
 * Descargas para ver sin conexión. Usa el gestor de descargas de Android:
 * sigue aunque se cierre la app, reintenta solo y avisa en la barra de notificaciones.
 * Los archivos van a la carpeta privada de la app (se borran al desinstalarla).
 */
@CapacitorPlugin(name = "Descargas")
public class DescargasPlugin extends Plugin {

    private DownloadManager gestor() {
        return (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
    }

    private File carpeta() {
        File d = getContext().getExternalFilesDir(Environment.DIRECTORY_MOVIES);
        if (d != null && !d.exists()) d.mkdirs();
        return d;
    }

    @PluginMethod
    public void bajar(PluginCall call) {
        String url = call.getString("url"), nombre = call.getString("nombre");
        if (url == null || nombre == null || nombre.contains("/") || nombre.contains("..")) {
            call.reject("faltan datos");
            return;
        }
        DownloadManager.Request r = new DownloadManager.Request(Uri.parse(url));
        JSObject cab = call.getObject("cabeceras", new JSObject());
        Iterator<String> k = cab.keys();
        while (k.hasNext()) {
            String n = k.next();
            r.addRequestHeader(n, cab.getString(n));
        }
        r.setTitle(call.getString("titulo", nombre));
        r.setNotificationVisibility(call.getBoolean("aviso", true)
            ? DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED
            : DownloadManager.Request.VISIBILITY_HIDDEN);
        r.setAllowedOverMetered(call.getBoolean("datos", false));
        File destino = new File(carpeta(), nombre);
        if (destino.exists()) destino.delete();
        r.setDestinationUri(Uri.fromFile(destino));
        long id = gestor().enqueue(r);
        JSObject res = new JSObject();
        res.put("id", id);
        res.put("ruta", destino.getAbsolutePath());
        call.resolve(res);
    }

    @PluginMethod
    public void estado(PluginCall call) {
        JSArray ids = call.getArray("ids", new JSArray());
        JSArray lista = new JSArray();
        try {
            for (int i = 0; i < ids.length(); i++) {
                long id = ids.getLong(i);
                JSObject e = new JSObject();
                e.put("id", id);
                e.put("estado", "perdida");
                try (Cursor c = gestor().query(new DownloadManager.Query().setFilterById(id))) {
                    if (c != null && c.moveToFirst()) {
                        int st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                        e.put("estado", st == DownloadManager.STATUS_SUCCESSFUL ? "lista"
                            : st == DownloadManager.STATUS_FAILED ? "fallo"
                            : st == DownloadManager.STATUS_PAUSED ? "pausa" : "bajando");
                        e.put("bajado", c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)));
                        e.put("total", c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)));
                    }
                }
                lista.put(e);
            }
        } catch (JSONException ex) {
            call.reject("ids no válidos");
            return;
        }
        JSObject res = new JSObject();
        res.put("lista", lista);
        call.resolve(res);
    }

    @PluginMethod
    public void borrar(PluginCall call) {
        Long id = call.getLong("id");
        if (id != null && id > 0) gestor().remove(id);
        String ruta = call.getString("ruta");
        if (ruta != null) {
            File f = new File(ruta);
            // solo dentro de nuestra carpeta
            if (f.getAbsolutePath().startsWith(carpeta().getAbsolutePath())) f.delete();
        }
        call.resolve();
    }

    @PluginMethod
    public void espacio(PluginCall call) {
        StatFs s = new StatFs(carpeta().getAbsolutePath());
        JSObject res = new JSObject();
        res.put("libre", s.getAvailableBytes());
        call.resolve(res);
    }
}

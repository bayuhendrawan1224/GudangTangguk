package com.pakujang.fishingsupply;

import android.Manifest;
import android.app.Activity;
import android.content.ContentValues;
import android.content.Context;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import android.os.Environment;
import android.os.ParcelFileDescriptor;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

@CapacitorPlugin(
    name = "ReportFile",
    permissions = {
        @Permission(alias = "legacyStorage", strings = { Manifest.permission.WRITE_EXTERNAL_STORAGE })
    }
)
public class ReportFilePlugin extends Plugin {

    @PluginMethod
    public void downloadPdf(PluginCall call) {
        String fileName = getFileName(call);
        String pdfBase64 = getPdfBase64(call);
        if (fileName == null || pdfBase64 == null) return;

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q &&
            getPermissionState("legacyStorage") != PermissionState.GRANTED
        ) {
            requestPermissionForAlias("legacyStorage", call, "storagePermissionResult");
            return;
        }

        savePdf(call, fileName, pdfBase64);
    }

    @PermissionCallback
    private void storagePermissionResult(PluginCall call) {
        if (getPermissionState("legacyStorage") != PermissionState.GRANTED) {
            call.reject("Izin penyimpanan diperlukan untuk menyimpan PDF ke folder Download.");
            return;
        }

        String fileName = getFileName(call);
        String pdfBase64 = getPdfBase64(call);
        if (fileName != null && pdfBase64 != null) savePdf(call, fileName, pdfBase64);
    }

    @PluginMethod
    public void printPdf(PluginCall call) {
        String fileName = getFileName(call);
        String pdfBase64 = getPdfBase64(call);
        if (fileName == null || pdfBase64 == null) return;

        File printFile;
        try {
            byte[] pdf = Base64.decode(pdfBase64, Base64.DEFAULT);
            printFile = File.createTempFile("pakujang-report-", ".pdf", getContext().getCacheDir());
            try (FileOutputStream output = new FileOutputStream(printFile)) {
                output.write(pdf);
            }
        } catch (IllegalArgumentException | IOException error) {
            call.reject("Gagal menyiapkan PDF untuk dicetak.", error);
            return;
        }

        Activity activity = getActivity();
        PrintManager printManager = (PrintManager) getContext().getSystemService(Context.PRINT_SERVICE);
        if (activity == null || printManager == null) {
            printFile.delete();
            call.reject("Layanan cetak tidak tersedia di perangkat ini.");
            return;
        }

        File readyToPrint = printFile;
        activity.runOnUiThread(() -> {
            try {
                printManager.print(
                    fileName.replace(".pdf", ""),
                    new PdfPrintAdapter(readyToPrint),
                    new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build()
                );
                call.resolve();
            } catch (IllegalStateException | SecurityException error) {
                readyToPrint.delete();
                call.reject("Tidak dapat membuka menu cetak.", error);
            }
        });
    }

    private String getFileName(PluginCall call) {
        String fileName = call.getString("fileName");
        if (
            fileName == null ||
            !fileName.endsWith(".pdf") ||
            fileName.contains("/") ||
            fileName.contains("\\")
        ) {
            call.reject("Nama file PDF tidak valid.");
            return null;
        }
        return fileName;
    }

    private String getPdfBase64(PluginCall call) {
        String pdfBase64 = call.getString("pdfBase64");
        if (pdfBase64 == null || pdfBase64.isEmpty()) {
            call.reject("Data PDF kosong.");
            return null;
        }
        return pdfBase64;
    }

    private void savePdf(PluginCall call, String fileName, String pdfBase64) {
        Uri savedUri = null;
        try {
            byte[] pdf = Base64.decode(pdfBase64, Base64.DEFAULT);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                values.put(MediaStore.Downloads.MIME_TYPE, "application/pdf");
                values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                values.put(MediaStore.Downloads.IS_PENDING, 1);
                savedUri = getContext().getContentResolver().insert(
                    MediaStore.Downloads.EXTERNAL_CONTENT_URI,
                    values
                );
                if (savedUri == null) throw new IOException("Folder Download tidak dapat diakses.");

                try (OutputStream output = getContext().getContentResolver().openOutputStream(savedUri)) {
                    if (output == null) throw new IOException("File PDF tidak dapat ditulis.");
                    output.write(pdf);
                }

                ContentValues completed = new ContentValues();
                completed.put(MediaStore.Downloads.IS_PENDING, 0);
                getContext().getContentResolver().update(savedUri, completed, null, null);
            } else {
                File downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (!downloads.exists() && !downloads.mkdirs()) {
                    throw new IOException("Folder Download tidak dapat dibuat.");
                }
                File outputFile = new File(downloads, fileName);
                try (FileOutputStream output = new FileOutputStream(outputFile)) {
                    output.write(pdf);
                }
                savedUri = Uri.fromFile(outputFile);
            }

            JSObject result = new JSObject();
            result.put("uri", savedUri.toString());
            result.put("fileName", fileName);
            call.resolve(result);
        } catch (IllegalArgumentException | IOException | SecurityException error) {
            if (savedUri != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                getContext().getContentResolver().delete(savedUri, null, null);
            }
            call.reject("Gagal menyimpan PDF ke folder Download.", error);
        }
    }

    private static final class PdfPrintAdapter extends PrintDocumentAdapter {
        private final File pdfFile;

        private PdfPrintAdapter(File pdfFile) {
            this.pdfFile = pdfFile;
        }

        @Override
        public void onLayout(
            PrintAttributes oldAttributes,
            PrintAttributes newAttributes,
            CancellationSignal cancellationSignal,
            LayoutResultCallback callback,
            android.os.Bundle extras
        ) {
            if (cancellationSignal.isCanceled()) {
                callback.onLayoutCancelled();
                return;
            }

            PrintDocumentInfo documentInfo = new PrintDocumentInfo.Builder(pdfFile.getName())
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                .setPageCount(PrintDocumentInfo.PAGE_COUNT_UNKNOWN)
                .build();
            callback.onLayoutFinished(documentInfo, true);
        }

        @Override
        public void onWrite(
            PageRange[] pages,
            ParcelFileDescriptor destination,
            CancellationSignal cancellationSignal,
            WriteResultCallback callback
        ) {
            try (
                InputStream input = new FileInputStream(pdfFile);
                OutputStream output = new FileOutputStream(destination.getFileDescriptor())
            ) {
                byte[] buffer = new byte[8192];
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (cancellationSignal.isCanceled()) {
                        callback.onWriteCancelled();
                        return;
                    }
                    output.write(buffer, 0, count);
                }
                callback.onWriteFinished(new PageRange[] { PageRange.ALL_PAGES });
            } catch (IOException error) {
                callback.onWriteFailed(error.getMessage());
            }
        }

        @Override
        public void onFinish() {
            pdfFile.delete();
            super.onFinish();
        }
    }
}

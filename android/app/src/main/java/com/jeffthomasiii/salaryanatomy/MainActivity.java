package com.jeffthomasiii.salaryanatomy;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.graphics.Insets;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

public final class MainActivity extends Activity {
    private static final String DOMAIN = "appassets.androidplatform.net";
    private static final String START = "https://" + DOMAIN + "/assets/index.html";
    private static final int SAVE_PDF = 1001;
    private WebView web;
    private FrameLayout frame;
    private byte[] pendingPdf;
    private boolean savePending;

    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        // One owner for safe areas: the native frame. The WebView receives no system-bar insets.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (android.os.Build.VERSION.SDK_INT >= 29) {
            getWindow().setStatusBarContrastEnforced(false);
            getWindow().setNavigationBarContrastEnforced(false);
        }
        frame = new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(16,24,23));
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(16,24,23));
        frame.addView(web, new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        ViewCompat.setOnApplyWindowInsetsListener(frame,(v,insets) -> {
            Insets bars=insets.getInsets(WindowInsetsCompat.Type.systemBars()|WindowInsetsCompat.Type.displayCutout());
            Insets keyboard=insets.getInsets(WindowInsetsCompat.Type.ime());
            v.setPadding(bars.left,bars.top,bars.right,Math.max(bars.bottom,keyboard.bottom));
            return WindowInsetsCompat.CONSUMED;
        });
        ViewCompat.requestApplyInsets(frame);
        applyAppearance(false);
        WebViewAssetLoader assets=new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);
        web.getSettings().setSupportMultipleWindows(false);
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.getSettings().setUseWideViewPort(true);
        web.getSettings().setLoadWithOverviewMode(false);
        web.addJavascriptInterface(new Reports(), "SalaryAndroid");
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                Uri uri=request.getUrl();
                if("https".equals(uri.getScheme())&&DOMAIN.equals(uri.getHost())&&uri.getPath()!=null&&uri.getPath().startsWith("/assets/")){
                    WebResourceResponse response=assets.shouldInterceptRequest(uri);
                    if(response!=null)return response;
                }
                // Do not allow the privileged bridge to access network content.
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",java.util.Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
                if(!request.isForMainFrame())return true;
                Uri uri=request.getUrl();
                if("https".equals(uri.getScheme())&&DOMAIN.equals(uri.getHost())&&"/assets/index.html".equals(uri.getPath()))return false;
                if("https".equals(uri.getScheme())&&request.hasGesture()){
                    try{startActivity(new Intent(Intent.ACTION_VIEW,uri));}catch(ActivityNotFoundException e){toast("No browser available.");}
                }
                return true;
            }
        });
        // Never start a remote document within the privileged WebView.
        web.loadUrl(START);
        File reports=new File(getCacheDir(),"reports");
        File[] stale=reports.listFiles();if(stale!=null)for(File f:stale)if(System.currentTimeMillis()-f.lastModified()>86400000L)f.delete();
    }
    private void applyAppearance(boolean light) {
        int background=light?Color.rgb(245,248,246):Color.rgb(16,24,23);
        frame.setBackgroundColor(background);
        web.setBackgroundColor(background);
        androidx.core.view.WindowInsetsControllerCompat controller=WindowCompat.getInsetsController(getWindow(),frame);
        controller.setAppearanceLightStatusBars(light);
        controller.setAppearanceLightNavigationBars(light);
    }
    private void toast(String message){Toast.makeText(this,message,Toast.LENGTH_SHORT).show();}
    private final class Reports {
        @JavascriptInterface public void setAppearance(boolean light){runOnUiThread(()->applyAppearance(light));}
        @JavascriptInterface public void report(String filename,String encoded,boolean share){
            // Only the two fixed report filenames and bounded PDF content are accepted.
            if(!"salary-anatomy-breakdown.pdf".equals(filename)&&!"salary-anatomy-with-location-comparison.pdf".equals(filename))return;
            if(encoded==null||encoded.length()>2800000)return;
            try{
                byte[] data=Base64.decode(encoded,Base64.DEFAULT);
                if(data.length<5||data[0]!='%'||data[1]!='P'||data[2]!='D'||data[3]!='F'||data[4]!='-')return;
                runOnUiThread(()->{if(share)shareReport(filename,data);else saveReport(filename,data);});
            }catch(IllegalArgumentException ignored){}
        }
    }
    private void saveReport(String filename,byte[] data){
        if(savePending){toast("A download is already open.");return;}
        pendingPdf=data;savePending=true;
        Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);intent.setType("application/pdf");
        intent.putExtra(Intent.EXTRA_TITLE,filename);
        try{startActivityForResult(intent,SAVE_PDF);}catch(ActivityNotFoundException ex){pendingPdf=null;savePending=false;toast("No file picker available.");}
    }
    @Override protected void onActivityResult(int request,int result,Intent intent){
        super.onActivityResult(request,result,intent);
        if(request!=SAVE_PDF)return;
        byte[] data=pendingPdf;pendingPdf=null;savePending=false;
        if(result!=RESULT_OK||intent==null||intent.getData()==null||data==null)return;
        try(OutputStream out=getContentResolver().openOutputStream(intent.getData(),"w")){
            if(out==null)throw new IllegalStateException("No output stream");
            out.write(data);toast("PDF saved.");
        }catch(Exception ex){toast("Could not save PDF. Try again.");}
    }
    private void shareReport(String filename,byte[] data){
        try{
            File dir=new File(getCacheDir(),"reports");if(!dir.exists()&&!dir.mkdirs())throw new IllegalStateException();
            File file=new File(dir,filename);
            try(FileOutputStream out=new FileOutputStream(file)){out.write(data);}
            Uri uri=FileProvider.getUriForFile(this,getPackageName()+".reports",file);
            Intent intent=new Intent(Intent.ACTION_SEND);intent.setType("application/pdf");
            intent.putExtra(Intent.EXTRA_STREAM,uri);intent.setClipData(android.content.ClipData.newRawUri("Salary Anatomy PDF",uri));
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(intent,"Share Salary Anatomy report"));
        }catch(Exception ex){toast("Unable to share report. Try downloading it.");}
    }
    @Override public void onBackPressed(){
        web.evaluateJavascript("window.salaryNativeBack && window.salaryNativeBack()",result->{if(!"true".equals(result))finish();});
    }
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("SalaryAndroid");web.destroy();}super.onDestroy();}
}

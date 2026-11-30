# AeroFlyy Tours Android wrapper builder
# Builds APK + AAB in this script's folder without changing the website repository.
$ErrorActionPreference = "Stop"

$AppName = "AeroFlyy Tours"
$AppId = "com.aeroflyytours.app"
$WebsiteUrl = "https://aeroflyy-tours.vercel.app/"
$GradleVersion = "8.13"
$AndroidGradlePlugin = "8.13.2"
$CompileSdk = 36
$TargetSdk = 36
$MinSdk = 24
$VersionCode = 1
$VersionName = "1.0.0"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$OutputDir = Join-Path $ScriptDir "AeroFlyy-Android-Output"
$WorkDir = Join-Path $env:TEMP ("AeroFlyy-Android-" + [guid]::NewGuid().ToString("N"))
$ProjectDir = Join-Path $WorkDir "android-project"
$GradleHome = Join-Path $env:TEMP ("gradle-" + $GradleVersion)
$GradleZip = Join-Path $env:TEMP ("gradle-" + $GradleVersion + "-bin.zip")

function Write-Step($Message) {
  Write-Host "`n==> $Message" -ForegroundColor Cyan
}

function Require-Command($Name) {
  if (-not (Get-Command $Name -ErrorAction SilentlyContinue)) {
    throw "Required command '$Name' was not found. Install Android Studio (including Android SDK) and a JDK, then reopen PowerShell."
  }
}

function Write-Utf8NoBom {
    param(
        [string]$Path,
        [string]$Content
    )

    $Encoding = New-Object System.Text.UTF8Encoding($false)

    [System.IO.File]::WriteAllText(
        $Path,
        $Content,
        $Encoding
    )
}

try {
  Write-Step "Android app version"
  $VersionCodeInput = Read-Host "Enter versionCode (first build 1; increase for every store release) [1]"
  if ($VersionCodeInput) { $VersionCode = [int]$VersionCodeInput }
  $VersionNameInput = Read-Host "Enter versionName [1.0.0]"
  if ($VersionNameInput) { $VersionName = $VersionNameInput }

  Write-Step "Checking Android build prerequisites"
  Require-Command "java"
  Require-Command "keytool"

  $Sdk = $env:ANDROID_SDK_ROOT
  if (-not $Sdk) { $Sdk = $env:ANDROID_HOME }
  if (-not $Sdk) { $Sdk = Join-Path $env:LOCALAPPDATA "Android\Sdk" }
  if (-not (Test-Path $Sdk)) {
    throw "Android SDK not found. Install Android Studio, install Android SDK Platform $CompileSdk and Build-Tools, then set ANDROID_SDK_ROOT. No files in your website project were changed."
  }

  New-Item -ItemType Directory -Force -Path $OutputDir, $ProjectDir | Out-Null
  $SdkForGradle = $Sdk.Replace("\", "/")
  Set-Content -Path (Join-Path $ProjectDir "local.properties") -Value "sdk.dir=$SdkForGradle" -Encoding ASCII

  Write-Step "Preparing temporary Android project"
  $AppDir = Join-Path $ProjectDir "app"
  $MainDir = Join-Path $AppDir "src\main"
  $JavaDir = Join-Path $MainDir "java\com\AeroFlyytours\app"
  $ResDir = Join-Path $MainDir "res"
  foreach ($d in @($JavaDir, (Join-Path $ResDir "values"), (Join-Path $ResDir "drawable"), (Join-Path $ResDir "mipmap-anydpi-v26"))) {
    New-Item -ItemType Directory -Force -Path $d | Out-Null
  }

  @'
pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "AeroFlyyTours"
include(":app")
'@ | Set-Content (Join-Path $ProjectDir "settings.gradle") -Encoding UTF8

  @"
plugins {
    id 'com.android.application' version '$AndroidGradlePlugin' apply false
}
"@ | Set-Content (Join-Path $ProjectDir "build.gradle") -Encoding UTF8

  @'
org.gradle.jvmargs=-Xmx3g -Dfile.encoding=UTF-8
org.gradle.parallel=true
android.useAndroidX=true
'@ | Set-Content (Join-Path $ProjectDir "gradle.properties") -Encoding UTF8

  @"
plugins {
    id 'com.android.application'
}

def releaseStoreFile = System.getenv('AeroFlyy_KEYSTORE_FILE')
def releaseStorePassword = System.getenv('AeroFlyy_KEYSTORE_PASSWORD')
def releaseKeyAlias = System.getenv('AeroFlyy_KEY_ALIAS')
def releaseKeyPassword = System.getenv('AeroFlyy_KEY_PASSWORD')

android {
    namespace '$AppId'
    compileSdk $CompileSdk

    defaultConfig {
        applicationId '$AppId'
        minSdk $MinSdk
        targetSdk $TargetSdk
        versionCode $VersionCode
        versionName '$VersionName'
    }

    signingConfigs {
        release {
            if (releaseStoreFile) {
                storeFile file(releaseStoreFile)
                storePassword releaseStorePassword
                keyAlias releaseKeyAlias
                keyPassword releaseKeyPassword
            }
        }
    }

    buildTypes {
        debug {
            applicationIdSuffix '.debug'
        }
        release {
            minifyEnabled false
            if (releaseStoreFile) {
                signingConfig signingConfigs.release
            }
        }
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}
"@ | Set-Content (Join-Path $AppDir "build.gradle") -Encoding UTF8

  @'
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <application
        android:allowBackup="false"
        android:label="@string/app_name"
        android:icon="@drawable/ic_launcher"
        android:roundIcon="@drawable/ic_launcher"
        android:usesCleartextTraffic="false"
        android:supportsRtl="true"
        android:theme="@style/AppTheme">
        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:exported="true"
            android:launchMode="singleTop">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
'@ | Set-Content (Join-Path $MainDir "AndroidManifest.xml") -Encoding UTF8

  @"
<resources>
    <string name="app_name">$AppName</string>
    <style name="AppTheme" parent="@android:style/Theme.Material.Light.NoActionBar">
        <item name="android:fontFamily">sans</item>
        <item name="android:colorAccent">#F26B35</item>
        <item name="android:statusBarColor">#F26B35</item>
        <item name="android:navigationBarColor">#FBFAF8</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:windowActionModeOverlay">true</item>
        <item name="android:windowBackground">#FBFAF8</item>
    </style>
</resources>
"@ | Set-Content (Join-Path $ResDir "values\styles.xml") -Encoding UTF8

  @'
<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:fillColor="#F26B35" android:pathData="M0,0h108v108h-108z" />
    <path android:fillColor="#FFFFFF"
        android:pathData="M53,18 L60,49 L88,63 Q91,65 88,68 L60,62 L57,86 Q56,90 53,87 L46,61 L22,70 Q18,71 20,67 L43,52 L36,25 Q35,21 39,23 L53,38 Z" />
</vector>
'@ | Set-Content (Join-Path $ResDir "drawable\ic_launcher.xml") -Encoding UTF8

  $JavaSource = @"
package com.aeroflyytours.app;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ProgressBar;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String START_URL = "$WebsiteUrl";
    private static final int FILE_CHOOSER_REQUEST = 7102;
    private WebView webView;
    private ProgressBar progress;
    private ValueCallback<Uri[]> uploadCallback;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(242, 107, 53));
        getWindow().setNavigationBarColor(Color.rgb(251, 250, 248));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);

        FrameLayout container = new FrameLayout(this);
        webView = new WebView(this);
        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        progress.setProgressTintList(ColorStateList.valueOf(Color.rgb(242, 107, 53)));
        container.addView(webView, new FrameLayout.LayoutParams(-1, -1));
        container.addView(progress, new FrameLayout.LayoutParams(-1, dp(3)));
        setContentView(container);

        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setJavaScriptCanOpenWindowsAutomatically(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true);
        settings.setSupportMultipleWindows(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        if (android.os.Build.VERSION.SDK_INT >= 26) settings.setSafeBrowsingEnabled(true);

        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                if (scheme == null) return true;
                scheme = scheme.toLowerCase(java.util.Locale.ROOT);
                if (scheme.equals("http") || scheme.equals("https")) return false;
                try {
                    if (scheme.equals("intent")) {
                        Intent intent = Intent.parseUri(uri.toString(), Intent.URI_INTENT_SCHEME);
                        startActivity(intent);
                    } else if (scheme.equals("mailto") || scheme.equals("tel") || scheme.equals("sms") || scheme.equals("geo")) {
                        startActivity(new Intent(Intent.ACTION_VIEW, uri));
                    }
                } catch (Exception e) {
                    Toast.makeText(MainActivity.this, "Unable to open this link", Toast.LENGTH_SHORT).show();
                }
                return true;
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) {
                    String html = "<html><meta name='viewport' content='width=device-width,initial-scale=1'>"
                        + "<body style='font-family:sans-serif;background:#fbfaf8;color:#292524;padding:32px;text-align:center'>"
                        + "<h2>AeroFlyy Tours</h2><p>Unable to connect. Check your internet connection.</p>"
                        + "<button onclick='location.href=\"" + START_URL + "\"' style='background:#f26b35;color:white;border:0;border-radius:24px;padding:12px 24px'>Try again</button>"
                        + "</body></html>";
                    view.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int newProgress) {
                progress.setProgress(newProgress);
                progress.setVisibility(newProgress >= 100 ? View.GONE : View.VISIBLE);
            }
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (uploadCallback != null) uploadCallback.onReceiveValue(null);
                uploadCallback = callback;
                try {
                    startActivityForResult(params.createIntent(), FILE_CHOOSER_REQUEST);
                    return true;
                } catch (Exception e) {
                    uploadCallback = null;
                    Toast.makeText(MainActivity.this, "Unable to open file picker", Toast.LENGTH_SHORT).show();
                    return false;
                }
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            try {
                DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
                if (userAgent != null) request.addRequestHeader("User-Agent", userAgent);
                String cookies = CookieManager.getInstance().getCookie(url);
                if (cookies != null) request.addRequestHeader("Cookie", cookies);
                if (mimeType != null) request.setMimeType(mimeType);
                request.setTitle("AeroFlyy Tours download");
                request.setDescription("Downloading file");
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, "AeroFlyy-" + System.currentTimeMillis());
                ((DownloadManager) getSystemService(DOWNLOAD_SERVICE)).enqueue(request);
                Toast.makeText(this, "Download started", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "Download could not be started", Toast.LENGTH_SHORT).show();
            }
        });

        if (state == null || webView.restoreState(state) == null) webView.loadUrl(START_URL);
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQUEST) {
            Uri[] result = resultCode == RESULT_OK ? WebChromeClient.FileChooserParams.parseResult(resultCode, data) : null;
            if (uploadCallback != null) uploadCallback.onReceiveValue(result);
            uploadCallback = null;
        }
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        if (webView != null) webView.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (uploadCallback != null) uploadCallback.onReceiveValue(null);
        if (webView != null) webView.destroy();
        super.onDestroy();
    }

    private int dp(int value) { return (int) (value * getResources().getDisplayMetrics().density); }
}
"@
  Write-Utf8NoBom -Path (Join-Path $JavaDir "MainActivity.java") -Content $JavaSource

  # Optional branding: put AeroFlyyTours-logo.png next to this script.

# Use the existing AeroFly Tours website logo.
# Script must be located in the project root.
$LogoPath = Join-Path $ScriptDir "client\public\image.png"

if (Test-Path $LogoPath) {
    $IconDir = Join-Path $ResDir "drawable-nodpi"
    New-Item -ItemType Directory -Force -Path $IconDir | Out-Null

    Copy-Item $LogoPath (Join-Path $IconDir "ic_launcher.png") -Force

    # Remove the default vector icon so the PNG is used.
    $DefaultIcon = Join-Path $ResDir "drawable\ic_launcher.xml"
    if (Test-Path $DefaultIcon) {
        Remove-Item $DefaultIcon -Force
    }

    Write-Host "Using website logo: client\public\image.png" -ForegroundColor Green
}
else {
    throw "AeroFlyy Tours logo not found: $LogoPath"
}


  # Remove UTF-8 BOM from all generated Android text files.
Get-ChildItem -Path $ProjectDir -Recurse -File |
Where-Object {
    $_.Extension -in @(
        ".gradle",
        ".properties",
        ".xml",
        ".java"
    )
} |
ForEach-Object {
    $content = [System.IO.File]::ReadAllText($_.FullName)

    [System.IO.File]::WriteAllText(
        $_.FullName,
        $content,
        (New-Object System.Text.UTF8Encoding($false))
    )
}

Write-Host "Android project files normalized to UTF-8 without BOM." -ForegroundColor Green

  if (-not (Test-Path (Join-Path $JavaDir "MainActivity.java"))) {
    throw "MainActivity.java was not generated."
  }

  Write-Step "Preparing Gradle $GradleVersion"
  if (-not (Test-Path $GradleHome)) {
    if (-not (Test-Path $GradleZip)) {
      Invoke-WebRequest "https://services.gradle.org/distributions/gradle-$GradleVersion-bin.zip" -OutFile $GradleZip
    }
    Expand-Archive -Path $GradleZip -DestinationPath $env:TEMP -Force
  }
  $GradleExe = Join-Path $GradleHome "bin\gradle.bat"
  if (-not (Test-Path $GradleExe)) { throw "Gradle bootstrap failed: $GradleExe not found." }
  Push-Location $ProjectDir
  & $GradleExe wrapper --gradle-version $GradleVersion
  if ($LASTEXITCODE -ne 0) { throw "Gradle wrapper generation failed." }

  Write-Step "Creating or reusing the Android upload keystore"
  $Keystore = Join-Path $OutputDir "AeroFlyyTours-upload-key.jks"
  $Alias = "aeroflyytours"
  $SecurePassword = Read-Host "Enter a strong upload-key password (remember and back it up)" -AsSecureString
  $Bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($SecurePassword)
  $Password = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($Bstr)
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($Bstr)

  if (-not (Test-Path $Keystore)) {
    & keytool -genkeypair -v -keystore $Keystore -storepass $Password -alias $Alias -keypass $Password -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=AeroFlyy Tours, OU=Mobile, O=AeroFlyy Tours, L=Pune, ST=Maharashtra, C=IN"
    if ($LASTEXITCODE -ne 0) { throw "Keystore creation failed." }
  } else {
    Write-Host "Reusing existing upload keystore: $Keystore" -ForegroundColor Yellow
  }

  $env:AEROFLYY_KEYSTORE_FILE = $Keystore
  $env:AEROFLYY_KEYSTORE_PASSWORD = $Password
  $env:AEROFLYY_KEY_ALIAS = $Alias
  $env:AEROFLYY_KEY_PASSWORD = $Password

  Write-Step "Building debug APK, signed release APK and Play Store AAB"
  & .\gradlew.bat --no-daemon assembleDebug assembleRelease bundleRelease
  if ($LASTEXITCODE -ne 0) { throw "Android build failed. Review the Gradle output above." }

  Copy-Item (Join-Path $AppDir "build\outputs\apk\debug\app-debug.apk") (Join-Path $OutputDir "AeroFlyyTours-debug.apk") -Force
  Copy-Item (Join-Path $AppDir "build\outputs\apk\release\app-release.apk") (Join-Path $OutputDir "AeroFlyyTours-release.apk") -Force
  Copy-Item (Join-Path $AppDir "build\outputs\bundle\release\app-release.aab") (Join-Path $OutputDir "AeroFlyyTours-release.aab") -Force

  Write-Step "Validating Android APK contains executable app code"
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $ReleaseApkPath = Join-Path $OutputDir "AeroFlyyTours-release.apk"
  $ApkArchive = [System.IO.Compression.ZipFile]::OpenRead($ReleaseApkPath)
  try {
    $DexEntries = @($ApkArchive.Entries | Where-Object { $_.FullName -match '^classes[0-9]*\.dex$' })
    if ($DexEntries.Count -eq 0) {
      throw "APK does not contain classes.dex. Android activity was not compiled; do not install or publish this build."
    }
    Write-Host "APK verification passed: $($DexEntries.Count) DEX file(s) present." -ForegroundColor Green
  } finally {
    $ApkArchive.Dispose()
  }

  Write-Step "Build completed"
  Write-Host "Output directory: $OutputDir" -ForegroundColor Green
  Get-ChildItem $OutputDir | Select-Object Name, Length
  Write-Host "`nIMPORTANT: Back up AeroFlyyTours-upload-key.jks and its password securely. Do not share either."
  Write-Host "Website updates at $WebsiteUrl will appear in the app without rebuilding. Native-shell changes require a new build."
  Pop-Location
}
catch {
  try { Pop-Location } catch {}
  Write-Host "`nBUILD NOT COMPLETED: $($_.Exception.Message)" -ForegroundColor Red
  Write-Host "Your original AeroFlyy Tours website project was not modified." -ForegroundColor Yellow
  exit 1
}

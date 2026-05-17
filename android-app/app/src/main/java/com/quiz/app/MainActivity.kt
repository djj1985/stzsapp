package com.quiz.app

import android.Manifest
import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.os.Handler
import android.os.Looper
import android.webkit.*
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import androidx.core.app.ActivityCompat
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import java.text.SimpleDateFormat
import java.util.*

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private val STORAGE_PERMISSION_CODE = 100
    private val VERSION_FILE = "version.txt"
    private val DATA_DIR = "quiz_app_data"
    
    // 远程资源 URL（修改为你的部署地址）
    private val REMOTE_BASE_URL = "https://8080-3ded273871bd0e30.monkeycode-ai.online"
    
    // 是否使用在线模式（true=在线，false=离线）
    private var useOnlineMode = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        val webSettings = webView.settings
        webSettings.javaScriptEnabled = true
        webSettings.domStorageEnabled = true
        webSettings.allowFileAccess = true
        webSettings.allowContentAccess = true
        webSettings.allowUniversalAccessFromFileURLs = true
        webSettings.allowFileAccessFromFileURLs = true
        webSettings.mixedContentMode = WebSettings.MIXED_CONTENT_ALWAYS_ALLOW
        webSettings.cacheMode = WebSettings.LOAD_DEFAULT
        webSettings.databaseEnabled = true
        webSettings.setAppCacheEnabled(true)
        webSettings.javaScriptCanOpenWindowsAutomatically = true
        webSettings.mediaPlaybackRequiresUserGesture = false

        // 添加 JS 接口
        webView.addJavascriptInterface(WebAppInterface(this), "AndroidApp")

        webView.webViewClient = object : WebViewClient() {
            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                // 页面加载完成后检查更新
                if (!useOnlineMode) {
                    checkForUpdates()
                }
            }

            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                
                // 拦截文件选择
                if (url.startsWith("content://") || url.startsWith("file://")) {
                    return false
                }
                
                // 外部链接用浏览器打开
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    if (!url.contains(REMOTE_BASE_URL.replace("https://", ""))) {
                        val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
                        startActivity(intent)
                        return true
                    }
                }
                
                return false
            }
        }

        // 处理文件选择
        var fileChooserCallback: ValueCallback<Array<Uri>>? = null
        
        webView.webChromeClient = object : WebChromeClient() {
            override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
            ): Boolean {
                fileChooserCallback = filePathCallback
                openFilePicker(fileChooserParams?.acceptTypes, fileChooserParams?.mode)
                return true
            }
        }

        // 检查权限并决定加载模式
        checkPermissionsAndLoad()
    }

    private fun checkPermissionsAndLoad() {
        if (ContextCompat.checkSelfPermission(this, Manifest.permission.READ_EXTERNAL_STORAGE) 
            != PackageManager.PERMISSION_GRANTED ||
            ContextCompat.checkSelfPermission(this, Manifest.permission.WRITE_EXTERNAL_STORAGE) 
            != PackageManager.PERMISSION_GRANTED) {
            
            ActivityCompat.requestPermissions(
                this,
                arrayOf(
                    Manifest.permission.READ_EXTERNAL_STORAGE,
                    Manifest.permission.WRITE_EXTERNAL_STORAGE
                ),
                STORAGE_PERMISSION_CODE
            )
        } else {
            setupDataDirectoryAndLoad()
        }
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == STORAGE_PERMISSION_CODE) {
            if (grantResults.isNotEmpty() && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
                setupDataDirectoryAndLoad()
            } else {
                Toast.makeText(this, "需要存储权限以上传题库", Toast.LENGTH_LONG).show()
                // 仍然加载，但提示用户
                loadLocalHtml()
            }
        }
    }

    private fun setupDataDirectoryAndLoad() {
        val dataDir = File(filesDir, DATA_DIR)
        if (!dataDir.exists()) {
            dataDir.mkdirs()
        }
        
        // 检查是否有数据文件
        val indexFile = File(dataDir, "index.html")
        if (indexFile.exists()) {
            useOnlineMode = false
            webView.loadUrl("file://${indexFile.absolutePath}")
        } else {
            loadLocalHtml()
        }
    }

    private fun loadLocalHtml() {
        useOnlineMode = false
        webView.loadUrl("file:///android_asset/www/index.html")
    }

    private fun openFilePicker(acceptTypes: Array<String>?, mode: Int) {
        val intent = Intent(Intent.ACTION_GET_CONTENT)
        intent.type = "*/*"
        intent.addCategory(Intent.CATEGORY_OPENABLE)
        
        try {
            startActivityForResult(
                Intent.createChooser(intent, "选择文件"),
                101
            )
        } catch (e: Exception) {
            Toast.makeText(this, "无法打开文件选择器", Toast.LENGTH_SHORT).show()
        }
    }

    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        
        if (requestCode == 101 && resultCode == RESULT_OK) {
            data?.data?.let { uri ->
                // 允许 WebView 处理这个 URI
                val takeFlags = Intent.FLAG_GRANT_READ_URI_PERMISSION
                contentResolver.takePersistableUriPermission(uri, takeFlags)
                
                // 复制文件到应用目录
                copyFileToAppDir(uri)
            }
        }
    }

    private fun copyFileToAppDir(uri: Uri) {
        try {
            val dataDir = File(filesDir, DATA_DIR)
            val fileName = getFileName(uri) ?: "uploaded_file"
            val destFile = File(dataDir, fileName)
            
            contentResolver.openInputStream(uri)?.use { input ->
                FileOutputStream(destFile).use { output ->
                    input.copyTo(output)
                }
            }
            
            Toast.makeText(this, "文件已保存：$fileName", Toast.LENGTH_SHORT).show()
            
            // 通知 JS 文件已保存
            webView.post {
                webView.evaluateJavascript(
                    "if (window.onFileSaved) window.onFileSaved('$fileName')", 
                    null
                )
            }
        } catch (e: Exception) {
            e.printStackTrace()
            Toast.makeText(this, "保存文件失败：${e.message}", Toast.LENGTH_SHORT).show()
        }
    }

    private fun getFileName(uri: Uri): String? {
        var name: String? = null
        val cursor = contentResolver.query(uri, null, null, null, null)
        cursor?.use {
            if (it.moveToFirst()) {
                val displayNameIndex = it.getColumnIndex(android.provider.OpenableColumns.DISPLAY_NAME)
                if (displayNameIndex >= 0) {
                    name = it.getString(displayNameIndex)
                }
            }
        }
        return name
    }

    private fun checkForUpdates() {
        Thread {
            try {
                val url = URL("$REMOTE_BASE_URL/version.txt?t=${System.currentTimeMillis()}")
                val connection = url.openConnection() as HttpURLConnection
                connection.requestMethod = "GET"
                connection.connectTimeout = 10000
                connection.readTimeout = 10000
                
                val remoteVersion = connection.inputStream.bufferedReader().use { it.readText().trim() }
                connection.disconnect()
                
                val localVersion = getLocalVersion()
                
                if (remoteVersion.isNotEmpty() && remoteVersion != localVersion) {
                    // 有新版本，下载更新
                    downloadUpdate(remoteVersion)
                }
            } catch (e: Exception) {
                // 静默失败，不影响使用
                e.printStackTrace()
            }
        }.start()
    }

    private fun getLocalVersion(): String {
        return try {
            val versionFile = File(filesDir, VERSION_FILE)
            if (versionFile.exists()) {
                versionFile.readText().trim()
            } else {
                "0.0.0"
            }
        } catch (e: Exception) {
            "0.0.0"
        }
    }

    private fun downloadUpdate(newVersion: String) {
        runOnUiThread {
            Toast.makeText(this, "发现新版本，正在更新...", Toast.LENGTH_SHORT).show()
        }
        
        Thread {
            try {
                val dataDir = File(filesDir, DATA_DIR)
                if (!dataDir.exists()) dataDir.mkdirs()
                
                // 下载 HTML 文件列表
                val files = listOf(
                    "index.html", "login.html", "register.html", "banks.html", 
                    "bank-detail.html", "add-bank.html", "answer.html", "exam.html",
                    "mistakes.html", "favorites.html", "profile.html", "result.html",
                    "types.html", "chapters.html"
                )
                
                for (fileName in files) {
                    downloadFile("$REMOTE_BASE_URL/$fileName", File(dataDir, fileName))
                }
                
                // 下载 CSS
                val cssDir = File(dataDir, "css")
                if (!cssDir.exists()) cssDir.mkdirs()
                downloadFile("$REMOTE_BASE_URL/css/desktop-layout.css", File(cssDir, "desktop-layout.css"))
                
                // 下载 JS
                val jsDir = File(dataDir, "js")
                if (!jsDir.exists()) jsDir.mkdirs()
                downloadFile("$REMOTE_BASE_URL/js/quiz-parser.js", File(jsDir, "quiz-parser.js"))
                downloadFile("$REMOTE_BASE_URL/js/desktop-layout.js", File(jsDir, "desktop-layout.js"))
                
                // 保存版本号
                File(filesDir, VERSION_FILE).writeText(newVersion)
                
                runOnUiThread {
                    Toast.makeText(this, "更新完成，重新启动应用", Toast.LENGTH_LONG).show()
                    // 重新加载页面
                    val indexFile = File(dataDir, "index.html")
                    if (indexFile.exists()) {
                        webView.loadUrl("file://${indexFile.absolutePath}")
                    }
                }
            } catch (e: Exception) {
                e.printStackTrace()
                runOnUiThread {
                    Toast.makeText(this, "更新失败：${e.message}", Toast.LENGTH_SHORT).show()
                }
            }
        }.start()
    }

    private fun downloadFile(fileUrl: String, destFile: File) {
        val url = URL(fileUrl)
        val connection = url.openConnection() as HttpURLConnection
        connection.connectTimeout = 30000
        connection.readTimeout = 30000
        
        try {
            connection.inputStream.use { input ->
                FileOutputStream(destFile).use { output ->
                    input.copyTo(output)
                }
            }
        } finally {
            connection.disconnect()
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            super.onBackPressed()
        }
    }
    
    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}

// JS 接口类
class WebAppInterface(private val context: Context) {
    
    @JavascriptInterface
    fun getAppVersion(): String {
        return context.getSharedPreferences("quiz_app", Context.MODE_PRIVATE)
            .getString("version", "1.0.0") ?: "1.0.0"
    }
    
    @JavascriptInterface
    fun getStoragePath(): String {
        return File(context.filesDir, MainActivity.DATA_DIR).absolutePath
    }
    
    @JavascriptInterface
    fun isOnlineMode(): Boolean {
        return false // 可以根据需要切换
    }
}

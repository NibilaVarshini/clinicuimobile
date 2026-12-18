package com.physioclinic

import android.content.Context
import android.print.PrintAttributes
import android.print.PrintManager
import android.webkit.WebView
import android.webkit.WebViewClient
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.UiThreadUtil

class ClinicPrintModule(private val reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private var printWebView: WebView? = null

  override fun getName(): String = "ClinicPrint"

  @ReactMethod
  fun printHtml(html: String, jobName: String, promise: Promise) {
    val activity = reactContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "Print is not available right now")
      return
    }

    UiThreadUtil.runOnUiThread {
      try {
        val webView = WebView(activity)
        printWebView = webView
        webView.webViewClient =
          object : WebViewClient() {
            override fun onPageFinished(view: WebView, url: String) {
              try {
                val printManager = activity.getSystemService(Context.PRINT_SERVICE) as PrintManager
                val adapter = view.createPrintDocumentAdapter(jobName)
                printManager.print(jobName, adapter, PrintAttributes.Builder().build())
                promise.resolve(true)
              } catch (e: Exception) {
                promise.reject("PRINT_FAILED", e.message, e)
              }
            }
          }
        webView.loadDataWithBaseURL(null, html, "text/HTML", "UTF-8", null)
      } catch (e: Exception) {
        promise.reject("PRINT_FAILED", e.message, e)
      }
    }
  }
}

package expo.modules.outlastednative

import android.content.Context
import android.content.Intent
import androidx.core.view.WindowInsetsControllerCompat
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class OutlastedNativeModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("OutlastedNative")

    Function("updateWidget") { json: String ->
      CountdownWidget.save(context, json)
    }

    // Documented at developer.samsung.com/mobile/app-management.html. 2 is the Never sleeping apps list.
    Function("openNeverSleepingApps") {
      val intent = Intent("com.samsung.android.sm.ACTION_OPEN_CHECKABLE_LISTACTIVITY")
        .setPackage("com.samsung.android.lool")
        .putExtra("activity_type", 2)
      try {
        (appContext.currentActivity ?: return@Function false).startActivity(intent)
        true
      } catch (e: Exception) {
        // Not a Samsung, or one whose Device care app has moved the page. The app's own settings page is the fallback.
        false
      }
    }

    Function("setLightNavigationBar") { light: Boolean ->
      val activity = appContext.currentActivity ?: return@Function
      activity.runOnUiThread {
        WindowInsetsControllerCompat(activity.window, activity.window.decorView).isAppearanceLightNavigationBars = light
      }
    }
  }
}

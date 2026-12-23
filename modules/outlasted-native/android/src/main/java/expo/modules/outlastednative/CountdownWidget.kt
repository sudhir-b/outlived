package expo.modules.outlastednative

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.widget.RemoteViews
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.Locale
import java.util.TimeZone

/**
 * The next person you'll outlast, on the home screen. The date comes first and largest, because it stays right even if
 * the phone is late redrawing the widget; "in 25 days" is the part that can go stale.
 */
class CountdownWidget : AppWidgetProvider() {
  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = draw(context, manager, ids)

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, options: Bundle) =
    draw(context, manager, intArrayOf(id))

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action in setOf(NEW_DAY, Intent.ACTION_TIME_CHANGED, Intent.ACTION_TIMEZONE_CHANGED)) redraw(context)
  }

  override fun onDisabled(context: Context) {
    context.getSystemService(AlarmManager::class.java).cancel(newDay(context))
  }

  companion object {
    private const val NEW_DAY = "expo.modules.outlastednative.NEW_DAY"
    private const val STORE = "outlasted.widget"
    private const val DATA = "data"
    private const val DAY_MS = 86_400_000L
    // Below this height there's only room for the date and the name.
    private const val SHORT_DP = 90

    /** Keeps what the app sent, so the widget can count down for weeks without it, and shows it. */
    fun save(context: Context, json: String) {
      context.getSharedPreferences(STORE, Context.MODE_PRIVATE).edit().putString(DATA, json).apply()
      redraw(context)
    }

    private fun redraw(context: Context) {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val ids = manager.getAppWidgetIds(ComponentName(context, CountdownWidget::class.java))
      if (ids.isNotEmpty()) draw(context, manager, ids)
    }

    private fun draw(context: Context, manager: AppWidgetManager, ids: IntArray) {
      val data = context.getSharedPreferences(STORE, Context.MODE_PRIVATE).getString(DATA, null)?.let { JSONObject(it) }
      for (id in ids) {
        val height = manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT)
        manager.updateAppWidget(id, views(context, data, short = height in 1 until SHORT_DP))
      }
      // Moves on to the next day soon after midnight, or when the phone next wakes.
      context.getSystemService(AlarmManager::class.java)
        .setWindow(AlarmManager.RTC, nextMidnight(), 10 * 60_000L, newDay(context))
    }

    private fun views(context: Context, data: JSONObject?, short: Boolean): RemoteViews {
      val views = RemoteViews(context.packageName, R.layout.countdown_widget)
      data?.getJSONObject("colours")?.let { c ->
        views.setInt(R.id.countdown_background, "setColorFilter", Color.parseColor(c.getString("bg")))
        views.setTextColor(R.id.countdown_date, Color.parseColor(c.getString("text")))
        views.setTextColor(R.id.countdown_name, Color.parseColor(c.getString("text")))
        views.setTextColor(R.id.countdown_days, Color.parseColor(c.getString("muted")))
      }

      val today = today()
      val days = data?.optJSONArray("days")
      val next = (0 until (days?.length() ?: 0)).map { days!!.getJSONObject(it) }.firstOrNull { dayNumber(it) >= today }
      if (next == null) {
        views.setTextViewText(R.id.countdown_date, context.getString(R.string.countdown_nobody))
        views.setTextViewText(R.id.countdown_name, context.getString(R.string.countdown_choose))
        views.setViewVisibility(R.id.countdown_days, View.GONE)
      } else {
        val away = dayNumber(next) - today
        views.setTextViewText(R.id.countdown_date, if (away == 0L) context.getString(R.string.countdown_today) else dateText(dayNumber(next), away))
        views.setTextViewText(R.id.countdown_name, next.getString("names"))
        views.setTextViewText(
          R.id.countdown_days,
          when (away) {
            0L -> context.getString(R.string.countdown_same_age)
            1L -> context.getString(R.string.countdown_tomorrow)
            else -> context.getString(R.string.countdown_in_days, String.format(Locale.UK, "%,d", away))
          },
        )
        views.setViewVisibility(R.id.countdown_days, if (short) View.GONE else View.VISIBLE)
      }

      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        val open = PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        views.setOnClickPendingIntent(android.R.id.background, open)
      }
      return views
    }

    // Days are counted from UTC midnights, so clocks going forward or back can't make one 23 hours long.
    private fun dayNumber(y: Int, m: Int, d: Int): Long =
      Calendar.getInstance(UTC).apply { clear(); set(y, m - 1, d) }.timeInMillis / DAY_MS
    private fun dayNumber(day: JSONObject) = dayNumber(day.getInt("y"), day.getInt("m"), day.getInt("d"))
    private fun today(): Long = Calendar.getInstance().let {
      dayNumber(it.get(Calendar.YEAR), it.get(Calendar.MONTH) + 1, it.get(Calendar.DAY_OF_MONTH))
    }

    /** "17 January", with the year once that could mean more than one of them. */
    private fun dateText(day: Long, away: Long): String =
      SimpleDateFormat(if (away < 330) "d MMMM" else "d MMM yyyy", Locale.UK).apply { timeZone = UTC }.format(Date(day * DAY_MS))

    private val UTC: TimeZone = TimeZone.getTimeZone("UTC")

    private fun nextMidnight(): Long = Calendar.getInstance().apply {
      add(Calendar.DAY_OF_YEAR, 1)
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 1)
    }.timeInMillis

    private fun newDay(context: Context): PendingIntent = PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, CountdownWidget::class.java).setAction(NEW_DAY),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}

import Security
import SwiftUI
import WidgetKit

// The next person you'll outlast, on the home screen. The date comes first and largest, because it stays right even if
// the phone is late redrawing the widget; "in 25 days" is the part that can go stale. CountdownWidget.kt is Android's.

@main
struct CountdownWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "countdown", provider: Provider()) { CountdownView(entry: $0) }
      .configurationDisplayName("Countdown")
      .description("The next person you'll outlast, and when.")
      .supportedFamilies([.systemSmall, .systemMedium])
  }
}

/// What the app leaves for the widget: see updateWidget in modules/outlasted-native.
struct Saved: Decodable {
  struct Colours: Decodable { let bg, text, muted: String }
  struct Day: Decodable { let y, m, d: Int; let names: String }
  let colours: Colours
  let days: [Day]

  static func read() -> Saved? {
    let query: [CFString: Any] = [
      kSecClass: kSecClassGenericPassword, kSecAttrService: "outlasted.widget", kSecAttrAccount: "countdown", kSecReturnData: true,
    ]
    var found: CFTypeRef?
    guard SecItemCopyMatching(query as CFDictionary, &found) == errSecSuccess, let data = found as? Data else { return nil }
    return try? JSONDecoder().decode(Saved.self, from: data)
  }
}

struct Entry: TimelineEntry {
  let date: Date // when to start showing it
  var when = "Nobody yet", who = "Tap to choose people", away: String?
  var colours = Saved.Colours(bg: "#59191F", text: "#FFFFFF", muted: "#E3BFC4")

  static let sample = Entry(date: .now, when: "17 January", who: "Leonardo da Vinci", away: "in 25 days")
}

extension Entry {
  init(_ saved: Saved?, from date: Date) {
    self.init(date: date)
    guard let saved else { return }
    colours = saved.colours
    let today = dayNumber(Calendar(identifier: .gregorian).dateComponents([.year, .month, .day], from: date))
    let number = { (day: Saved.Day) in dayNumber(DateComponents(year: day.y, month: day.m, day: day.d)) }
    guard let next = saved.days.first(where: { number($0) >= today }) else { return }
    let days = number(next) - today
    when = days == 0 ? "Today" : dateText(number(next), days)
    who = next.names
    away = days == 0 ? "You're the same age" : days == 1 ? "tomorrow" : "in \(days.formatted(.number.locale(british))) days"
  }
}

private let british = Locale(identifier: "en_GB")

// Days are counted from UTC midnights, so clocks going forward or back can't make one 23 hours long.
private let utc: Calendar = {
  var calendar = Calendar(identifier: .gregorian)
  calendar.timeZone = .gmt
  return calendar
}()

private func dayNumber(_ day: DateComponents) -> Int {
  Int((utc.date(from: DateComponents(year: day.year, month: day.month, day: day.day))!.timeIntervalSince1970 / 86_400).rounded(.down))
}

/// "17 January", with the year once that could mean more than one of them.
private func dateText(_ day: Int, _ away: Int) -> String {
  let format = DateFormatter()
  format.locale = british
  format.timeZone = .gmt
  format.dateFormat = away < 330 ? "d MMMM" : "d MMM yyyy"
  return format.string(from: Date(timeIntervalSince1970: Double(day) * 86_400))
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> Entry { .sample }

  func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
    let saved = Saved.read()
    completion(context.isPreview && (saved?.days ?? []).isEmpty ? .sample : Entry(saved, from: .now))
  }

  func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
    let saved = Saved.read()
    let calendar = Calendar.current, midnight = calendar.startOfDay(for: .now)
    // One for now and one for each new day, so it counts down for a fortnight without being woken.
    let days = (1...14).compactMap { calendar.date(byAdding: .day, value: $0, to: midnight) }
    let entries = ([.now] + days).map { Entry(saved, from: $0) }
    // A phone that has just restarted won't let it read anything until it's been unlocked, so it looks again soon.
    completion(Timeline(entries: entries, policy: saved == nil ? .after(.now + 1800) : .atEnd))
  }
}

struct CountdownView: View {
  let entry: Entry

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Text(entry.when).font(.title.bold()).lineLimit(1).minimumScaleFactor(0.5)
      Text(entry.who).font(.callout).lineLimit(3)
      if let away = entry.away {
        Text(away).font(.subheadline).lineLimit(1).minimumScaleFactor(0.7).foregroundStyle(Color(hex: entry.colours.muted))
      }
    }
    .foregroundStyle(Color(hex: entry.colours.text))
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    .containerBackground(Color(hex: entry.colours.bg), for: .widget)
    .accessibilityElement(children: .combine)
  }
}

extension Color {
  /// "#59191F"
  init(hex: String) {
    let rgb = Int(hex.dropFirst(), radix: 16) ?? 0
    self.init(red: Double(rgb >> 16 & 255) / 255, green: Double(rgb >> 8 & 255) / 255, blue: Double(rgb & 255) / 255)
  }
}

export const SWIFT_WIDGETKIT_CODE = `import WidgetKit
import SwiftUI

struct PrayerEntry: TimelineEntry {
    let date: Date
    let cityName: String
    let nextPrayerName: String
    let nextPrayerTime: Date
    let allPrayers: [(name: String, time: String, isNext: Bool)]
}

struct KatiBangProvider: TimelineProvider {
    func placeholder(in context: Context) -> PrayerEntry {
        PrayerEntry(
            date: Date(),
            cityName: "سەیدسادق",
            nextPrayerName: "نیوەڕۆ",
            nextPrayerTime: Date().addingTimeInterval(3600),
            allPrayers: [
                ("بەیانی", "04:42", false),
                ("نیوەڕۆ", "12:08", true),
                ("عەسر", "15:24", false),
                ("ئێوارە", "17:58", false),
                ("خەوتنان", "19:16", false)
            ]
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (PrayerEntry) -> Void) {
        completion(placeholder(in: context))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PrayerEntry>) -> Void) {
        // Read shared App Group UserDefaults("group.com.akar.katibang")
        let entry = placeholder(in: context)
        let nextUpdate = Calendar.current.date(byAdding: .minute, value: 15, to: Date()) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(nextUpdate)))
    }
}

struct KatiBangWidgetEntryView: View {
    var entry: KatiBangProvider.Entry
    @Environment(\\.widgetFamily) var family

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [Color(red: 0.04, green: 0.27, blue: 0.20), Color(red: 0.07, green: 0.36, blue: 0.27)],
                startPoint: .topTrailing,
                endPoint: .bottomLeading
            )
            VStack(alignment: .trailing, spacing: 8) {
                HStack {
                    Text(entry.nextPrayerTime, style: .timer)
                        .font(.system(.title3, design: .rounded).monospacedDigit().bold())
                        .foregroundColor(Color(red: 0.95, green: 0.84, blue: 0.52))
                    Spacer()
                    Text(entry.cityName)
                        .font(.caption.weight(.semibold))
                        .foregroundColor(.white.opacity(0.85))
                }
                Text("بانگی داهاتوو: \\(entry.nextPrayerName)")
                    .font(.headline)
                    .foregroundColor(.white)
                if family != .systemSmall {
                    HStack(spacing: 10) {
                        ForEach(entry.allPrayers, id: \\.name) { item in
                            VStack(spacing: 2) {
                                Text(item.name)
                                    .font(.system(size: 10, weight: .medium))
                                    .foregroundColor(item.isNext ? Color(red: 0.95, green: 0.84, blue: 0.52) : .white.opacity(0.75))
                                Text(item.time)
                                    .font(.system(size: 11, weight: .bold).monospacedDigit())
                                    .foregroundColor(.white)
                            }
                            .frame(maxWidth: .infinity)
                        }
                    }
                    .padding(.top, 4)
                }
            }
            .padding()
        }
        .environment(\\.layoutDirection, .rightToLeft)
    }
}

@main
struct KatiBangWidget: Widget {
    let kind: String = "KatiBangWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: KatiBangProvider()) { entry in
            KatiBangWidgetEntryView(entry: entry)
        }
        .configurationDisplayName("کاتی بانگ")
        .description("پیشاندانی کاتی بانگەکان و کاتی ماوە بۆ بانگی داهاتوو.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}`;

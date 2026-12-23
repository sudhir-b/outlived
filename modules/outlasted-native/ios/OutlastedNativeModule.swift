import ExpoModulesCore
import WidgetKit

public class OutlastedNativeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("OutlastedNative")

    // The widget is a program of its own, so this leaves what it shows in a keychain group that they share (see
    // entitlements in app.json). An App Group is more usual, but has to be registered with Apple by hand.
    Function("updateWidget") { (json: String) in
      let item: [CFString: Any] = [
        kSecClass: kSecClassGenericPassword, kSecAttrService: "outlasted.widget", kSecAttrAccount: "countdown",
      ]
      let value: [CFString: Any] = [
        kSecValueData: Data(json.utf8), kSecAttrAccessible: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
      ]
      var status = SecItemUpdate(item as CFDictionary, value as CFDictionary)
      if status == errSecItemNotFound {
        status = SecItemAdd(item.merging(value) { $1 } as CFDictionary, nil)
      }
      guard status == errSecSuccess else {
        self.appContext?.jsLogger.warn("The widget's countdown couldn't be saved: \(status)")
        return
      }
      WidgetCenter.shared.reloadAllTimelines()
    }
  }
}

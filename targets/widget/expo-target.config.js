// The iPhone home screen widget. @bacons/apple-targets adds it to the Xcode project; Android's is in modules/.
module.exports = {
  type: "widget",
  name: "Countdown",
  deploymentTarget: "17.0",
  // The same group as the app (see app.json), so it can read what the app leaves for it.
  entitlements: { "keychain-access-groups": ["$(AppIdentifierPrefix)com.sudhirb.outlasted.shared"] },
};

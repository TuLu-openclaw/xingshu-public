// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "DSHCUANative",
    platforms: [.macOS(.v14)],
    products: [.executable(name: "dsh-cua-native", targets: ["CuaNative"])],
    targets: [
        .executableTarget(name: "CuaNative"),
        .testTarget(name: "CuaNativeTests", dependencies: ["CuaNative"], path: "tests/swift"),
    ],
    // The native helper has not yet adopted Swift 6 strict Sendable checking.
    // Build it in Swift 5 language mode; the compiler and runtime APIs stay Swift 6.
    swiftLanguageModes: [.v5]
)

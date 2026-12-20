import Foundation
import Security

func failure(_ message: String) -> [String: Any] {
    ["ok": false, "error": message]
}

enum Core {
    static let directory: URL = {
        #if targetEnvironment(simulator)
        if ProcessInfo.processInfo.environment["BAKA_TEST"] == "1" {
            return URL.temporaryDirectory.appending(path: UUID().uuidString, directoryHint: .isDirectory)
        }
        #endif
        return URL.applicationSupportDirectory.appending(path: "Baka", directoryHint: .isDirectory)
    }()

    private static func dataKey() -> Data? {
        let item: [CFString: Any] = [kSecClass: kSecClassGenericPassword,
                                     kSecAttrService: Bundle.main.bundleIdentifier!, kSecAttrAccount: "vault"]
        var query = item
        query[kSecReturnData] = true
        var result: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &result)
        if status == errSecSuccess { return result as? Data }
        // never replace an inaccessible key or orphan an existing vault
        guard status == errSecItemNotFound,
              !FileManager.default.fileExists(atPath: directory.appending(path: "accounts.json").path) else { return nil }
        var bytes = Data(count: 32)
        guard bytes.withUnsafeMutableBytes({ SecRandomCopyBytes(kSecRandomDefault, $0.count, $0.baseAddress!) }) == errSecSuccess else { return nil }
        var newItem = item
        newItem[kSecValueData] = bytes
        newItem[kSecAttrAccessible] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        guard SecItemAdd(newItem as CFDictionary, nil) == errSecSuccess else { return nil }
        return bytes
    }

    static func start() -> Bool {
        var root = directory
        do {
            try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true,
                attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
            var flags = URLResourceValues()
            flags.isExcludedFromBackup = true
            try root.setResourceValues(flags)
        } catch { return false }
        guard var key = dataKey(), key.count == 32 else { return false }
        defer { key.resetBytes(in: 0..<32) }
        let result = key.withUnsafeBytes { bytes in
            decode(baka_init(root.path, bytes.bindMemory(to: UInt8.self).baseAddress!, bytes.count))
        }
        return (result as? [String: Any])?["ok"] as? Bool == true
    }

    private static func decode(_ pointer: UnsafeMutablePointer<CChar>?) -> Any {
        guard let pointer else { return failure("core_unavailable") }
        defer { baka_free(pointer) }
        let size = strlen(pointer)
        guard size != 0 else { return NSNull() }
        let data = Data(bytesNoCopy: pointer, count: size, deallocator: .none)
        do { return try JSONSerialization.jsonObject(with: data, options: .fragmentsAllowed) }
        catch { return failure("invalid_reply") }
    }

    static func run(_ command: [String: Any]) -> Any {
        guard let json = try? JSONSerialization.data(withJSONObject: command) else { return failure("invalid_input") }
        return json.withUnsafeBytes { bytes in
            decode(baka_handle(bytes.bindMemory(to: UInt8.self).baseAddress!, bytes.count))
        }
    }

    // maintain write order without blocking cached reads behind school requests
    private static let local = DispatchQueue(label: "baka.local", qos: .userInitiated)
    private static let network: OperationQueue = {
        let queue = OperationQueue()
        queue.maxConcurrentOperationCount = 4
        queue.qualityOfService = .userInitiated
        return queue
    }()

    @MainActor static func request(_ command: [String: Any]) async -> Any {
        await withCheckedContinuation { continuation in
            let work: @Sendable () -> Void = { continuation.resume(returning: run(command)) }
            switch command["cmd"] as? String {
            case "call", "login", "sync", "publicGet", "download", "upload", "vault", "excuseWriter":
                network.addOperation(work)
            default:
                local.async(execute: work)
            }
        }
    }

    #if targetEnvironment(simulator)
    static func simulate(using map: URL) -> Bool {
        ProcessInfo.processInfo.environment["BAKA_TEST"] == "1" && baka_simulate(directory.path, map.path)
    }
    #endif
}

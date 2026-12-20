import AVFoundation
import ImageIO
import PhotosUI
import QuickLook
import UIKit
import UniformTypeIdentifiers
import Vision

private let megabyte = 1024 * 1024
private let profilesPrefix = "BAKAPROFILY1:"
private let recordsPrefix = "BAKARECORDS1:"
private let attachmentPath = "/api/3/komens/attachment"

private enum FileIssue: Error {
    case cancelled, failed(String)
}

private func safeName(_ raw: String) -> String {
    let name = raw.replacingOccurrences(of: #"[\p{Cc}\p{Cf}\\/:*?"<>|]"#, with: "_", options: .regularExpression)
        .trimmingCharacters(in: .whitespacesAndNewlines)
        .replacingOccurrences(of: #"^\.+"#, with: "", options: .regularExpression)
    if name.isEmpty { return "file" }
    if name.utf16.count <= 80 { return name }
    let ext = name.lastIndex(of: ".").map { String(name[$0...]) } ?? ""
    let suffix = ext.utf16.count < 12 ? ext : ""
    return String(decoding: name.utf16.prefix(80 - suffix.utf16.count), as: UTF16.self) + suffix
}

private func safeMime(_ raw: String?) -> String {
    let type = (raw ?? "").prefix { $0 != ";" }.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    return type.range(of: #"^[a-z0-9!#$&^_.+-]+/[a-z0-9!#$&^_.+-]+\z"#, options: .regularExpression) == nil
        ? "application/octet-stream" : type
}

private func fileSize(_ url: URL, limit: Int = 64 * megabyte) throws -> Int {
    guard url.isFileURL else { throw FileIssue.failed("read_failed") }
    let info = try url.resourceValues(forKeys: [.isRegularFileKey, .isSymbolicLinkKey, .fileSizeKey])
    guard info.isRegularFile == true, info.isSymbolicLink != true, let size = info.fileSize else {
        throw FileIssue.failed("read_failed")
    }
    guard size <= limit else { throw FileIssue.failed(limit < 64 * megabyte ? "large" : "too_large") }
    return size
}

// A fresh directory preserves the display name without allowing a later download to replace a grant.
private final class StagedFile {
    static let root: URL = {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent("BakaFiles", isDirectory: true)
        try? FileManager.default.removeItem(at: root)
        return root
    }()
    private let dir: URL
    let url: URL

    init(_ name: String) throws {
        dir = Self.root.appendingPathComponent(UUID().uuidString, isDirectory: true)
        url = dir.appendingPathComponent(safeName(name), isDirectory: false)
        guard url.deletingLastPathComponent().path == dir.path else { throw FileIssue.failed("invalid") }
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true,
                                                 attributes: [.protectionKey: FileProtectionType.complete])
    }

    convenience init(_ name: String, data: Data) throws {
        try self.init(name)
        try data.write(to: url, options: .completeFileProtection)
    }

    convenience init(_ name: String, from source: URL, move: Bool = false) throws {
        try self.init(name)
        if move { try FileManager.default.moveItem(at: source, to: url) }
        else { try FileManager.default.copyItem(at: source, to: url) }
        _ = try fileSize(url)
        try FileManager.default.setAttributes([.protectionKey: FileProtectionType.complete], ofItemAtPath: url.path)
    }

    deinit { try? FileManager.default.removeItem(at: dir) }
}

private enum Selection {
    case document(URL), photo(NSItemProvider), camera(UIImage)

    // Both the provider URL and the security-scoped access expire at the end of their callbacks.
    func read<T>(limit: Int = 64 * megabyte, _ body: @escaping (URL) throws -> T) async throws -> T {
        func use(_ url: URL) throws -> T {
            _ = try fileSize(url, limit: limit)
            return try body(url)
        }
        switch self {
        case .photo(let provider):
            return try await withCheckedThrowingContinuation { continuation in
                provider.loadFileRepresentation(forTypeIdentifier: UTType.image.identifier) { url, error in
                    continuation.resume(with: Result {
                        guard let url else { throw error ?? FileIssue.failed("read_failed") }
                        return try use(url)
                    })
                }
            }
        case .document(let url):
            return try await Task.detached {
                guard url.startAccessingSecurityScopedResource() else { throw FileIssue.failed("read_failed") }
                defer { url.stopAccessingSecurityScopedResource() }
                var result: Result<T, Error>?
                var error: NSError?
                NSFileCoordinator().coordinate(readingItemAt: url, options: [], error: &error) { file in
                    result = Result { try use(file) }
                }
                if let error { throw error }
                guard let result else { throw FileIssue.failed("read_failed") }
                return try result.get()
            }.value
        case .camera:
            throw FileIssue.failed("invalid")
        }
    }

    func upload() async throws -> StagedFile {
        if case .camera(let image) = self {
            return try await Task.detached {
                guard let data = image.jpegData(compressionQuality: 0.92) else { throw FileIssue.failed("read_failed") }
                guard data.count <= 64 * megabyte else { throw FileIssue.failed("too_large") }
                return try StagedFile("photo.jpg", data: data)
            }.value
        }
        return try await read { try StagedFile($0.lastPathComponent, from: $0) }
    }
}

private func imageResult(_ url: URL, kind: String) throws -> [String: Any] {
    let edge = ["avatar": 1024, "icon": 640, "image": 1920, "qr": 1600][kind] ?? 1920
    let options: [CFString: Any] = [kCGImageSourceCreateThumbnailFromImageAlways: true,
                                    kCGImageSourceCreateThumbnailWithTransform: true,
                                    kCGImageSourceThumbnailMaxPixelSize: edge]
    let error = FileIssue.failed(kind == "avatar" ? "cannot read image" : "image")
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
          let thumb = CGImageSourceCreateThumbnailAtIndex(source, 0, options as CFDictionary) else { throw error }
    if kind == "qr" {
        let request = VNDetectBarcodesRequest()
        request.symbologies = [.qr]
        try VNImageRequestHandler(cgImage: thumb, options: [:]).perform([request])
        guard let codes = request.results, codes.count == 1, let code = codes[0].payloadStringValue,
              code.hasPrefix(profilesPrefix) else { throw FileIssue.failed("invalid") }
        return ["ok": true, "code": code]
    }
    var image = UIImage(cgImage: thumb)
    if kind == "avatar" {
        guard let ctx = CGContext(data: nil, width: 256, height: 256, bitsPerComponent: 8, bytesPerRow: 0,
                                  space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)
        else { throw error }
        let scale = 256 / min(image.size.width, image.size.height)
        let w = image.size.width * scale, h = image.size.height * scale
        ctx.setFillColor(gray: 1, alpha: 1)
        ctx.fill(CGRect(x: 0, y: 0, width: 256, height: 256))
        ctx.interpolationQuality = .high
        ctx.draw(thumb, in: CGRect(x: (256 - w) / 2, y: (256 - h) / 2, width: w, height: h))
        guard let cropped = ctx.makeImage() else { throw error }
        image = UIImage(cgImage: cropped)
    }
    var bytes = kind == "icon" ? image.pngData() : image.jpegData(compressionQuality: 0.85)
    if kind == "image", let size = bytes?.count, size > 2 * megabyte { bytes = image.jpegData(compressionQuality: 0.65) }
    guard let bytes else { throw error }
    let mime = kind == "icon" ? "image/png" : "image/jpeg"
    if bytes.count > 2 * megabyte { throw FileIssue.failed("large") }
    let data = "data:\(mime);base64," + bytes.base64EncodedString()
    if kind == "avatar" { return ["ok": true, "cancelled": false, "dataUrl": data] }
    return ["ok": true, "name": "", "data": data]
}

private func fontResult(_ url: URL) throws -> [String: Any] {
    let data = try Data(contentsOf: url)
    let formats = ["\0\u{1}\0\0": "ttf", "true": "ttf", "OTTO": "otf", "wOFF": "woff", "wOF2": "woff2"]
    guard data.count >= 12, let type = formats[String(decoding: data.prefix(4), as: UTF8.self)] else {
        throw FileIssue.failed("invalid")
    }
    return ["ok": true, "name": safeName(url.lastPathComponent), "data": "data:font/\(type);base64," + data.base64EncodedString()]
}

private func transferExport(_ code: String) throws -> StagedFile {
    let records = code.hasPrefix(recordsPrefix + "{")
    if records {
        guard code.utf16.count <= 32 * megabyte else { throw FileIssue.failed("large") }
    } else if !code.hasPrefix(profilesPrefix) || code.utf16.count > 4 * megabyte {
        throw FileIssue.failed("invalid")
    }
    let text = code.dropFirst(records ? recordsPrefix.count : 0)
    return try StagedFile(records ? "baka-records.json" : "baka-profiles.txt", data: Data(text.utf8))
}

private func timetableFile(_ png: String) throws -> StagedFile {
    guard png.utf8.count <= 4 * megabyte else { throw FileIssue.failed("too_large") }
    guard let data = Data(base64Encoded: png), let source = CGImageSourceCreateWithData(data as CFData, nil),
          CGImageSourceGetType(source) as String? == UTType.png.identifier,
          let info = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any],
          info[kCGImagePropertyPixelWidth] as? Int == 1080,
          let height = info[kCGImagePropertyPixelHeight] as? Int, (1...4096).contains(height) else {
        throw FileIssue.failed("invalid_image")
    }
    return try StagedFile("baka.png", data: data)
}

private func stageAttachment(_ location: String, size: Int, name: String, pid: String, vault: Bool) throws -> StagedFile {
    let root = Core.directory.resolvingSymlinksInPath()
    let expected = root.appendingPathComponent(vault ? "cache/\(pid)/vault" : "tmp/\(pid)", isDirectory: true)
    let file = URL(fileURLWithPath: location).resolvingSymlinksInPath()
    guard file.deletingLastPathComponent().path == expected.path,
          !vault || file.lastPathComponent.range(of: #"^[0-9a-f]{32}\z"#, options: .regularExpression) != nil,
          try fileSize(file) == size else { throw FileIssue.failed("read_failed") }
    return try StagedFile(name, from: file, move: !vault)
}

@MainActor private final class PreviewSource: NSObject, QLPreviewControllerDataSource {
    let file: StagedFile
    init(_ file: StagedFile) { self.file = file }
    func numberOfPreviewItems(in controller: QLPreviewController) -> Int { 1 }
    func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem { file.url as NSURL }
}

@MainActor final class BakaFiles: NSObject, UIDocumentPickerDelegate, PHPickerViewControllerDelegate,
    UIImagePickerControllerDelegate, UINavigationControllerDelegate, UIAdaptivePresentationControllerDelegate, @MainActor QLPreviewControllerDelegate {
    private struct Session: Equatable {
        let pid: String
        let guest: Bool
        let generation: Int
    }
    private struct Grant {
        let session: Session
        let file: StagedFile
        let expires = ContinuousClock().now.advanced(by: .seconds(3600))
    }
    private var generation = 0
    private var grants: [String: Grant] = [:]
    private weak var shown: UIViewController?
    private var pending: CheckedContinuation<Selection, Error>?
    private var preview: PreviewSource?

    override init() {
        super.init()
        Task.detached { _ = StagedFile.root }
    }

    func invalidate() {
        generation += 1
        grants.removeAll()
        shown?.dismiss(animated: false)
        shown = nil
        preview = nil
        pending?.resume(throwing: FileIssue.cancelled)
        pending = nil
    }

    private func session(_ expected: Session? = nil) async throws -> Session {
        let version = generation
        let active = await Core.request(["cmd": "activeProfile"])
        let profile = active as? [String: Any]
        let pid = profile?["id"] as? String ?? ""
        let guest = profile?["oneTime"] as? Bool
        let current = Session(pid: pid, guest: guest ?? false, generation: version)
        guard version == generation, expected == nil || expected == current,
              active is NSNull || (guest != nil && pid.range(of: #"^[0-9a-f]{16}\z"#, options: .regularExpression) != nil) else {
            throw FileIssue.failed("profile_changed")
        }
        return current
    }

    func handle(_ name: String, _ args: [String], from host: UIViewController) async -> Any {
        do {
            let owner = try await session()
            switch (name, args.count) {
            case ("download", 4), ("vault", 4):
                return try await attachment(args, vault: name == "vault", owner: owner, from: host)
            case ("pickAndUpload", 3):
                return try await upload(args, owner: owner, from: host)
            case ("openUri", 2), ("shareUri", 2):
                guard let grant = grants[args[0]], grant.session == owner, grant.expires > ContinuousClock().now else { return false }
                if name == "openUri" { try open(grant.file, from: host) }
                else { try share(grant.file.url, keeping: grant.file, from: host) }
                return true
            case ("share", 1):
                try share(args[0], from: host)
                return NSNull()
            case ("pickImage", 0), ("pickStyle", 1):
                let kind = args.first ?? "avatar"
                guard name == "pickImage" || ["image", "icon", "font"].contains(kind) else { return failure("invalid") }
                let result = try await pickAsset(kind, from: host)
                _ = try await session(owner)
                return result
            case ("transferFile", 1):
                let code = args[0]
                guard !owner.guest else { return failure("profile_changed") }
                if code.isEmpty || code == "qr" {
                    let result = try await pickAsset(code, from: host)
                    _ = try await session(owner)
                    return result
                }
                guard !owner.pid.isEmpty else { return failure("profile_changed") }
                let file = try await Task.detached { try transferExport(code) }.value
                _ = try await session(owner)
                try await export(file, from: host)
            case ("timetableImage", 3):
                guard !owner.pid.isEmpty, owner.pid == args[0] else { return failure("profile_changed") }
                guard args[1] == "save" || args[1] == "share" else { return failure("invalid_action") }
                let file = try await Task.detached { try timetableFile(args[2]) }.value
                _ = try await session(owner)
                if args[1] == "save" { try await export(file, from: host) }
                else { try share(file.url, keeping: file, from: host) }
            default: return failure("invalid")
            }
            _ = try await session(owner)
            return ["ok": true]
        } catch {
            if name == "openUri" || name == "shareUri" { return false }
            switch error {
            case FileIssue.cancelled:
                if name == "pickAndUpload" { return ["ok": false, "cancelled": true, "error": "cancelled"] }
                return ["ok": false, "cancelled": true]
            case FileIssue.failed(let code): return failure(code)
            default:
                if name == "pickStyle" || name == "transferFile" { return failure("file") }
                if name == "pickImage" { return failure("cannot read image") }
                if name == "timetableImage" { return failure("image_failed") }
                return failure("read_failed")
            }
        }
    }

    private func attachment(_ args: [String], vault: Bool, owner: Session, from host: UIViewController) async throws -> Any {
        let pid = owner.pid
        guard !pid.isEmpty, pid == args[vault ? 1 : 3], !vault || !owner.guest else { return failure("profile_changed") }
        let mode = vault ? args[0] : args[2]
        let command: [String: Any]
        if vault {
            command = ["cmd": "vault", "action": mode, "pid": pid, "path": args[2], "name": safeName(args[3])]
        } else {
            let path = args[0]
            let id = path.dropFirst(attachmentPath.count + 1)
            guard ["true", "false", "share"].contains(mode), path.hasPrefix(attachmentPath + "/"),
                  !id.isEmpty, !id.contains(where: { "/?#".contains($0) }) else { return failure("invalid_attachment") }
            command = ["cmd": "download", "pid": pid, "path": path, "filename": safeName(args[1])]
        }
        guard var result = await Core.request(command) as? [String: Any] else { return failure("read_failed") }
        let location = result.removeValue(forKey: "file") as? String
        if vault && mode != "open" {
            _ = try await session(owner)
            return result
        }
        guard result["ok"] as? Bool == true else { return result }
        guard let location, let size = result["size"] as? Int else { return failure("read_failed") }
        let name = safeName(result["name"] as? String ?? "file")
        let mime = safeMime(result["mime"] as? String)
        let ext = name.contains(".") ? nil : UTType(mimeType: mime)?.preferredFilenameExtension
        let displayName = ext.map { name + "." + $0 } ?? name
        let file = try await Task.detached {
            try stageAttachment(location, size: size, name: displayName, pid: pid, vault: vault)
        }.value
        _ = try await session(owner)
        if vault || mode == "true" { try open(file, from: host) }
        if vault { return ["ok": true] }
        if mode == "false" {
            try await export(file, from: host)
            _ = try await session(owner)
        }
        let key = "baka-file:" + UUID().uuidString
        grants[key] = Grant(session: owner, file: file)
        Task { [weak self] in
            try await Task.sleep(for: .seconds(3600))
            self?.grants.removeValue(forKey: key)
        }
        result["uri"] = key
        result["name"] = name
        result["mime"] = mime
        return result
    }

    private func upload(_ args: [String], owner: Session, from host: UIViewController) async throws -> Any {
        guard !owner.pid.isEmpty, args[2] == owner.pid else { return failure("profile_changed") }
        guard args[0] == attachmentPath else { return failure("invalid_attachment") }
        let selection: Selection
        switch args[1] {
        case "camera":
            guard UIImagePickerController.isSourceTypeAvailable(.camera), await AVCaptureDevice.requestAccess(for: .video)
            else { return failure("camera_unavailable") }
            _ = try await session(owner)
            let camera = UIImagePickerController()
            camera.sourceType = .camera
            camera.delegate = self
            selection = try await pick(camera, from: host)
        case "image/*": selection = try await photo(from: host)
        case "*/*", "": selection = try await document([.data], from: host)
        default:
            let types = args[1].split(separator: ",").compactMap { UTType(mimeType: $0.trimmingCharacters(in: .whitespaces)) }
            selection = try await document(types.isEmpty ? [.data] : types, from: host)
        }
        let file = try await selection.upload()
        defer { withExtendedLifetime(file) {} }
        let size = try fileSize(file.url)
        guard size > 0 else { return failure("read_failed") }
        let mime = safeMime(UTType(filenameExtension: file.url.pathExtension)?.preferredMIMEType)
        _ = try await session(owner)
        let reply = await Core.request(["cmd": "upload", "pid": owner.pid, "path": attachmentPath,
                                       "file": file.url.path, "name": file.url.lastPathComponent, "mime": mime])
        _ = try await session(owner)
        guard var result = reply as? [String: Any] else { return failure("read_failed") }
        result["name"] = file.url.lastPathComponent
        result["size"] = size
        result["mime"] = mime
        result["cancelled"] = false
        return result
    }

    private func pickAsset(_ kind: String, from host: UIViewController) async throws -> [String: Any] {
        if kind == "font" {
            let choice = try await document([.data], from: host)
            return try await choice.read(limit: 2 * megabyte, fontResult)
        }
        if kind.isEmpty {
            let choice = try await document([.plainText], from: host)
            return try await choice.read(limit: 4 * megabyte) { url in
                let code = String(decoding: try Data(contentsOf: url), as: UTF8.self).trimmingCharacters(in: .whitespacesAndNewlines)
                guard code.hasPrefix(profilesPrefix) else { throw FileIssue.failed("invalid") }
                return ["ok": true, "code": code]
            }
        }
        let choice = try await photo(from: host)
        return try await choice.read { try imageResult($0, kind: kind) }
    }

    private func photo(from host: UIViewController) async throws -> Selection {
        var config = PHPickerConfiguration()
        config.filter = .images
        config.selectionLimit = 1
        let picker = PHPickerViewController(configuration: config)
        picker.delegate = self
        return try await pick(picker, from: host)
    }

    private func document(_ types: [UTType], from host: UIViewController) async throws -> Selection {
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: types, asCopy: false)
        picker.delegate = self
        return try await pick(picker, from: host)
    }

    private func export(_ file: StagedFile, from host: UIViewController) async throws {
        defer { withExtendedLifetime(file) {} }
        let picker = UIDocumentPickerViewController(forExporting: [file.url], asCopy: true)
        picker.delegate = self
        _ = try await pick(picker, from: host)
    }

    private func open(_ file: StagedFile, from host: UIViewController) throws {
        guard QLPreviewController.canPreview(file.url as NSURL) else { throw FileIssue.failed("no_viewer") }
        let viewer = QLPreviewController()
        let source = PreviewSource(file)
        viewer.dataSource = source
        viewer.delegate = self
        try show(viewer, from: host)
        preview = source
    }

    private func share(_ item: Any, keeping file: StagedFile? = nil, from host: UIViewController) throws {
        let sheet = UIActivityViewController(activityItems: [item], applicationActivities: nil)
        if let popover = sheet.popoverPresentationController {
            popover.sourceView = host.view
            popover.sourceRect = CGRect(x: host.view.bounds.midX, y: host.view.bounds.midY, width: 1, height: 1)
        }
        sheet.completionWithItemsHandler = { _, _, _, _ in withExtendedLifetime(file) {} }
        try show(sheet, from: host)
    }

    private func show(_ controller: UIViewController, from host: UIViewController) throws {
        guard host.viewIfLoaded?.window != nil, !host.isBeingDismissed else { throw FileIssue.failed("picker_unavailable") }
        guard host.presentedViewController == nil, pending == nil else { throw FileIssue.failed("picker_busy") }
        shown = controller
        host.present(controller, animated: true)
        controller.presentationController?.delegate = self
    }

    private func pick(_ controller: UIViewController, from host: UIViewController) async throws -> Selection {
        try show(controller, from: host)
        return try await withCheckedThrowingContinuation { pending = $0 }
    }

    private func finish(_ controller: UIViewController, _ selection: Selection? = nil) {
        guard shown === controller else { return }
        shown = nil
        preview = nil
        if let selection { pending?.resume(returning: selection) }
        else { pending?.resume(throwing: FileIssue.cancelled) }
        pending = nil
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        finish(presentationController.presentedViewController)
    }
    func previewControllerDidDismiss(_ controller: QLPreviewController) { finish(controller) }
    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { finish(controller) }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        finish(controller, urls.first.map(Selection.document))
    }
    func picker(_ picker: PHPickerViewController, didFinishPicking results: [PHPickerResult]) {
        picker.dismiss(animated: true)
        finish(picker, results.first.map { .photo($0.itemProvider) })
    }
    func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
        picker.dismiss(animated: true)
        finish(picker)
    }
    func imagePickerController(_ picker: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
        picker.dismiss(animated: true)
        finish(picker, (info[.originalImage] as? UIImage).map(Selection.camera))
    }
}

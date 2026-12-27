import SwiftUI

/// One tool of the phone site. Core, the room and the games are left out on purpose.
struct Tool: Identifiable, Equatable {
    let id: String, name: String, hint: String, page: String, icon: String
    static let all = [
        Tool(id: "studio", name: "Studio", hint: "Layers, vectors and type", page: "studio-app.html", icon: "square.on.circle"),
        Tool(id: "effects", name: "Effects", hint: "CRT, dither, glitch, print", page: "effects.html", icon: "camera.filters"),
        Tool(id: "3d", name: "3D", hint: "Build, sculpt and paint", page: "3d.html", icon: "cube"),
        Tool(id: "camera", name: "Camera", hint: "Shoot through a camera body", page: "effects.html?cam=1", icon: "camera"),
        Tool(id: "lab", name: "Lab", hint: "Live sketches", page: "lab.html", icon: "waveform.path"),
        Tool(id: "board", name: "Board", hint: "A canvas for everything you make", page: "board.html", icon: "rectangle.3.group"),
        Tool(id: "library", name: "Library", hint: "Everything you saved", page: "library.html", icon: "tray.full"),
        Tool(id: "character", name: "Character", hint: "Make a person", page: "character.html", icon: "figure.stand"),
        Tool(id: "nodes", name: "Nodes", hint: "How your work is wired", page: "nodes.html", icon: "point.3.connected.trianglepath.dotted"),
    ]
    /// The site also answers without ".html" (n0ise.art/lab), and /studio is the same page as studio-app.html.
    static func pageName(_ url: URL) -> String {
        let last = url.path.split(separator: "/").last.map { $0.lowercased() } ?? ""
        let name = last.hasSuffix(".html") ? String(last.dropLast(5)) : last
        return name == "studio" ? "studio-app" : name
    }
    /// The tool a link opens, or nil for a page this app does not carry.
    static func at(_ url: URL) -> Tool? {
        let name = pageName(url)
        if name == "effects", url.query?.contains("cam=1") == true { return all.first { $0.id == "camera" } }
        return all.first { $0.page.components(separatedBy: ".html")[0] == name }
    }
}

/// The person's own arrangement: order, and what is hidden. New tools in an update appear at the end.
final class Space: ObservableObject {
    @Published var order: [String] { didSet { UserDefaults.standard.set(order, forKey: "space.order") } }
    @Published var hidden: Set<String> { didSet { UserDefaults.standard.set(Array(hidden), forKey: "space.hidden") } }
    init() {
        let known = Tool.all.map(\.id), saved = (UserDefaults.standard.stringArray(forKey: "space.order") ?? []).filter(known.contains)
        order = saved + known.filter { !saved.contains($0) }
        hidden = Set(UserDefaults.standard.stringArray(forKey: "space.hidden") ?? [])
    }
    var tools: [Tool] { order.compactMap { id in Tool.all.first { $0.id == id } } }
    var shown: [Tool] { tools.filter { !hidden.contains($0.id) } }
    func first(_ tool: Tool) { order = [tool.id] + order.filter { $0 != tool.id } }
    func reset() { order = Tool.all.map(\.id); hidden = [] }
}

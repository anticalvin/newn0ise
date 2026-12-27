import SwiftUI
import WebKit

@main struct N0iseApp: App {
    var body: some Scene { WindowGroup { Shell().preferredColorScheme(.dark).tint(.white) } }
}

/// Which tools are open. At most three stay in memory; opening a fourth requires explicit confirmation.
final class Desk: ObservableObject {
    @Published private(set) var open: [Editor] = []
    @Published var current: String?
    var editor: Editor? { open.first { $0.tool.id == current } }

    // No tab is silently discarded: the hosted editor's autosave cannot be assumed to have finished.
    struct Pending: Identifiable {
        enum Action { case close(String), replace(String, Tool), navigate(String, URL) }
        let id = UUID()
        let action: Action
        let title: String
        let message: String
        let button: String
    }
    @Published var pending: Pending?
    func show(_ tool: Tool) {
        guard pending == nil else { return }
        if let i = open.firstIndex(where: { $0.tool.id == tool.id }) {
            let e = open.remove(at: i); open.append(e)
            current = tool.id
            if tool.page.hasPrefix("https:"), let url = URL(string: tool.page), Editor.ours(url), e.web.url != url {
                pending = Pending(action: .navigate(tool.id, url), title: "Open another project?", message: "Unsaved edits in \(e.tool.name) may be lost.", button: "Open")
            }
            return
        }
        if open.count >= 3, let oldest = open.first {
            pending = Pending(action: .replace(oldest.tool.id, tool), title: "Close \(oldest.tool.name)?", message: "Three tools are open. Save your work first, or close this tool and risk losing unsaved edits.", button: "Close and open")
            return
        }
        openNew(tool)
    }
    private func openNew(_ tool: Tool) {
        let e = Editor(tool)
        e.openTool = { [weak self] in self?.show($0) }
        e.goHome = { [weak self] in self?.current = nil }
        open.append(e)
        current = tool.id
    }
    func close(_ id: String) {
        guard pending == nil, let e = open.first(where: { $0.tool.id == id }) else { return }
        pending = Pending(action: .close(id), title: "Close \(e.tool.name)?", message: "Unsaved edits may be lost.", button: "Close")
    }
    private func closeConfirmed(_ id: String) {
        open.removeAll { $0.tool.id == id }; if current == id { current = nil }
    }
    func confirm(_ request: Pending) {
        pending = nil
        switch request.action {
        case .close(let id): closeConfirmed(id)
        case .replace(let id, let tool): closeConfirmed(id); openNew(tool)
        case .navigate(let id, let url):
            if Editor.ours(url), let e = open.first(where: { $0.tool.id == id }) { e.web.load(URLRequest(url: url)) }
        }
    }

}

struct Shell: View {
    @StateObject private var desk = Desk()
    @StateObject private var space = Space()
    var body: some View {
        ZStack {
            Home(desk: desk, space: space).opacity(desk.current == nil ? 1 : 0).allowsHitTesting(desk.current == nil).accessibilityHidden(desk.current != nil)
            ForEach(desk.open) { e in
                let on = e.tool.id == desk.current
                EditorScreen(editor: e, desk: desk, space: space).opacity(on ? 1 : 0).allowsHitTesting(on).accessibilityHidden(!on)
            }
        }
        .background(Color.black.ignoresSafeArea())
        .alert(item: $desk.pending) { request in
            Alert(title: Text(request.title), message: Text(request.message),
                  primaryButton: .destructive(Text(request.button)) { desk.confirm(request) },
                  secondaryButton: .cancel { desk.pending = nil })
        }
    }
}

struct Home: View {
    @ObservedObject var desk: Desk
    @ObservedObject var space: Space
    @State private var arranging = false
    private let grid = [GridItem(.adaptive(minimum: 150), spacing: 12)]
    var body: some View {
        ScrollView {
            HStack {
                Text("n0ise").font(.largeTitle.bold())
                Spacer()
                Button("Arrange") { arranging = true }.frame(minHeight: 44)
            }.padding(.top, 12)
            LazyVGrid(columns: grid, spacing: 12) {
                ForEach(space.shown) { tool in
                    let live = desk.open.contains { $0.tool.id == tool.id }
                    Button { UIImpactFeedbackGenerator(style: .light).impactOccurred(); desk.show(tool) } label: { Tile(tool: tool, live: live) }
                        .buttonStyle(Press())
                        .contextMenu {
                            Button { withAnimation { space.first(tool) } } label: { Label("Move to front", systemImage: "arrow.up.left") }
                            Button { withAnimation { _ = space.hidden.insert(tool.id) } } label: { Label("Hide", systemImage: "eye.slash") }
                            if live { Button(role: .destructive) { desk.close(tool.id) } label: { Label("Close", systemImage: "xmark") } }
                        }
                }
            }
            if space.shown.isEmpty { Text("Every tool is hidden. Tap Arrange to bring some back.").foregroundStyle(.secondary).padding(.top, 40) }
        }
        .padding(.horizontal, 16)
        .sheet(isPresented: $arranging) { Arrange(space: space) }
    }
}

struct Tile: View {
    let tool: Tool, live: Bool
    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack { Image(systemName: tool.icon).font(.title2); Spacer(); if live { Circle().fill(.white).frame(width: 7, height: 7).accessibilityLabel("Open") } }
            Spacer(minLength: 18)
            Text(tool.name).font(.headline)
            Text(tool.hint).font(.footnote).foregroundStyle(.secondary).multilineTextAlignment(.leading).lineLimit(2, reservesSpace: true)
        }
        .padding(16).frame(maxWidth: .infinity, alignment: .leading)
        .background(.white.opacity(0.08), in: RoundedRectangle(cornerRadius: 24, style: .continuous))
        .contentShape(RoundedRectangle(cornerRadius: 24, style: .continuous))
    }
}
struct Press: ButtonStyle {
    @Environment(\.accessibilityReduceMotion) private var still
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.scaleEffect(configuration.isPressed && !still ? 0.96 : 1).opacity(configuration.isPressed ? 0.8 : 1).animation(.spring(response: 0.25, dampingFraction: 0.7), value: configuration.isPressed)
    }
}

struct Arrange: View {
    @ObservedObject var space: Space
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(space.tools) { tool in
                        Toggle(isOn: Binding(get: { !space.hidden.contains(tool.id) }, set: { if $0 { space.hidden.remove(tool.id) } else { space.hidden.insert(tool.id) } })) { Label(tool.name, systemImage: tool.icon) }.tint(.green)
                    }.onMove { space.order.move(fromOffsets: $0, toOffset: $1) }
                } footer: { Text("Drag to reorder. Switch off what you don’t use.") }
                Button("Reset") { space.reset() }
            }
            .environment(\.editMode, .constant(.active))
            .navigationTitle("Your space").navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }.preferredColorScheme(.dark)
    }
}

struct EditorScreen: View {
    @ObservedObject var editor: Editor
    @ObservedObject var desk: Desk
    @ObservedObject var space: Space
    private enum NavigationAction: Equatable { case reload, back }
    @State private var navigationAction: NavigationAction = .reload
    @State private var confirmNavigation = false
    var body: some View {
        VStack(spacing: 0) {
            HStack {
                Button { desk.current = nil } label: { Image(systemName: "square.grid.2x2").frame(width: 44, height: 44) }.accessibilityLabel("Home")
                Button { navigationAction = .back; confirmNavigation = true } label: { Image(systemName: "chevron.left").frame(width: 44, height: 44) }.accessibilityLabel("Back").disabled(!editor.canBack)
                Spacer()
                Menu {
                    ForEach(space.shown) { tool in Button { desk.show(tool) } label: { Label(tool.name, systemImage: tool.icon) }.disabled(tool.id == editor.tool.id) }
                } label: { HStack(spacing: 5) { Text(editor.tool.name).font(.headline); Image(systemName: "chevron.down").font(.caption2.bold()) }.frame(minWidth: 120, minHeight: 44) }.accessibilityLabel("\(editor.tool.name), switch tool")
                Spacer()
                Button { navigationAction = .reload; confirmNavigation = true } label: { Image(systemName: "arrow.clockwise").frame(width: 44, height: 44) }.accessibilityLabel("Reload")
            }.padding(.horizontal, 6).background(Color.black)
            ZStack {
                Canvas(view: editor.web).ignoresSafeArea(.container, edges: .bottom)
                if let problem = editor.problem {
                    VStack(spacing: 14) {
                        Text("Couldn’t open \(editor.tool.name)").font(.headline)
                        Text(problem).font(.subheadline).foregroundStyle(.secondary).multilineTextAlignment(.center)
                        Button("Try again") { editor.load() }.buttonStyle(.borderedProminent).foregroundStyle(.black)
                    }.padding(32).frame(maxWidth: .infinity, maxHeight: .infinity).background(Color.black)
                } else if editor.loading { ProgressView().controlSize(.large).allowsHitTesting(false) }
            }
        }
        .background(Color.black.ignoresSafeArea())
        .sheet(item: $editor.saved) { ShareSheet(file: $0).presentationDetents([.medium, .large]) }
        .confirmationDialog(navigationAction == .back ? "Go back? Unsaved edits may be lost." : "Reload \(editor.tool.name)? Unsaved edits may be lost.", isPresented: $confirmNavigation, titleVisibility: .visible) {
            Button(navigationAction == .back ? "Go back" : "Reload", role: .destructive) {
                if navigationAction == .back { editor.web.goBack() } else { editor.load() }
            }
            Button("Cancel", role: .cancel) {}
        }
    }
}

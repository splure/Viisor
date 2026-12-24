"""Draws the icons and writes the themes. Run from anywhere: python viisor/make_assets.py

Neon and Light have Neonshell's own palettes, from its ui/src/lib.rs. Graphite is gray, with code in the colors of
Cursor Dark Classic (code-colors.json)."""
import json, struct, zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BG = (18, 18, 18)


# --- Icons: Neonshell's logo coming out of an open cardboard box, on a rounded square.

BACK, RIGHT, FRONT, LEFT = (.5, .475), (.76, .575), (.5, .675), (.24, .575)  # the opening
DEPTH, STROKE = .21, .09

def move(point, x, y):
    return (point[0] + x, point[1] + y)

def flap(a, b, x, y):
    return (a, b, move(b, x, y), move(a, x, y))

# Each part, back to front: its corners, its color, how strongly it shows in the one-color picture,
# and the stroke width if it is a line instead of a filled shape
BOX = [
    (flap(LEFT, BACK, -.09, -.03), (128, 94, 57), .45, 0),
    (flap(BACK, RIGHT, .09, -.03), (106, 77, 46), .35, 0),
    ((LEFT, BACK, FRONT), (92, 66, 39), .15, 0),
    ((BACK, RIGHT, FRONT), (70, 50, 29), .1, 0),
    (((.33, .185), (.475, .33), (.33, .475)), (222, 224, 229), 1, STROKE),
    (((.565, .475), (.69, .475)), (120, 190, 160), .8, STROKE),
    ((LEFT, FRONT, move(FRONT, 0, DEPTH), move(LEFT, 0, DEPTH)), (190, 146, 94), .5, 0),
    ((FRONT, RIGHT, move(RIGHT, 0, DEPTH), move(FRONT, 0, DEPTH)), (160, 119, 72), .3, 0),
    (flap(LEFT, FRONT, -.09, .065), (226, 190, 143), .4, 0),
    (flap(FRONT, RIGHT, .09, .065), (208, 169, 119), .4, 0),
]

def inside(px, py, corners, width):
    if width:
        return any(distance(px, py, a, b) <= width / 2 for a, b in zip(corners, corners[1:]))
    sides = [(bx - ax) * (py - ay) - (by - ay) * (px - ax) for (ax, ay), (bx, by) in zip(corners, corners[1:] + corners[:1])]
    return min(sides) >= 0 or max(sides) <= 0

def distance(px, py, a, b):
    dx, dy = b[0] - a[0], b[1] - a[1]
    t = min(max(((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy), 0), 1)
    return ((px - a[0] - dx * t) ** 2 + (py - a[1] - dy * t) ** 2) ** .5

def sample(x, y):
    qx, qy = max(abs(x - .5) - .28, 0), max(abs(y - .5) - .28, 0)
    if qx * qx + qy * qy > .2 ** 2:
        return (0, 0, 0, 0)
    for corners, color, _, width in reversed(BOX):
        if inside(x, y, corners, width):
            return (*color, 255)
    return (*BG, 255)

def pixels(n, ss):
    rows = []
    for y in range(n):
        row = []
        for x in range(n):
            hits = [sample((x + (i + .5) / ss) / n, (y + (j + .5) / ss) / n) for i in range(ss) for j in range(ss)]
            alpha = sum(h[3] for h in hits)
            rgb = [sum(h[c] * h[3] for h in hits) // alpha if alpha else 0 for c in range(3)]
            row.append((*rgb, alpha // len(hits)))
        rows.append(row)
    return rows

def png(rows):
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d))
    raw = b"".join(b"\0" + bytes(v for p in row for v in p) for row in rows)
    head = struct.pack(">IIBBBBB", len(rows[0]), len(rows), 8, 6, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", head) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")

def ico(sizes):
    images = []
    for n in sizes:
        rows = pixels(n, 6)
        head = struct.pack("<IiiHHIIiiII", 40, n, n * 2, 1, 32, 0, 0, 0, 0, 0, 0)
        body = b"".join(bytes((b, g, r, a)) for row in reversed(rows) for r, g, b, a in row)
        images.append((n, head + body + bytes(((n + 31) // 32 * 4) * n)))
    images.append((0, png(pixels(256, 4))))
    offset, table = 6 + 16 * len(images), b""
    for n, data in images:
        table += struct.pack("<BBBBHHII", n, n, 0, 0, 1, 32, len(data), offset)
        offset += len(data)
    return struct.pack("<HHH", 0, 1, len(images)) + table + b"".join(d for _, d in images)

def installer_image(path):
    """Keeps the size of the picture that is there; the installer expects it."""
    width, height = struct.unpack("<ii", path.read_bytes()[18:26])
    size = round(min(width, height) * .6)
    icon, left, top = pixels(size, 4), (width - size) // 2, (height - size) // 2
    body = b""
    for y in reversed(range(height)):
        row = bytearray()
        for x in range(width):
            inside = 0 <= x - left < size and 0 <= y - top < size
            r, g, b, a = icon[y - top][x - left] if inside else (0, 0, 0, 0)
            row += bytes((v * a + back * (255 - a)) // 255 for v, back in zip((b, g, r), (BG[2], BG[1], BG[0])))
        body += row + bytes(-len(row) % 4)
    head = struct.pack("<IiiHHIIiiII", 40, width, height, 1, 24, 0, len(body), 2835, 2835, 0, 0)
    path.write_bytes(b"BM" + struct.pack("<IHHI", 54 + len(body), 0, 0, 54) + head + body)

def box(color=None):
    parts = ""
    for corners, rgb, opacity, width in BOX:
        points = " ".join(f"{x * 100:g},{y * 100:g}" for x, y in corners)
        fill, opacity = (color, opacity) if color else ("#" + bytes(rgb).hex(), 1)
        if width:
            parts += f'<polyline points="{points}" fill="none" stroke="{fill}" stroke-opacity="{opacity}" stroke-width="{width * 100:g}" stroke-linecap="round" stroke-linejoin="round"/>'
            continue
        # The stroke closes the hairline gaps between the parts
        edge = "" if color else f' stroke="{fill}" stroke-width=".5" stroke-linejoin="round"'
        parts += f'<polygon points="{points}" fill="{fill}" fill-opacity="{opacity}"{edge}/>'
    return parts

def icons():
    win32 = ROOT / "resources/win32"
    icon = ico((16, 24, 32, 48))
    for name in ("code.ico", "sessions.ico"):
        (win32 / name).write_bytes(icon)
    for size in (70, 150):
        (win32 / f"code_{size}x{size}.png").write_bytes(png(pixels(size, 6)))
    (ROOT / "resources/linux/code.png").write_bytes(png(pixels(512, 3)))
    for path in win32.glob("inno-*.bmp"):
        installer_image(path)
    media = ROOT / "src/vs/workbench/browser"
    svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"{}>{}</svg>\n'
    square = '<rect x="2" y="2" width="96" height="96" rx="20" fill="#121212"/>'
    (media / "media/code-icon.svg").write_text(svg.format("", square + box()), newline="\n")
    for name, color, opacity in (("dark", "#fff", .08), ("light", "#000", .08), ("hcDark", "#fff", .5), ("hcLight", "#000", .5)):
        picture = svg.format(f' width="260" height="260" opacity="{opacity}"', box(color))
        (media / f"parts/editor/media/letterpress-{name}.svg").write_text(picture, newline="\n")


# --- Themes

THEMES = {
    "graphite": ("dark", "#151515", "#282828", "#363636", "#f5f5f5", "#e4e4e4", """
        2c2c2c f5f5f5 b4b4b4 d0d0d0 e4e4e4 f0f0f0 c4c4c4 dcdcdc 8c8c8c ffffff c8c8c8 e0e0e0 f0f0f0 fafafa d8d8d8 ffffff""", "#191919"),
    "neon": ("dark", "#0c0e14", "#191d28", "#243a4a", "#d8e0ec", "#2ee6c8", """
        222736 ff5c7a 4eec8c ffd152 56a0ff f06ce0 36dcf0 bcc6d6 6c788e ff8a9e 8cf8b4 ffe28a 8cc0ff f89cec 82ecf8 f2f6fc"""),
    "light": ("light", "#f8f8f6", "#e9e9e5", "#cfe0da", "#2c2e34", "#1c7a5c", """
        2c2e34 b83238 34782c 8c6200 2a62b8 8c3ea4 0e7480 5a5e68 7a7e88 c8484c 428a38 9c7010 3c74cc 9e50b6 1e8490 1c1e22"""),
}
# How Cursor grades its text and marks, for Graphite
CONTRAST = {
    "statusBar.foreground": "#9b9b9b", "statusBar.noFolderForeground": "#9b9b9b", "breadcrumb.foreground": "#9b9b9b",
    "gitDecoration.ignoredResourceForeground": "#9b9b9b", "editor.lineHighlightBackground": "#2a2a2a",
    "focusBorder": "#8a8a8a", "button.secondaryHoverBackground": "#444444", "editorIndentGuide.activeBackground1": "#444444",
}
ANSI = "Black Red Green Yellow Blue Magenta Cyan White".split()

def mix(a, b, t):
    pair = zip(bytes.fromhex(a[1:]), bytes.fromhex(b[1:]))
    return "#" + bytes(round(x + (y - x) * t) for x, y in pair).hex()

def gray(color):
    """The same lightness without the color; keeps the transparency."""
    r, g, b = bytes.fromhex(color[1:7])
    return "#" + f"{round(.299 * r + .587 * g + .114 * b):02x}" * 3 + color[7:]

def theme(name, kind, bg, raised, selection, fg, accent, ansi, editor=None):
    """The editor can have a background of its own; otherwise it is bg."""
    editor = editor or bg
    ansi = ["#" + color for color in ansi.split()]
    red, green, yellow, blue, magenta, cyan = ansi[1:7]
    dim, faint = ("#bbbbbb", "#676767") if name == "graphite" else (mix(fg, bg, .4), mix(fg, bg, .65))
    groups = [
        (bg, """activityBar.background
            editorGroupHeader.noTabsBackground editorGroupHeader.tabsBackground input.border
            panel.background panelInput.border sideBar.background sideBarSectionHeader.background
            sideBarTitle.background statusBar.background statusBar.debuggingBackground
            statusBar.noFolderBackground statusBarItem.remoteBackground tab.inactiveBackground
            terminal.background titleBar.activeBackground titleBar.inactiveBackground
            commandCenter.border commandCenter.background badge.foreground button.foreground
            activityBarBadge.foreground tab.hoverBackground
            panel.border activityBar.border activityBarTop.border
            editorGroupHeader.tabsBorder modernPanel.border sideBar.border sideBarSectionHeader.border
            statusBar.border tab.border titleBar.border"""),
        (editor, """editor.background editorGutter.background editorStickyScroll.background peekViewEditor.background
            breadcrumb.background tab.activeBackground"""),
        (raised, """dropdown.background editorHoverWidget.background editorSuggestWidget.background editorWidget.background
            input.background list.hoverBackground menu.background notifications.background quickInput.background
            list.inactiveSelectionBackground
            peekViewResult.background peekViewTitle.background
            commandCenter.activeBackground toolbar.hoverBackground statusBarItem.hoverBackground
            breadcrumbPicker.background button.secondaryBackground editorWidget.border dropdown.border menu.border
            editorHoverWidget.border editorSuggestWidget.border editorIndentGuide.background1 widget.border
            chat.requestBackground keybindingLabel.background"""),
        (selection, """editor.selectionBackground list.activeSelectionBackground list.focusBackground
            editorSuggestWidget.selectedBackground menu.selectionBackground quickInputList.focusBackground
            terminal.selectionBackground editorBracketMatch.background editorBracketMatch.border
            editor.findMatchHighlightBackground button.secondaryHoverBackground editorIndentGuide.activeBackground1"""),
        (fg, """foreground editor.foreground activityBar.foreground activityBarTop.foreground tab.activeForeground sideBar.foreground
            titleBar.activeForeground editorLineNumber.activeForeground terminal.foreground list.activeSelectionForeground
            list.inactiveSelectionForeground quickInputList.focusForeground menu.foreground editorWidget.foreground
            panelTitle.activeForeground input.foreground button.secondaryForeground icon.foreground
            statusBar.debuggingForeground editorSuggestWidget.selectedForeground menu.selectionForeground"""),
        (dim, """descriptionForeground statusBar.foreground tab.inactiveForeground activityBar.inactiveForeground
            activityBarTop.inactiveForeground
            titleBar.inactiveForeground panelTitle.inactiveForeground sideBarTitle.foreground breadcrumb.foreground
            sideBarSectionHeader.foreground statusBar.noFolderForeground statusBarItem.remoteForeground
            commandCenter.foreground gitDecoration.ignoredResourceForeground"""),
        (faint, "editorLineNumber.foreground input.placeholderForeground disabledForeground editorWhitespace.foreground"),
        (accent, """focusBorder editorCursor.foreground terminalCursor.foreground badge.background button.background
            activityBar.activeBorder activityBarBadge.background progressBar.background textLink.foreground
            textLink.activeForeground list.highlightForeground
            editorSuggestWidget.highlightForeground inputOption.activeBorder pickerGroup.foreground"""),
        (red, "errorForeground editorError.foreground gitDecoration.deletedResourceForeground"),
        (yellow, "editorWarning.foreground gitDecoration.modifiedResourceForeground"),
        (green, "gitDecoration.untrackedResourceForeground gitDecoration.addedResourceForeground"),
        (blue, "editorInfo.foreground"),
    ]
    colors = {key: color for color, keys in groups for key in keys.split()}
    colors["button.hoverBackground"] = mix(accent, fg, .2)
    colors["editor.findMatchBackground"] = mix(editor, accent, .45)
    colors["editor.lineHighlightBackground"] = raised + "80"
    # No lines: VS Code draws these in gray if a theme leaves them out.
    lines = """tab.activeBorderTop widget.shadow panelTitle.activeBorder activityBarTop.activeBorder
        surface.border editor.border editorGroup.border editorGroupHeader.border modernActivityBar.border menu.separatorBackground editorOverviewRuler.border
        pickerGroup.border settings.headerBorder settings.sashBorder settings.dropdownListBorder terminal.border
        notifications.border notificationCenter.border notificationToast.border keybindingLabel.border
        keybindingLabel.bottomBorder diffEditor.border button.border button.separator
        extensionButton.border panelSection.border
        panelSectionHeader.border profiles.sashBorder tree.indentGuidesStroke tree.inactiveIndentGuidesStroke
        tree.tableColumnsBorder"""
    for key in lines.split():
        colors[key] = "#00000000"
    if name == "graphite":
        # The colors VS Code uses where a theme has none, in gray
        defaults = json.loads((ROOT / "viisor/default-colors.json").read_text())
        code = json.loads((ROOT / "viisor/code-colors.json").read_text())
        colors = {**{key: gray(color) for key, color in defaults.items()}, **colors, **CONTRAST, **code["colors"]}
    for i, color in enumerate(ansi):
        colors[f"terminal.ansi{'Bright' if i > 7 else ''}{ANSI[i % 8]}"] = color
    tokens = {
        dim: "comment punctuation.definition.comment",
        green: "string markup.inline.raw markup.inserted",
        yellow: "constant.numeric constant.character.escape constant.other.color keyword.other.unit",
        magenta: "keyword storage.type storage.modifier constant.language variable.language markup.heading entity.name.tag",
        cyan: "entity.name.type entity.name.class entity.other.inherited-class support.type support.class entity.name.namespace",
        blue: "entity.name.function support.function meta.function-call.generic entity.other.attribute-name support.type.property-name markup.underline.link",
        red: "invalid markup.deleted",
        fg: "keyword.operator punctuation variable meta.template.expression storage.type.function.arrow",
    }
    rules = [{"scope": scopes.split(), "settings": {"foreground": color}} for color, scopes in tokens.items()]
    rules += [{"scope": "markup.bold", "settings": {"fontStyle": "bold"}}, {"scope": "markup.italic", "settings": {"fontStyle": "italic"}}]
    data = {
        "$schema": "vscode://schemas/color-theme",
        "name": f"Neonshell {name.title()}",
        "type": kind,
        "colors": dict(sorted(colors.items())),
        "tokenColors": rules,
        "semanticHighlighting": True,
        "semanticTokenColors": {"namespace": cyan, "macro": blue, "enumMember": cyan, "lifetime": magenta, "property": fg, "variable": fg},
    }
    if name == "graphite":
        data.update({key: code[key] for key in ("tokenColors", "semanticTokenColors")})
    (ROOT / f"extensions/neonshell/themes/{name}.json").write_text(json.dumps(data, indent="\t") + "\n", newline="\n")


def file_icons():
    """VS Code's own file icons (Seti) in one gray."""
    folder = ROOT / "extensions/theme-seti/icons"
    data = json.loads((folder / "vs-seti-icon-theme.json").read_text(encoding="utf-8"))
    data = {"fonts": data.pop("fonts"), **{key: value for key, value in data.items() if key not in ("information_for_contributors", "version")}}
    data["fonts"][0]["src"][0]["path"] = "../../theme-seti/icons/seti.woff"
    for name, icon in data["iconDefinitions"].items():
        icon["fontColor"] = "#6c6c6c" if name.endswith("_light") else "#bbbbbb"
    (ROOT / "extensions/neonshell/themes/file-icons.json").write_text(json.dumps(data, indent="\t") + "\n", newline="\n")


if __name__ == "__main__":
    icons()
    file_icons()
    for name, values in THEMES.items():
        theme(name, *values)

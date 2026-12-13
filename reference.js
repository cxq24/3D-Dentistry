import { authorName, isAcademic, scope } from "./catalog";
import { lesson } from "./teaching";

// Prefer identified, same-position works. A mirrored example is not a specimen.
function rank(subject, ref) {
  if (!subject.fdi) {
    if (
      ref.title.includes(subject.title) ||
      (subject.focus && ref.title.includes(subject.focus))
    )
      return 0;
    return ref.group === subject.topic ? 1 : 2;
  }
  if (ref.related?.includes(subject.id)) return 4;
  if (ref.mirror) return 2;
  if (ref.fdi === subject.fdi) return 0;
  return ref.fdi.includes(subject.fdi) ? 1 : 3;
}

function choicesFor(subject) {
  const refs = [...subject.refs].sort(
    (a, b) =>
      rank(subject, a) - rank(subject, b) ||
      Number(isAcademic(b)) - Number(isAcademic(a)),
  );
  const names = refs.map((ref) => {
    if (!subject.fdi) return ref.title;
    const [name, detail] = ref.title.split(" · ");
    if (ref.related?.includes(subject.id)) return ref.title;
    return detail || (name.endsWith("牙") ? "牙体外形" : name);
  });
  return refs.map((ref, i) => {
    let label = names[i];
    if (names.indexOf(label) !== names.lastIndexOf(label)) label = ref.title;
    return { ref, label };
  });
}

function link(href, name) {
  const a = document.createElement("a");
  a.href = href;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = name + " ↗";
  return a;
}

// Only the active work creates a third-party frame. Never fetch the other options.
export function renderReference(host, subject, preferred, subjects, compare) {
  host.innerHTML = `
    <div id="resourceChoices" role="group" aria-label="选择教学资料"></div>
    <p id="scopeHint" hidden></p>
    <div id="onlineView"></div>
    <div id="compareLocal" hidden></div>
    <details id="sourceInfo"><summary></summary><div></div></details>`;
  const find = (id) => host.querySelector("#" + id);
  const choices = find("resourceChoices");
  const hint = find("scopeHint");
  const source = find("sourceInfo");
  const local = find("compareLocal");

  function describe(s, ref) {
    // The selected tooth is already identified in the heading.
    hint.hidden = !!s.fdi && ref.fdi === s.fdi && !ref.mirror;
    hint.textContent = hint.hidden ? "" : scope(s, ref);
  }

  function show(ref) {
    const page = "https://sketchfab.com/models/" + ref.uid;
    const frame = document.createElement("iframe");
    frame.title = ref.title;
    frame.src = page + "/embed?autostart=1";
    frame.allow = "autoplay; fullscreen; xr-spatial-tracking";
    frame.allowFullscreen = true;
    const view = find("onlineView");
    view.replaceChildren(frame);
    const note = lesson(ref);
    if (preferred || note !== lesson(subject)) {
      const text = document.createElement("p");
      text.className = "onlineLesson";
      const title = document.createElement("b");
      title.textContent = "观察要点　";
      text.append(title, note);
      view.append(text);
    }
    source.open = false;
    source.querySelector("summary").textContent =
      "资料来源 · " + authorName(ref);
    const license = ref.license
      ? link(
          "https://creativecommons.org/licenses/" + ref.license + "/4.0/",
          "CC " + ref.license.toUpperCase() + " 4.0",
        )
      : "仅限在线查看，版权归原作者";
    source
      .querySelector("div")
      .replaceChildren(
        link(page, ref.original),
        document.createElement("br"),
        link(ref.profile, "发布主页"),
        " · ",
        license,
      );
    if (!preferred) describe(subject, ref);
  }

  if (preferred) {
    // From the library, allow a direct return to a relevant local view.
    choices.hidden = true;
    show(preferred);
    const matches = subjects
      .filter((s) => s.refs.includes(preferred))
      .sort((a, b) => rank(a, preferred) - rank(b, preferred));
    if (!matches.length) return;
    local.hidden = false;
    const select = document.createElement("select");
    select.setAttribute("aria-label", "本地对照模型");
    for (const s of matches)
      select.add(new Option(s.title + (s.fdi ? " · " + s.fdi : ""), s.id));
    const current = () => matches[select.selectedIndex];
    select.onchange = () => describe(current(), preferred);
    select.onchange();
    if (matches.length > 1) local.append(select);
    else if (!matches[0].fdi || preferred.fdi !== matches[0].fdi) {
      const name = document.createElement("span");
      name.textContent = "本地对照 · " + matches[0].title;
      local.append(name);
    }
    for (const cut of [false, true]) {
      const b = document.createElement("button");
      b.textContent = cut ? "看剖面" : "看外形";
      b.onclick = () => compare(current(), cut);
      local.append(b);
    }
    return;
  }

  const items = choicesFor(subject);
  if (items.length > 4 || items.some((i) => i.label.length > 16)) {
    const select = document.createElement("select");
    select.setAttribute("aria-label", "切换教学资料");
    for (const { ref, label } of items) select.add(new Option(label, ref.uid));
    select.onchange = () => show(items[select.selectedIndex].ref);
    choices.append(select);
  } else {
    for (const { ref, label } of items) {
      const b = document.createElement("button");
      b.textContent = label;
      b.dataset.uid = ref.uid;
      b.setAttribute("aria-pressed", ref === items[0].ref);
      b.onclick = () => {
        if (b.getAttribute("aria-pressed") === "true") return;
        for (const other of choices.children)
          other.setAttribute("aria-pressed", other === b);
        show(ref);
      };
      choices.append(b);
    }
  }
  show(items[0].ref);
}

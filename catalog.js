// FDI is the selection key. A two-number record is a shared example, not two specimens.
const digits = (fdi) => fdi.match(/\d\d/g) || [];
export function toothKind(fdi) {
  if (!fdi) return "";
  const n = Number(fdi[1]);
  return n < 3
    ? "切牙"
    : n === 3
      ? "尖牙"
      : n <= 5 && Number(fdi[0]) < 5
        ? "前磨牙"
        : "磨牙";
}
export const authorName = (item) =>
  item.profile?.endsWith("/DundeeDental") ? "邓迪大学牙科学院" : item.author;
const normalize = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s·.\-/]/g, "");
function keywords(item) {
  const { title, fdi, jaw, kind, group } = item;
  const tags = [
    title,
    title.replace(/[左右]/g, ""),
    item.original,
    item.english,
    item.author,
    authorName(item),
    item.file,
    item.fma,
    group,
    jaw,
    kind,
  ];
  if (jaw) tags.push(jaw === "上颌" ? "maxillary upper" : "mandibular lower");
  if (title.includes("中切牙")) tags.push("门牙 正中切牙 大门牙");
  if (kind === "尖牙") tags.push("犬牙 虎牙");
  if (kind === "前磨牙") tags.push("双尖牙 bicuspid");
  if (kind === "磨牙") tags.push("臼齿 大牙");
  if (title.includes("第三磨牙")) tags.push("智齿 wisdom tooth");
  if (group === "髓腔与根管") tags.push("根管 牙髓 髓室 髓腔 endodontic pulp");
  if (group === "颞下颌关节") tags.push("TMJ");
  if (group === "分层示意") tags.push("纵剖面 牙釉质 牙本质 牙髓 牙骨质");
  if (fdi) {
    tags.push(+fdi[0] > 4 ? "乳牙 primary deciduous" : "恒牙 permanent");
    const tooth = title.replace(/^.*?颌[左右]?/, "").split(" · ")[0];
    for (const code of digits(fdi)) {
      const side = "1458".includes(code[0]) ? "右" : "左";
      tags.push(
        code,
        "FDI" + code,
        side + jaw + tooth,
        jaw + side + tooth,
        jaw + tooth,
      );
    }
  }
  return tags.filter(Boolean).map(normalize);
}
// Resources share a subject when they refer to the same tooth. Third molars
// and primary teeth can have online-only entries. Non-dental topics stand alone.
export function buildSubjects(cards, references) {
  const subjects = cards
    .filter((c) => c.file || c.parts)
    .map((card) => ({
      ...card,
      local: card,
      topic: card.file ? "恒牙" : "牙列与印模",
      diagram: card.file
        ? cards.find(
            (d) => !d.file && !d.parts && digits(d.fdi).includes(card.fdi),
          )
        : null,
      refs: [],
    }));
  for (const ref of references) {
    const codes = digits(ref.fdi);
    let matches = subjects.filter((s) => codes.includes(s.fdi));
    if (ref.original === "Permanent Dentition")
      matches = subjects.filter((s) => s.id === "bothArches");
    if (!matches.length) {
      const item = {
        ...ref,
        id: "ref-" + ref.uid,
        topic: ref.group,
        side:
          codes.length === 1
            ? "1458".includes(ref.fdi[0])
              ? "右侧"
              : "左侧"
            : "",
        refs: [],
      };
      subjects.push(item);
      matches = [item];
    }
    for (const subject of matches) subject.refs.push(ref);
  }
  return subjects;
}

export function createCatalog(host, grid, subjects, thumb, choose) {
  const topics = [
    "恒牙",
    "乳牙",
    "牙列与印模",
    "髓腔与根管",
    "形态变异",
    "颌面骨与口腔",
    "颞下颌关节",
    "肌肉",
  ];
  const fields = [
    ["jaw", "上下颌", ["上颌", "下颌"]],
    ["kind", "全部牙类", ["切牙", "尖牙", "前磨牙", "磨牙", "牙列"]],
    ["side", "左右侧", ["左侧", "右侧"]],
    ["access", "全部资源", ["本地模型", "可分层", "联网参考"]],
  ];
  host.innerHTML =
    '<div class="searchRow"><label class="queryBar"><i data-lucide="search"></i><input id="librarySearch" type="search" autocomplete="off" aria-label="搜索模型库" placeholder="搜牙位、名称或专题，如 21、牙髓、TMJ"></label><button class="clearFilters">重置</button></div><div class="facets"></div><div id="types" aria-label="教学专题"></div><div class="resultCount" role="status"></div>';
  const input = host.querySelector("input"),
    counts = host.querySelector(".resultCount");
  const empty = document.createElement("div");
  empty.className = "noModels";
  empty.innerHTML = "没有符合条件的内容 <button>清除筛选</button>";
  grid.after(empty);
  const filters = fields.map(([key, label, values]) => {
    const el = document.createElement("select");
    el.setAttribute("aria-label", label);
    el.dataset.field = key;
    el.add(new Option(label, ""));
    values.forEach((v) => el.add(new Option(v, v)));
    el.onchange = update;
    host.querySelector(".facets").append(el);
    return el;
  });
  let topic = "";
  const tabs = ["", ...topics].map((k) => {
    const b = document.createElement("button");
    b.textContent = k || "全部";
    b.value = k;
    b.onclick = () => {
      topic = k;
      update();
    };
    host.querySelector("#types").append(b);
    return b;
  });
  const records = subjects.map((item) => {
    const button = document.createElement("button");
    button.dataset.id = item.id;
    const image = item.local ? item.id : item.license === "by" ? item.id : null;
    const icon = image
      ? '<img src="' + thumb(image) + '" alt="">'
      : '<i data-lucide="box"></i>';
    const label = item.fdi ? "FDI " + item.fdi : item.topic;
    button.innerHTML =
      icon +
      "<div><b>" +
      item.title +
      "</b><span>" +
      label +
      "</span><em></em></div>";
    grid.append(button);
    const tags = keywords(item).concat(normalize(item.topic));
    const resources = [
      ...(item.local ? [{ kind: "outer", entry: item.local }] : []),
      ...(item.diagram ? [{ kind: "diagram", entry: item.diagram }] : []),
      ...item.refs.map((entry) => ({ kind: "ref", entry })),
    ].map((r) => ({ ...r, tags: keywords(r.entry) }));
    return { item, button, tags, resources };
  });
  function update() {
    const terms = input.value
      .trim()
      .split(/\s+/)
      .map(normalize)
      .filter(Boolean);
    const filter = Object.fromEntries(
      filters.map((el) => [el.dataset.field, el.value]),
    );
    let count = 0;
    for (const { item, button, tags, resources } of records) {
      const list = resources.filter((r) => {
        if (topic && item.topic !== topic && r.entry.group !== topic)
          return false;
        if (
          filter.access &&
          { outer: "本地模型", diagram: "可分层", ref: "联网参考" }[r.kind] !==
            filter.access
        )
          return false;
        return terms.every((q) => {
          if (/^(fdi)?[0-9]{2}$/.test(q))
            return digits(item.fdi).includes(q.slice(-2));
          if (q === "磨牙" || q === "molar") return item.kind === "磨牙";
          if (q.includes("右") || q.includes("左"))
            return tags.some((tag) => tag.includes(q));
          return (
            tags.some((tag) => tag.includes(q)) ||
            r.tags.some((tag) => tag.includes(q))
          );
        });
      });
      const show =
        list.length &&
        ["jaw", "kind", "side"].every(
          (k) => !filter[k] || item[k] === filter[k],
        );
      button.hidden = !show;
      if (show) {
        count++;
        const first = list[0];
        button.querySelector("em").textContent =
          first.kind === "ref"
            ? "联网·" + first.entry.group
            : first.kind === "diagram"
              ? "分层示意"
              : (item.diagram ? "外形·剖面" : "外形") +
                (item.refs.length ? "·参考" : "");
        button.onclick = () => choose(item, first);
      }
    }
    counts.textContent = count + " / " + subjects.length + " 个学习主题";
    empty.hidden = count > 0;
    tabs.forEach((b) =>
      b.setAttribute("aria-pressed", String(topic === b.value)),
    );
  }
  function reset() {
    filters.forEach((el) => (el.value = ""));
    topic = "";
    input.value = "";
    update();
  }
  input.oninput = update;
  host.querySelector(".clearFilters").onclick = empty.querySelector(
    "button",
  ).onclick = reset;
  update();
  return { reset };
}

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
  if (item.parts) tags.push("牙列 剖切 剖面");
  if (item.extras)
    tags.push(...Object.keys(item.extras), ...Object.values(item.extras));
  if (item.topic === "颌骨") {
    tags.push("颌面骨 jaw");
    if (jaw !== "上颌") tags.push("mandible 下颌骨");
    if (jaw !== "下颌") tags.push("maxilla 上颌骨");
  }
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
// Local cards group the surface and diagram for one FDI. Shared references
// remain accessible from each related tooth, but appear once in the online list.
export function buildSubjects(cards, references) {
  return cards
    .filter((c) => c.file || c.parts)
    .map((card) => ({
      ...card,
      local: card,
      topic: card.file ? "恒牙" : card.topic || "全牙列",
      diagram:
        card.file &&
        cards.find(
          (d) => !d.file && !d.parts && digits(d.fdi).includes(card.fdi),
        ),
      refs: references.filter((ref) =>
        card.file
          ? digits(ref.fdi).includes(card.fdi)
          : card.id === "bothArches" && ref.original === "Permanent Dentition",
      ),
    }));
}

export function createCatalog(
  host,
  grid,
  subjects,
  references,
  thumb,
  refresh,
  choose,
) {
  const topics = {
    local: [
      "恒牙",
      "切牙",
      "尖牙",
      "前磨牙",
      "磨牙",
      "全牙列",
      "分区观察",
      "咬合关系",
      "牙龈",
      "颌骨",
      "可分层",
    ],
    online: [
      "恒牙",
      "乳牙",
      "牙列与印模",
      "髓腔与根管",
      "形态变异",
      "颌面骨与口腔",
      "颞下颌关节",
      "肌肉",
    ],
  };
  const fields = [
    ["jaw", "上下颌", ["上颌", "下颌"]],
    ["kind", "全部牙类", ["切牙", "尖牙", "前磨牙", "磨牙", "牙列"]],
    ["side", "左右侧", ["左侧", "右侧"]],
  ];
  host.innerHTML = `
    <div class="sourceSwitch" role="group" aria-label="资源分类">
      <button data-source="local" aria-controls="gallery"><i data-lucide="box"></i>本地模型<small></small></button>
      <button data-source="online" aria-controls="gallery"><i data-lucide="globe"></i>联网参考<small></small></button>
    </div>
    <form class="searchRow" role="search"><label class="queryBar"><i data-lucide="search"></i><input id="librarySearch" type="search" enterkeyhint="search" autocomplete="off" aria-label="搜索模型库" placeholder="搜名称或牙位，如 21"></label><button class="primary" type="submit" id="searchButton">搜索</button><button type="button" class="clearFilters">重置</button></form>
    <div class="facets"></div><div id="types" role="group" aria-label="教学专题"></div>
    <div class="resultCount" role="status"></div>`;
  const input = host.querySelector("input");
  const counts = host.querySelector(".resultCount");
  const switches = host.querySelectorAll("[data-source]");
  const types = host.querySelector("#types");
  const empty = document.createElement("div");
  empty.className = "noModels";
  empty.innerHTML = "<span></span> <button></button>";
  grid.after(empty);
  let source = "local",
    topic = "";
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

  function record(item, subject, options) {
    const button = document.createElement("button");
    button.dataset.id = item.id;
    const image = item.local || item.license === "by";
    button.innerHTML =
      (image ? '<img alt="">' : '<i data-lucide="book-open"></i>') +
      "<div><b>" +
      item.title +
      "</b><span>" +
      (item.fdi ? "FDI " + item.fdi : item.topic) +
      "</span><em></em></div>";
    const tags = keywords(item).concat(normalize(item.topic));
    const resources = options.map((r) => ({ ...r, tags: keywords(r.entry) }));
    return { item, subject, button, tags, resources };
  }
  const lists = {
    local: subjects.map((item) =>
      record(item, item, [
        { kind: "outer", entry: item.local },
        ...(item.diagram ? [{ kind: "diagram", entry: item.diagram }] : []),
      ]),
    ),
    online: references.map((ref) => {
      const related = subjects.filter((s) => s.refs.includes(ref));
      const subject =
        related.length === 1 ? related[0] : { ...ref, refs: [ref] };
      const item = {
        ...ref,
        id: "ref-" + ref.uid,
        topic: ref.group,
        kind: ref.group === "牙列与印模" ? "牙列" : ref.kind,
      };
      return record(item, subject, [{ kind: "ref", entry: ref }]);
    }),
  };

  function setSource(next) {
    source = next;
    if (!topics[source].includes(topic)) topic = "";
    switches.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.source === source)),
    );
    types.replaceChildren(
      ...["", ...topics[source]].map((k) => {
        const b = document.createElement("button");
        b.textContent = k || "全部";
        b.value = k;
        b.onclick = () => {
          topic = k;
          update();
        };
        return b;
      }),
    );
    grid.replaceChildren(...lists[source].map((r) => r.button));
    grid.dataset.source = source;
    update();
    refresh();
  }

  let query = "";
  function update() {
    const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
    const { jaw, kind, side } = Object.fromEntries(
      filters.map((el) => [el.dataset.field, el.value]),
    );
    const totals = { local: 0, online: 0 };
    function match({ item, tags, resources }, category) {
      if ((jaw && jaw !== item.jaw) || (kind && kind !== item.kind)) return;
      let codes = digits(item.fdi);
      if (side) {
        codes = codes.filter(
          (code) => ("1458".includes(code[0]) ? "右侧" : "左侧") === side,
        );
        if (!codes.length && item.side !== side) return;
      }
      // Switching sources retains shared filters, but clears a source-only topic.
      const selected = topics[category].includes(topic) ? topic : "";
      if (
        selected &&
        selected !== "可分层" &&
        item.topic !== selected &&
        item.kind !== selected
      )
        return;
      return resources.find((r) => {
        if (selected === "可分层" && r.kind !== "diagram") return false;
        return terms.every((q) => {
          if (/^(fdi)?[0-9]{2}$/.test(q)) return codes.includes(q.slice(-2));
          if (q === "磨牙" || q === "molar") return item.kind === "磨牙";
          if (q.includes("右") || q.includes("左"))
            return tags.some((t) => t.includes(q));
          return (
            tags.some((t) => t.includes(q)) || r.tags.some((t) => t.includes(q))
          );
        });
      });
    }
    for (const tab of switches) {
      const category = tab.dataset.source;
      for (const rec of lists[category]) {
        const first = match(rec, category);
        if (first) totals[category]++;
        if (category !== source) continue;
        const { button, item, subject } = rec;
        button.hidden = !first;
        if (!first) continue;
        const img = button.querySelector("img");
        if (img && !img.hasAttribute("src")) img.src = thumb(item.id);
        button.querySelector("em").textContent =
          first.kind === "ref"
            ? item.fdi
              ? item.topic
              : authorName(item)
            : first.kind === "diagram"
              ? "分层示意"
              : item.diagram
                ? "外形 · 剖面"
                : "外形 · 剖切";
        button.onclick = () => choose(subject, first);
      }
      tab.querySelector("small").textContent = totals[category];
    }
    counts.textContent =
      source === "local"
        ? totals.local + " 个本地主题 · 选中牙位后可查看关联资料"
        : totals.online + " 份联网参考 · 点击后加载 Sketchfab 播放器";
    empty.hidden = totals[source] > 0;
    if (!empty.hidden) {
      const other = source === "local" ? "online" : "local";
      const action = empty.querySelector("button");
      empty.querySelector("span").textContent = "当前分类没有匹配结果";
      action.textContent = totals[other]
        ? "查看" +
          (other === "online" ? "联网参考" : "本地模型") +
          "（" +
          totals[other] +
          "）"
        : "清除筛选";
      action.onclick = totals[other] ? () => setSource(other) : clear;
    }
    for (const b of types.children)
      b.setAttribute("aria-pressed", String(topic === b.value));
  }
  function clear() {
    filters.forEach((el) => (el.value = ""));
    topic = "";
    query = input.value = "";
    update();
  }
  host.querySelector(".searchRow").onsubmit = (e) => {
    e.preventDefault();
    query = input.value.trim();
    input.blur();
    update();
  };
  host.querySelector(".clearFilters").onclick = clear;
  switches.forEach((b) => (b.onclick = () => setSource(b.dataset.source)));
  setSource("local");
  return {
    setSource,
    reset() {
      clear();
      setSource("local");
    },
  };
}

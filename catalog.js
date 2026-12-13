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
    title.replace(/[左右乳]/g, ""),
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
    const base = tooth.replace("乳", "");
    for (const code of digits(fdi)) {
      const side = "1458".includes(code[0]) ? "右" : "左";
      tags.push(
        code,
        "FDI" + code,
        side + jaw + tooth,
        jaw + side + tooth,
        jaw + base,
        jaw + side + base,
        side + jaw + base,
      );
    }
  }
  return tags.filter(Boolean).map(normalize);
}
export function createCatalog(host, grid, items, isReference, otherLibrary) {
  const prefix = isReference ? "ref" : "library";
  const fields = isReference
    ? [
        ["group", "全部专题", [...new Set(items.map((m) => m.group))]],
        ["jaw", "上下颌", ["上颌", "下颌"]],
        ["kind", "全部牙类", ["切牙", "尖牙", "前磨牙", "磨牙"]],
        ["source", "全部来源", ["邓迪大学牙科学院", "其他作者"]],
      ]
    : [
        ["group", "全部类型", ["数据库外形", "分层示意"]],
        ["jaw", "上下颌", ["上颌", "下颌"]],
        ["side", "左右侧", ["左侧", "右侧"]],
      ];
  host.innerHTML = `<div class="searchRow"><label class="queryBar"><i data-lucide="search"></i><input type="search" id="${prefix}Search" autocomplete="off" aria-label="搜索${isReference ? "拓展模型" : "模型库"}" placeholder="搜索名称、FDI 牙位或英文名"></label><button class="clearFilters" type="button">重置</button></div>
 <div class="facets"></div><div class="listTools"><span class="resultCount" role="status"></span></div>`;
  const cross = document.createElement("button");
  cross.className = "crossLibrary";
  cross.textContent = isReference ? "在模型库中搜索" : "在拓展模型中搜索";
  cross.onclick = () => otherLibrary(input.value.trim());
  host.querySelector(".listTools").prepend(cross);
  const input = host.querySelector("input"),
    facets = host.querySelector(".facets"),
    counts = host.querySelector(".resultCount");
  const empty = document.createElement("div");
  empty.className = "noModels";
  empty.innerHTML = "没有符合条件的模型 <button>清除筛选</button>";
  grid.after(empty);
  const controls = fields.map(([key, label, values]) => {
    const el = document.createElement("select");
    el.setAttribute("aria-label", label);
    el.dataset.field = key;
    el.add(new Option(label, ""));
    values.forEach((value) => el.add(new Option(value, value)));
    el.onchange = update;
    facets.append(el);
    return el;
  });
  let kind = "";
  const buttons = [];
  if (!isReference) {
    const kinds = document.createElement("div");
    kinds.id = "types";
    host.querySelector(".listTools").prepend(kinds);
    for (const k of ["", "切牙", "尖牙", "前磨牙", "磨牙", "牙列"]) {
      const b = document.createElement("button");
      b.textContent = k || "全部";
      b.onclick = () => {
        kind = k;
        update();
      };
      b.value = k;
      kinds.append(b);
      buttons.push(b);
    }
  }
  const records = items.map((item, i) => ({
    item,
    tags: keywords(item),
    button: grid.children[i],
  }));
  function update() {
    const terms = input.value
      .trim()
      .split(/\s+/)
      .map(normalize)
      .filter(Boolean);
    cross.hidden = !terms.length;
    let count = 0;
    for (const { item, tags, button } of records) {
      const show =
        (!kind || item.kind === kind) &&
        controls.every(
          (el) => !el.value || item[el.dataset.field] === el.value,
        ) &&
        terms.every((q) => {
          if (/^(fdi)?[0-9]{2}$/.test(q))
            return digits(item.fdi).includes(q.slice(-2));
          if (q === "磨牙" || q === "molar") return item.kind === "磨牙";
          return tags.some((tag) => tag.includes(q));
        });
      button.hidden = !show;
      if (show) count++;
    }
    counts.textContent = count + " / " + items.length + " 项";
    empty.hidden = count > 0;
    buttons.forEach((b) =>
      b.setAttribute("aria-pressed", String(kind === b.value)),
    );
  }
  function reset() {
    controls.forEach((el) => (el.value = ""));
    kind = "";
    input.value = "";
    update();
  }
  input.oninput = update;
  host.querySelector(".clearFilters").onclick = empty.querySelector(
    "button",
  ).onclick = reset;
  update();
  return {
    reset,
    search(value) {
      reset();
      input.value = value;
      update();
    },
  };
}

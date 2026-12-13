// Rebuild the teacher-facing index from the same resolver used by the application.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { lesson } from "../teaching.js";
import assert from "node:assert/strict";
import { buildSubjects, authorName, isAcademic, scope } from "../catalog.js";
const read = (file) =>
  JSON.parse(readFileSync(new URL("../" + file, import.meta.url)));
const references = read("references.json");
const diagrams = read("diagrams.json").map(([id, title, english, fdi]) => ({
  id,
  title,
  english,
  fdi,
  jaw: title.slice(0, 2),
}));
assert.equal(
  new Set(references.map(lesson)).size,
  references.length,
  "重复的观察要点",
);
const cards = [...read("atlas.json"), ...diagrams];
const subjects = buildSubjects(cards, references);
const allCodes = Array.from({ length: 8 }, (_, q) =>
  Array.from({ length: q < 4 ? 8 : 5 }, (_, n) => String(10 * (q + 1) + n + 1)),
).flat();
assert.deepEqual(
  subjects.filter((s) => s.fdi).map((s) => s.fdi),
  allCodes,
);
assert.deepEqual(diagrams.flatMap((d) => d.fdi.split(" / ")).sort(), allCodes);
assert.equal(new Set(subjects.map((s) => s.id)).size, subjects.length);
assert.equal(new Set(references.map((r) => r.uid)).size, references.length);
for (const c of cards) {
  for (const file of ["models/" + c.id + ".glb", c.id + ".webp"])
    assert(existsSync(new URL("../public/" + file, import.meta.url)), file);
  for (const f of c.parts || []) assert(allCodes.includes(f));
  for (const key of c.highlight || []) assert(c.extras[key]);
}
for (const r of references) {
  assert(/^[0-9a-f]{32}$/.test(r.uid));
  assert(
    subjects.some((s) => s.refs.includes(r)),
    r.title,
  );
  for (const id of r.related || [])
    assert(
      subjects.some((s) => s.id === id),
      id,
    );
  for (const f of r.fdi.match(/\d\d/g) || []) assert(allCodes.includes(f));
  if (r.license === "by" && !r.mirror)
    assert(
      existsSync(new URL("../public/ref-" + r.uid + ".webp", import.meta.url)),
    );
}
const academy = references.filter(isAcademic).length;
const count = subjects.filter(
  (s) => s.fdi && s.academic.some((r) => r.fdi === s.fdi),
).length;
let out = `# 牙位、模型与资料对照表

用 \`node tools/coverage.mjs\` 从当前目录数据重新生成。点击主题进入课堂，点击资料打开原作。

共 ${subjects.length} 个本地主题，${references.length} 份联网作品中有 ${academy} 份由院校账号发布。52 个牙位中，${count} 个有院校账号明确对应单一 FDI 的作品。其余请看每条资料的适用范围。资料在不同主题间可以复用。

单牙剖面为左右共享的教学示意。组合剖切只截断网格。区域对照有助于定位邻近结构，外站展示的组织未必包含在本地模型中。镜像作品不计为独立标本。

| 本地主题 | 外形与剖面 | 院校发布 | 其他来源 |
| --- | --- | --- | --- |
`;
for (const s of subjects) {
  assert(s.local && (s.parts?.length || s.diagram) && s.academic.length, s.id);
  if (s.fdi) {
    const other = subjects.find((o) => o.fdi === s.opposite);
    assert(
      other &&
        other.opposite === s.fdi &&
        other !== s &&
        other.diagram === s.diagram,
      s.id,
    );
  }
  assert.equal(new Set(s.refs).size, s.refs.length);
  for (const r of s.refs) assert.notEqual(lesson(s), lesson(r), s.title);
  const list = (rs) =>
    rs
      .map(
        (r) =>
          `[${r.title}](https://sketchfab.com/models/${r.uid}) · ${authorName(r)}（${scope(s, r)}）`,
      )
      .join("<br>") || "—";
  const type = s.parts
    ? "数据库组合与几何剖切"
    : s.schematic
      ? "教学外形与分层示意"
      : "数据库外形与分层示意";
  out += `| [${s.fdi} ${s.title}](https://dentistry-atlas.pages.dev/#tooth=${s.id}) | ${type} | ${list(s.academic)} | ${list(s.refs.filter((r) => !isAcademic(r)))} |\n`;
}
writeFileSync(new URL("../COVERAGE.md", import.meta.url), out);
console.log(out.split("\n")[4]);

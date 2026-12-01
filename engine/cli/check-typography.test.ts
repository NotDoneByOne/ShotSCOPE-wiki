import test, { describe, before, after } from "node:test"
import assert from "node:assert"
import { spawnSync } from "node:child_process"
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"

const N = " "
const script = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "check-typography.ts")
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
let tmp: string

function run(dir: string, extra: string[] = []) {
  return spawnSync("npx", ["tsx", script, "--dir", dir, ...extra], {
    cwd: root,
    encoding: "utf8",
  })
}

function site(name: string, files: Record<string, string>) {
  const dir = path.join(tmp, name)
  for (const [rel, content] of Object.entries(files)) {
    const f = path.join(dir, rel)
    mkdirSync(path.dirname(f), { recursive: true })
    writeFileSync(f, content)
  }
  return dir
}

describe("check-typography", () => {
  before(() => {
    tmp = mkdtempSync(path.join(tmpdir(), "typo-"))
  })
  after(() => rmSync(tmp, { recursive: true, force: true }))

  test("AC6 плохой html — код 1 и имя файла в выводе", () => {
    const dir = site("bad", { "sub/bad-page.html": "<p>Цель в мишени</p>" })
    const r = run(dir)
    assert.strictEqual(r.status, 1, r.stdout + r.stderr)
    assert.ok(r.stdout.includes("bad-page.html"), r.stdout)
  })

  test("AC6 хороший html — код 0", () => {
    const dir = site("good", { "good.html": `<p>Цель в${N}мишени и${N}на${N}стенде</p>` })
    const r = run(dir)
    assert.strictEqual(r.status, 0, r.stdout + r.stderr)
  })

  test("AC7 маркер без флага — код 0", () => {
    const dir = site("marker-off", { "m.html": "<p>Дата {{publish-date}}</p>" })
    const r = run(dir)
    assert.strictEqual(r.status, 0, r.stdout + r.stderr)
  })

  test("AC7 маркер с --forbid-publish-marker — код 1", () => {
    const dir = site("marker-on", { "m.html": "<p>Дата {{publish-date}}</p>" })
    const r = run(dir, ["--forbid-publish-marker"])
    assert.strictEqual(r.status, 1, r.stdout + r.stderr)
    assert.ok(r.stdout.includes("m.html"), r.stdout)
  })
})

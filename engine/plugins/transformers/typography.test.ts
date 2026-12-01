import test, { describe } from "node:test"
import assert from "node:assert"
import { fromHtml } from "hast-util-from-html"
import { toHtml } from "hast-util-to-html"
import { Typography } from "./typography"
import { Description } from "./description"
import { checkHtml } from "../../util/typography"

const N = " "

async function run(html: string, frontmatter: Record<string, unknown> = {}, toc?: unknown) {
  const tree = fromHtml(html, { fragment: true })
  const file = { data: { frontmatter, toc } } as any
  const plugins = Typography().htmlPlugins!({} as any)
  for (const p of plugins) {
    const factory = (Array.isArray(p) ? p[0] : p) as () => (t: any, f: any) => unknown
    await factory()(tree, file)
  }
  return { html: toHtml(tree, { characterReferences: { useNamedReferences: false } }), file }
}

describe("Typography plugin", () => {
  test("AC1 текстовый узел получает NBSP", async () => {
    const { html } = await run("<p>Цель в мишени</p>")
    assert.ok(html.includes(`в${N}мишени`), html)
  })

  test("AC1 слово перед inline-элементом получает NBSP", async () => {
    const { html } = await run("<p>Откройте в <strong>Мои записи</strong></p>")
    assert.ok(html.includes(`в${N}<strong>`), html)
  })

  test("AC3 code не трогается", async () => {
    const { html } = await run("<p><code>цель в мишени</code></p>")
    assert.ok(html.includes("<code>цель в мишени</code>"), html)
  })

  test("AC3 pre не трогается", async () => {
    const { html } = await run("<pre>цель в мишени</pre>")
    assert.ok(html.includes("цель в мишени"), html)
  })

  test("AC3 kbd не трогается", async () => {
    const { html } = await run("<p><kbd>to in</kbd></p>")
    assert.ok(html.includes("<kbd>to in</kbd>"), html)
  })

  test("AC3 .katex не трогается", async () => {
    const { html } = await run('<p><span class="katex">a in b</span></p>')
    assert.ok(html.includes("a in b"), html)
  })

  test("AC3 атрибуты не трогаются", async () => {
    const { html } = await run('<p><a href="/x/в мишени" title="в мишени">ссылка в тексте</a></p>')
    assert.ok(html.includes('href="/x/в мишени"'), html)
    assert.ok(html.includes('title="в мишени"'), html)
    assert.ok(html.includes(`в${N}тексте`), html)
  })

  test("AC4 frontmatter title", async () => {
    const { file } = await run("<p>x</p>", { title: "Цель в мишени" })
    assert.strictEqual(file.data.frontmatter.title, `Цель в${N}мишени`)
  })

  test("AC4 frontmatter description", async () => {
    const { file } = await run("<p>x</p>", { description: "Он же — в мишени" })
    assert.strictEqual(file.data.frontmatter.description, `Он${N}же${N}— в${N}мишени`)
  })
})

describe("Typography plugin границы узлов", () => {
  const src = "<p>Rights holder <strong>makes no</strong> express</p>"

  test("AC1 пробел после закрывающего inline-элемента становится NBSP", async () => {
    const { html } = await run(src)
    assert.ok(html.includes(`no</strong>${N}express`), html)
  })

  test("AC1 однословный inline-элемент с предлогом", async () => {
    const { html } = await run("<p><em>в</em> мишени</p>")
    assert.ok(html.includes(`<em>в</em>${N}мишени`), html)
  })

  test("AC1 между блоками NBSP не переносится", async () => {
    const { html } = await run("<p>в</p><p>мишени</p>")
    assert.strictEqual(html, "<p>в</p><p>мишени</p>")
  })

  test("AC6 исходный html на стыке узлов — 1 нарушение hanging", () => {
    const v = checkHtml(src, { forbidPublishMarker: false })
    assert.strictEqual(v.length, 1)
    assert.strictEqual(v[0].kind, "hanging")
  })

  test("AC6 после плагина нарушений нет", async () => {
    const { html } = await run(src)
    assert.deepStrictEqual(checkHtml(html, { forbidPublishMarker: false }), [])
  })

  test("AC4 toc text получает NBSP, slug не меняется", async () => {
    const { file } = await run("<p>x</p>", {}, [{ depth: 1, text: "Цель в мишени", slug: "x" }])
    assert.strictEqual(file.data.toc[0].text, `Цель в${N}мишени`)
    assert.strictEqual(file.data.toc[0].slug, "x")
  })

  test("AC4 автоописание сохраняет NBSP", async () => {
    const tree = fromHtml(`<p>Цель в${N}мишени.</p>`, { fragment: true })
    const file = { data: { frontmatter: {} } } as any
    for (const p of Description().htmlPlugins!({} as any)) {
      const factory = (Array.isArray(p) ? p[0] : p) as () => (t: any, f: any) => unknown
      await factory()(tree, file)
    }
    assert.ok(file.data.description.includes(`в${N}мишени`), file.data.description)
  })
})

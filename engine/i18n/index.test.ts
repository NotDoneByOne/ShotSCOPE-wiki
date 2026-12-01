import test, { describe } from "node:test"
import assert from "node:assert"
import { i18n } from "./index"

const N = " "

describe("i18n typography", () => {
  test("AC4 строка перевода содержит NBSP после короткого слова", () => {
    const t = i18n("ru-RU")
    assert.strictEqual(t.components.transcludes.linkToOriginal, `Ссылка на${N}оригинал`)
  })

  test("AC4 функция перевода возвращает текст с NBSP", () => {
    const t = i18n("ru-RU")
    assert.strictEqual(
      t.components.transcludes.transcludeOf({ targetSlug: "page" } as any),
      `Переход из${N}page`,
    )
  })

  test("AC4 повторный вызов возвращает тот же объект", () => {
    assert.strictEqual(i18n("ru-RU"), i18n("ru-RU"))
  })
})

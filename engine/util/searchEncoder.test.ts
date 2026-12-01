import test, { describe } from "node:test"
import assert from "node:assert"
import { encode } from "./searchEncoder"

describe("searchEncoder", () => {
  test("AC4 NBSP разделяет токены", () => {
    assert.deepStrictEqual(encode("в приложении"), ["в", "приложении"])
  })

  test("AC4 U+202F разделяет токены", () => {
    assert.ok(encode("в приложении").includes("приложении"))
  })

  test("AC4 U+2009 разделяет токены", () => {
    assert.ok(encode("в приложении").includes("приложении"))
  })

  test("AC4 обычные пробелы и табы как раньше", () => {
    assert.deepStrictEqual(encode("hello\tworld\ntest"), ["hello", "world", "test"])
    assert.deepStrictEqual(encode("hello   world"), ["hello", "world"])
  })

  test("AC4 регистр приводится к нижнему", () => {
    assert.deepStrictEqual(encode("Hello WORLD Test"), ["hello", "world", "test"])
  })

  test("AC4 CJK по символу", () => {
    assert.deepStrictEqual(encode("你好世界"), ["你", "好", "世", "界"])
    assert.deepStrictEqual(encode("日本語"), ["日", "本", "語"])
  })

  test("AC4 смесь CJK и латиницы", () => {
    assert.deepStrictEqual(encode("hello 世界"), ["hello", "世", "界"])
  })
})

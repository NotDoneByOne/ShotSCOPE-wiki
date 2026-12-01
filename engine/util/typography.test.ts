import test, { describe } from "node:test"
import assert from "node:assert"
import { typograph, checkHtml } from "./typography"

const N = " "
const ruWords = "а в и к о с у я во ко со об на по за до от из не ни но да".split(" ")
const enWords = "a an the I of to in on at by or and as is it if no so up".split(" ")

describe("typography", () => {
  test("AC1 пример из задания", () => {
    assert.strictEqual(typograph("Цель в мишени и на стенде"), `Цель в${N}мишени и${N}на${N}стенде`)
  })

  for (const w of ruWords) {
    test(`AC1 ru предлог «${w}» получает NBSP`, () => {
      assert.strictEqual(typograph(`текст ${w} слово`), `текст ${w}${N}слово`)
    })
  }

  for (const w of enWords) {
    test(`AC1 en слово «${w}» получает NBSP`, () => {
      assert.strictEqual(typograph(`text ${w} word`), `text ${w}${N}word`)
    })
  }

  test("AC1 без учёта регистра ru", () => {
    assert.strictEqual(typograph("В доме"), `В${N}доме`)
  })

  test("AC1 без учёта регистра en", () => {
    assert.strictEqual(typograph("The app"), `The${N}app`)
  })

  test("AC1 слово в начале строки", () => {
    assert.strictEqual(typograph("на столе"), `на${N}столе`)
  })

  test("AC1 слово после перевода строки", () => {
    assert.strictEqual(typograph("раз\nв доме"), `раз\nв${N}доме`)
  })

  test("AC1 слово внутри другого слова ru не трогается", () => {
    assert.strictEqual(typograph("мода дом"), "мода дом")
  })

  test("AC1 слово внутри другого слова ru (сон) не трогается", () => {
    assert.strictEqual(typograph("сон длинный"), "сон длинный")
  })

  test("AC1 слово внутри другого слова en (avocado) не трогается", () => {
    assert.strictEqual(typograph("avocado toast"), "avocado toast")
  })

  test("AC1 слово внутри другого слова en (Ivan) не трогается", () => {
    assert.strictEqual(typograph("Ivan came"), "Ivan came")
  })

  test("AC2 «же» получает NBSP перед собой", () => {
    assert.strictEqual(typograph("Он же пришёл"), `Он${N}же пришёл`)
  })

  test("AC2 «ли» получает NBSP перед собой", () => {
    assert.strictEqual(typograph("Знаешь ли ты"), `Знаешь${N}ли ты`)
  })

  test("AC2 «бы» получает NBSP перед собой", () => {
    assert.strictEqual(typograph("Сделал бы сам"), `Сделал${N}бы сам`)
  })

  test("AC2 NBSP перед длинным тире", () => {
    assert.strictEqual(typograph("ShotSCOPE — дневник"), `ShotSCOPE${N}— дневник`)
  })

  test("AC2 NBSP перед коротким тире", () => {
    assert.strictEqual(typograph("ShotSCOPE – дневник"), `ShotSCOPE${N}– дневник`)
  })

  test("AC2 число и единица ru", () => {
    assert.strictEqual(typograph("до 10 м от цели"), `до${N}10${N}м от${N}цели`)
  })

  test("AC2 число и единица en", () => {
    assert.strictEqual(typograph("range 50 m max"), `range 50${N}m max`)
  })

  test("AC2 год и «г.»", () => {
    assert.strictEqual(typograph("Версия 2026 г. вышла"), `Версия 2026${N}г. вышла`)
  })

  test("AC2 знак номера", () => {
    assert.strictEqual(typograph("Пункт № 5"), `Пункт №${N}5`)
  })

  test("AC2 знак параграфа", () => {
    assert.strictEqual(typograph("Раздел § 3"), `Раздел §${N}3`)
  })

  test("AC2 инициалы", () => {
    assert.strictEqual(typograph("А. С. Пушкин"), `А.${N}С.${N}Пушкин`)
  })

  test("AC3 существующий NBSP сохраняется", () => {
    assert.strictEqual(typograph(`цель в${N}мишени`), `цель в${N}мишени`)
  })

  test("AC3 идемпотентность", () => {
    const x = "Цель в мишени и на стенде. Он же — 10 м, № 5, А. С. Пушкин. The app is up."
    assert.strictEqual(typograph(typograph(x)), typograph(x))
  })
})

describe("checkHtml", () => {
  const off = { forbidPublishMarker: false }

  test("AC6 короткое слово перед обычным пробелом", () => {
    const v = checkHtml("<p>Цель в мишени</p>", off)
    assert.strictEqual(v.length, 1)
    assert.strictEqual(v[0].kind, "hanging")
  })

  test("AC6 короткое слово en перед обычным пробелом", () => {
    const v = checkHtml("<p>Open the app</p>", off)
    assert.ok(v.some((x) => x.kind === "hanging"))
  })

  test("AC6 короткое слово перед переводом строки", () => {
    const v = checkHtml("<p>Цель в\nмишени</p>", off)
    assert.ok(v.some((x) => x.kind === "hanging"))
  })

  test("AC6 слово внутри другого слова не нарушение", () => {
    assert.deepStrictEqual(checkHtml("<p>мода дом</p>", off), [])
  })

  test("AC6 в code не находит", () => {
    assert.deepStrictEqual(checkHtml("<p><code>цель в мишени</code></p>", off), [])
  })

  test("AC6 в pre не находит", () => {
    assert.deepStrictEqual(checkHtml("<pre>цель в мишени</pre>", off), [])
  })

  test("AC6 в kbd не находит", () => {
    assert.deepStrictEqual(checkHtml("<p><kbd>to in</kbd></p>", off), [])
  })

  test("AC6 в script и style не находит", () => {
    assert.deepStrictEqual(
      checkHtml(
        "<script>var a = 'в мишени'</script><style>.a { content: 'в мишени' }</style>",
        off,
      ),
      [],
    )
  })

  test("AC6 в .katex не находит", () => {
    assert.deepStrictEqual(checkHtml('<p><span class="katex">a in b</span></p>', off), [])
  })

  test("AC6 после typograph пусто", () => {
    const html = `<p>${typograph("Цель в мишени и на стенде. Open the app.")}</p>`
    assert.deepStrictEqual(checkHtml(html, off), [])
  })
})

describe("checkHtml маркер публикации", () => {
  test("AC7 {{publish-date}} при forbid=true — marker", () => {
    const v = checkHtml("<p>Дата {{publish-date}}</p>", { forbidPublishMarker: true })
    assert.ok(v.some((x) => x.kind === "marker"))
  })

  test("AC7 {{publish-date:dd.mm.yyyy}} при forbid=true — marker", () => {
    const v = checkHtml("<p>Дата {{publish-date:dd.mm.yyyy}}</p>", { forbidPublishMarker: true })
    assert.ok(v.some((x) => x.kind === "marker"))
  })

  test("AC7 при forbid=false не нарушение", () => {
    const v = checkHtml("<p>Дата {{publish-date}}</p>", { forbidPublishMarker: false })
    assert.deepStrictEqual(
      v.filter((x) => x.kind === "marker"),
      [],
    )
  })

  test("AC7 при forbid=true без маркера нет marker", () => {
    const v = checkHtml("<p>Дата сегодня</p>", { forbidPublishMarker: true })
    assert.deepStrictEqual(
      v.filter((x) => x.kind === "marker"),
      [],
    )
  })
})

describe("checkHtml несколько нарушений и границы", () => {
  const off = { forbidPublishMarker: false }

  test("AC6 каждое нарушение находится отдельно", () => {
    const v = checkHtml("<p>в лесе и поле на опушке</p>", off)
    assert.strictEqual(v.filter((x) => x.kind === "hanging").length, 3)
  })

  test("AC6 слово перед закрывающим inline-элементом на стыке узлов", () => {
    const v = checkHtml("<p>Rights holder <strong>makes no</strong> express</p>", off)
    assert.strictEqual(v.length, 1)
    assert.strictEqual(v[0].kind, "hanging")
  })
})

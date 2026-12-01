import { fromHtml } from "hast-util-from-html"
import type { Element, Nodes, Root, Text } from "hast"

export interface Violation {
  kind: "hanging" | "marker"
  context: string
}

export interface CheckOptions {
  forbidPublishMarker: boolean
}

const NBSP = " "
const SPACE = "[ \\t\\r\\n]+"
const NOT_WORD = "(?<![\\p{L}\\p{N}_])"

const shortWords = [
  ..."а в и к о с у я".split(" "),
  ..."во ко со об на по за до от из не ни но да".split(" "),
  ..."a an the I of to in on at by or and as is it if no so up".split(" "),
].join("|")

const hangingWord = new RegExp(`${NOT_WORD}(?:${shortWords})(?=${SPACE})`, "giu")
const wordThenSpace = new RegExp(`(${NOT_WORD}(?:${shortWords}))${SPACE}`, "giu")
const particle = new RegExp(`${SPACE}(?=(?:же|ли|бы)(?![\\p{L}\\p{N}_]))`, "giu")
const beforeDash = new RegExp(`${SPACE}(?=[—–])`, "g")
const numberUnit = new RegExp(`(\\d)${SPACE}(?=\\p{L})`, "gu")
const signSpace = new RegExp(`([№§])${SPACE}`, "g")
const initials = new RegExp(`(${NOT_WORD}\\p{Lu}\\.)${SPACE}(?=\\p{Lu})`, "gu")

const publishMarker = /\{\{\s*publish-date[^}]*\}\}/

const skippedTags = new Set(["code", "pre", "kbd", "script", "style"])

/** Ставит неразрывные пробелы по правилам ru и en типографики. */
export function typograph(text: string): string {
  let result = text
  for (let previous = ""; previous !== result; ) {
    previous = result
    result = result.replace(wordThenSpace, `$1${NBSP}`)
  }
  return result
    .replace(particle, NBSP)
    .replace(beforeDash, NBSP)
    .replace(numberUnit, `$1${NBSP}`)
    .replace(signSpace, `$1${NBSP}`)
    .replace(initials, `$1${NBSP}`)
}

/** Говорит, что поддерево не подлежит типографике. */
export function isSkipped(node: Nodes): boolean {
  if (node.type !== "element") return false
  if (skippedTags.has(node.tagName)) return true
  const className = node.properties?.className
  const classes = Array.isArray(className) ? className : String(className ?? "").split(" ")
  return classes.includes("katex")
}

const blockTags = new Set(
  "html head body title main section article header footer nav aside div p ul ol li dl dt dd table thead tbody tfoot tr td th caption blockquote figure figcaption details summary form hr br h1 h2 h3 h4 h5 h6 pre".split(
    " ",
  ),
)

export interface TextEntry {
  node: Text
  inlineNext: boolean
}

/** Собирает текстовые узлы блоков по порядку, через границы inline-элементов. */
export function collectTextGroups(root: Root | Element): TextEntry[][] {
  const groups: TextEntry[][] = []
  let current: TextEntry[] = []
  const flush = () => {
    if (current.length > 0) groups.push(current)
    current = []
  }

  const walk = (parent: Root | Element) => {
    parent.children.forEach((child, index) => {
      if (isSkipped(child)) return flush()
      if (child.type === "text") {
        const next = parent.children[index + 1]
        current.push({
          node: child,
          inlineNext: next?.type === "element" && next.tagName !== "br",
        })
      } else if (child.type === "element") {
        const isBlock = blockTags.has(child.tagName)
        if (isBlock) flush()
        walk(child)
        if (isBlock) flush()
      }
    })
  }

  walk(root)
  flush()
  return groups
}

const endsWithShortWord = new RegExp(`${NOT_WORD}(?:${shortWords})$`, "iu")
const leadingSpace = /^[ \t\r\n]+/

/** Типографит значения узлов одного блока, включая стык соседних узлов. */
export function typographGroup(entries: { value: string; inlineNext: boolean }[]): string[] {
  const result = entries.map(({ value, inlineNext }, index) => {
    const keepTail = inlineNext || index < entries.length - 1
    const tail = keepTail ? "" : (/[ \t\r\n]+$/.exec(value)?.[0] ?? "")
    return typograph(value.slice(0, value.length - tail.length)) + tail
  })
  for (let i = 1; i < result.length; i++) {
    if (endsWithShortWord.test(result[i - 1])) result[i] = result[i].replace(leadingSpace, NBSP)
  }
  return result
}

const visible = (text: string) =>
  text.replace(/\s/gu, (c) => (c === NBSP ? "·" : c === " " ? "␠" : "↵"))

/** Находит все висячие короткие слова в блоке, включая стык узлов. */
export function findHangingInGroup(entries: { value: string; inlineNext: boolean }[]): string[] {
  const found: string[] = []
  entries.forEach(({ value, inlineNext }, index) => {
    const keepTail = inlineNext || index < entries.length - 1
    const body = keepTail ? value : value.replace(/[ \t\r\n]+$/, "")
    for (const match of body.matchAll(hangingWord)) {
      const from = Math.max(0, match.index - 20)
      found.push(`…${visible(body.slice(from, match.index + match[0].length + 20))}…`)
    }
    const next = entries[index + 1]
    if (next && endsWithShortWord.test(value) && leadingSpace.test(next.value)) {
      found.push(`…${visible(value.slice(-20))}|${visible(next.value.slice(0, 20))}…`)
    }
  })
  return found
}

/** Проверяет собранный HTML: висячие слова и маркер даты публикации. */
export function checkHtml(html: string, options: CheckOptions): Violation[] {
  const violations: Violation[] = []

  const root = fromHtml(html)

  for (const group of collectTextGroups(root)) {
    const entries = group.map(({ node, inlineNext }) => ({ value: node.value, inlineNext }))
    for (const context of findHangingInGroup(entries)) violations.push({ kind: "hanging", context })
  }

  const scan = (node: Root | Element) => {
    for (const child of node.children) {
      if (isSkipped(child)) continue
      if (child.type === "text") {
        if (options.forbidPublishMarker && publishMarker.test(child.value)) {
          violations.push({ kind: "marker", context: child.value.trim().slice(0, 80) })
        }
      } else if (child.type === "element") {
        if (options.forbidPublishMarker) {
          for (const value of Object.values(child.properties ?? {})) {
            if (typeof value === "string" && publishMarker.test(value)) {
              violations.push({ kind: "marker", context: value.slice(0, 80) })
            }
          }
        }
        scan(child)
      }
    }
  }

  scan(root)
  return violations
}

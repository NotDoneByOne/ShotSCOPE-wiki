import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import { checkHtml } from "../util/typography"

const args = process.argv.slice(2)
const dirIndex = args.indexOf("--dir")
const dir = dirIndex >= 0 ? args[dirIndex + 1] : "public"
const forbidPublishMarker = args.includes("--forbid-publish-marker")

const htmlFiles = (readdirSync(dir, { recursive: true }) as string[])
  .filter((file) => file.endsWith(".html"))
  .sort()

let count = 0
for (const file of htmlFiles) {
  const violations = checkHtml(readFileSync(path.join(dir, file), "utf8"), { forbidPublishMarker })
  for (const violation of violations) {
    console.log(`${path.join(dir, file)}: [${violation.kind}] ${violation.context}`)
  }
  count += violations.length
}

console.log(`Проверено страниц: ${htmlFiles.length}, нарушений: ${count}`)
process.exit(count > 0 ? 1 : 0)

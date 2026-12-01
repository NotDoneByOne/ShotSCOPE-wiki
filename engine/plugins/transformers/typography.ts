import { Root as HTMLRoot } from "hast"
import { WikiTransformerPlugin } from "../types"
import { collectTextGroups, typograph, typographGroup } from "../../util/typography"

export const Typography: WikiTransformerPlugin = () => {
  return {
    name: "Typography",
    htmlPlugins() {
      return [
        () => {
          return async (tree: HTMLRoot, file) => {
            for (const group of collectTextGroups(tree)) {
              const values = typographGroup(
                group.map(({ node, inlineNext }) => ({ value: node.value, inlineNext })),
              )
              group.forEach(({ node }, i) => (node.value = values[i]))
            }

            const frontmatter = file.data.frontmatter
            if (frontmatter) {
              if (typeof frontmatter.title === "string") {
                frontmatter.title = typograph(frontmatter.title)
              }
              if (typeof frontmatter.description === "string") {
                frontmatter.description = typograph(frontmatter.description)
              }
            }
            file.data.toc = file.data.toc?.map((entry) => ({
              ...entry,
              text: typograph(entry.text),
            }))
          }
        },
      ]
    },
  }
}

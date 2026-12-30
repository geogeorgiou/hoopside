import { definePlugin, defineRule } from 'vite-plus/lint/plugins'
import type { Comment, Ranged } from 'vite-plus/lint/plugins'

const DOCUMENTED = [
  'ClassDeclaration',
  'ExportAllDeclaration',
  'ExportDefaultDeclaration',
  'ExportNamedDeclaration',
  'FunctionDeclaration',
  'VariableDeclaration',
  'TSDeclareFunction',
  'TSEnumDeclaration',
  'TSInterfaceDeclaration',
  'TSModuleDeclaration',
  'TSTypeAliasDeclaration',

  'AccessorProperty',
  'MethodDefinition',
  'PropertyDefinition',
  'TSAbstractAccessorProperty',
  'TSAbstractMethodDefinition',
  'TSAbstractPropertyDefinition',

  'Property',
  'TSCallSignatureDeclaration',
  'TSConstructSignatureDeclaration',
  'TSEnumMember',
  'TSIndexSignature',
  'TSMethodSignature',
  'TSPropertySignature',
]

const DISABLES_LINT = /^\s*(?:oxlint|eslint)-disable/

const isJsDoc = ({ type, value }: Comment) =>
  type === 'Block' && value.startsWith('*')

/**
 * Bans every comment except JSDoc that sits directly above the declaration,
 * class member or property it documents. A comment that disables lint would
 * silence this rule's own report, so it throws instead.
 */
export const noComments = defineRule({
  meta: {
    type: 'suggestion',
    messages: {
      comment:
        'No comments. Say it in a name, in JSDoc above a declaration, or in docs/constraints.md.',
      misplaced:
        'JSDoc goes directly above the declaration, class member or property it documents.',
    },
  },
  create(context) {
    const { sourceCode } = context
    const documented = new Set<number>()
    const collect = (node: Ranged) => {
      documented.add(node.range[0])
    }

    return {
      ...Object.fromEntries(DOCUMENTED.map((type) => [type, collect])),
      'Program:exit'() {
        for (const comment of sourceCode.getAllComments()) {
          if (comment.type === 'Shebang') continue
          if (DISABLES_LINT.test(comment.value)) {
            throw new Error(
              `Line ${comment.loc.start.line} disables lint. Turn the rule off in an override in vite.config.ts instead.`,
            )
          }
          if (!isJsDoc(comment)) {
            context.report({ loc: comment.loc, messageId: 'comment' })
            continue
          }
          const next = sourceCode.getTokenAfter(comment, {
            includeComments: true,
          })
          if (!next || !documented.has(next.range[0])) {
            context.report({ loc: comment.loc, messageId: 'misplaced' })
          }
        }
      },
    }
  },
})

export default definePlugin({
  meta: { name: 'hoopside' },
  rules: { 'no-comments': noComments },
})

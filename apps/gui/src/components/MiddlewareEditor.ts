import { div, h1, p, button, input, label, span } from '@elitjs/el'
import { computed, createState, reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { MiddlewareDefinition } from '../types'

export interface MiddlewareEditorProps {
  definition: State<MiddlewareDefinition | null>
  onSave: (definition: MiddlewareDefinition) => Promise<MiddlewareDefinition | null>
  onDelete: (name: string) => void | Promise<void>
  onMountInlineEditor: (container: HTMLElement, name: string, content: string, onChange: (content: string) => void) => void
  onUnmountInlineEditor: () => void
  onGetInlineValue: () => string
  onDisposeInlineModel: (name: string) => void
}

function clone(def: MiddlewareDefinition): MiddlewareDefinition {
  return JSON.parse(JSON.stringify(def))
}

export function MiddlewareEditor({
  definition,
  onSave,
  onDelete,
  onMountInlineEditor,
  onUnmountInlineEditor,
  onGetInlineValue,
  onDisposeInlineModel
}: MiddlewareEditorProps) {
  const draft = createState<MiddlewareDefinition | null>(definition.value ? clone(definition.value) : null)
  const saving = createState(false)
  const errorText = createState('')

  // Sync draft when the loaded definition changes
  definition.subscribe((next) => {
    onUnmountInlineEditor()
    draft.value = next ? clone(next) : null
    errorText.value = ''
    clearDirty()
  })

  const isDirty = (): boolean => {
    const d = draft.value
    const orig = definition.value
    if (!d || !orig) return false
    return JSON.stringify(d) !== JSON.stringify({
      ...orig,
      code: d.code
    })
  }

  const dirtyFlag = createState(isDirty())
  const saveState = computed([dirtyFlag, saving], (dirty, isSaving) => ({ dirty, isSaving }))

  const markDirty = () => { dirtyFlag.value = true }
  const clearDirty = () => { dirtyFlag.value = false }

  const updateDescription = (value: string) => {
    if (!draft.value) return
    draft.value = { ...draft.value, description: value }
    markDirty()
  }

  // Monaco onChange only marks dirty — actual value is read from the editor at save time
  // to avoid a draft update → reactive re-render → editor remount loop on every keystroke.
  const handleInlineEditorChange = () => {
    markDirty()
  }

  const inlineContainerRef = (el: HTMLElement | SVGElement | null) => {
    if (!(el instanceof HTMLElement)) return
    const d = draft.value
    if (!d) return
    setTimeout(() => {
      onMountInlineEditor(el, d.name, d.code, handleInlineEditorChange)
    }, 0)
  }

  const handleSave = async () => {
    const d = draft.value
    if (!d) return
    saving.value = true
    errorText.value = ''

    const next: MiddlewareDefinition = {
      ...d,
      code: onGetInlineValue()
    }

    try {
      const saved = await onSave(next)
      if (saved) {
        draft.value = clone(saved)
        clearDirty()
      }
    } catch (e: any) {
      errorText.value = e.message || 'Save failed'
    } finally {
      saving.value = false
    }
  }

  const handleDelete = () => {
    if (!draft.value) return
    onUnmountInlineEditor()
    onDisposeInlineModel(draft.value.name)
    void onDelete(draft.value.name)
  }

  return reactive(draft, (d) => {
    if (!d) {
      return div({ class: 'middleware-editor middleware-editor-empty' },
        div({ class: 'middleware-empty-state' },
          h1({ class: 'page-title' }, 'No middleware selected'),
          p({ class: 'page-subtitle' }, 'Create middleware from the sidebar to start configuring it.')
        )
      )
    }

    return div({ class: 'middleware-editor' },
      div({ class: 'middleware-editor-header' },
        div({ class: 'middleware-editor-title-row' },
          h1({ class: 'page-title middleware-editor-title' }, d.name),
          d.description
            ? span({ class: 'middleware-editor-desc' }, d.description)
            : null
        ),
        div({ class: 'middleware-editor-actions' },
          button({
            class: 'api-btn api-btn-danger',
            onclick: handleDelete,
            title: 'Delete middleware'
          }, 'Delete'),
          reactive(saveState, ({ dirty, isSaving }) => button({
            class: 'api-btn api-btn-primary',
            onclick: handleSave,
            disabled: !dirty || isSaving,
            style: !dirty || isSaving
              ? 'opacity: 0.5; cursor: not-allowed;'
              : ''
          }, isSaving ? 'Saving…' : 'Save'))
        )
      ),

      div({ class: 'middleware-editor-description-row' },
        div({ class: 'api-form-field' },
          label({ class: 'api-form-label' }, 'Description'),
          input({
            type: 'text',
            class: 'api-form-input',
            value: d.description || '',
            placeholder: 'Short description of what this middleware does',
            oninput: (e: Event) => updateDescription((e.target as HTMLInputElement).value)
          })
        )
      ),

      reactive(errorText, (err) => err
        ? div({ class: 'api-error' }, err)
        : null),

      div({ class: 'api-form-field middleware-editor-code-field' },
        label({ class: 'api-form-label' }, 'Code'),
        div({
          class: 'middleware-inline-editor-host',
          ref: inlineContainerRef
        })
      ),

      div({ class: 'api-meta' },
        span({ class: 'api-meta-item' }, `Created: ${new Date(d.createdAt).toLocaleString()}`),
        span({ class: 'api-meta-item' }, `Updated: ${new Date(d.updatedAt).toLocaleString()}`)
      )
    )
  })
}

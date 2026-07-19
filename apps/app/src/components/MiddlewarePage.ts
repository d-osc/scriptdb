import { div } from '@elitjs/el'
import type { State } from '@elitjs/core'
import type { MiddlewareDefinition, MiddlewareItem } from '../types'
import { MiddlewareSidebar } from './MiddlewareSidebar'
import { MiddlewareEditor } from './MiddlewareEditor'

export interface MiddlewarePageProps {
  middleware: State<MiddlewareItem[]>
  selectedMiddleware: State<string>
  activeDefinition: State<MiddlewareDefinition | null>
  onSelectMiddleware: (name: string) => void | Promise<void>
  onCreateMiddleware: () => void | Promise<void>
  onRenameMiddleware: (name: string) => void | Promise<void>
  onDeleteMiddleware: (name: string) => void | Promise<void>
  onSaveMiddleware: (definition: MiddlewareDefinition) => Promise<MiddlewareDefinition | null>
  onMountInlineEditor: (container: HTMLElement, name: string, content: string, onChange: (content: string) => void) => void
  onUnmountInlineEditor: () => void
  onGetInlineValue: () => string
  onDisposeInlineModel: (name: string) => void
}

export function MiddlewarePage(props: MiddlewarePageProps) {
  return div({ class: 'middleware-workspace' },
    MiddlewareSidebar({
      middleware: props.middleware,
      selectedMiddleware: props.selectedMiddleware,
      onCreateMiddleware: props.onCreateMiddleware,
      onRenameMiddleware: props.onRenameMiddleware,
      onDeleteMiddleware: props.onDeleteMiddleware,
      onSelectMiddleware: props.onSelectMiddleware
    }),
    div({ class: 'middleware-content' },
      MiddlewareEditor({
        definition: props.activeDefinition,
        onSave: props.onSaveMiddleware,
        onDelete: props.onDeleteMiddleware,
        onMountInlineEditor: props.onMountInlineEditor,
        onUnmountInlineEditor: props.onUnmountInlineEditor,
        onGetInlineValue: props.onGetInlineValue,
        onDisposeInlineModel: props.onDisposeInlineModel
      })
    )
  )
}

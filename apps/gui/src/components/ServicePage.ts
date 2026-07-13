import { div } from '@elitjs/el'
import { reactive } from '@elitjs/state'
import type { State } from '@elitjs/core'
import type { ApiDefinition, ApiItem, DatabaseItem, MiddlewareItem } from '../types'
import { ServiceSidebar } from './ServiceSidebar'
import { ApiEditor } from './ApiEditor'

export interface ServicePageProps {
  apis: State<ApiItem[]>
  selectedApi: State<string>
  activeDefinition: State<ApiDefinition | null>
  databases: State<DatabaseItem[]>
  middleware: State<MiddlewareItem[]>
  onSelectApi: (name: string) => void | Promise<void>
  onCreateApi: () => void | Promise<void>
  onRenameApi: (name: string) => void | Promise<void>
  onDeleteApi: (name: string) => void | Promise<void>
  onSaveApi: (definition: ApiDefinition) => Promise<ApiDefinition | null>
  onRunApi: (name: string, input: unknown) => Promise<{ ok: boolean; result?: any; error?: string; logs: any[]; durationMs: number }>
  onMountInlineEditor: (container: HTMLElement, name: string, content: string, onChange: (content: string) => void) => void
  onUnmountInlineEditor: () => void
  onSetInlineContent: (name: string, content: string) => void
  onGetInlineValue: () => string
  onDisposeInlineModel: (name: string) => void
}

export function ServicePage(props: ServicePageProps) {
  return div({ class: 'service-workspace' },
    ServiceSidebar({
      apis: props.apis,
      selectedApi: props.selectedApi,
      onCreateApi: props.onCreateApi,
      onRenameApi: props.onRenameApi,
      onDeleteApi: props.onDeleteApi,
      onSelectApi: props.onSelectApi
    }),
    reactive(props.activeDefinition, () =>
      div({ class: 'service-content' },
        ApiEditor({
          definition: props.activeDefinition,
          databases: props.databases,
          middleware: props.middleware,
          onSave: props.onSaveApi,
          onDelete: props.onDeleteApi,
          onRun: props.onRunApi,
          onMountInlineEditor: props.onMountInlineEditor,
          onUnmountInlineEditor: props.onUnmountInlineEditor,
          onSetInlineContent: props.onSetInlineContent,
          onGetInlineValue: props.onGetInlineValue,
          onDisposeInlineModel: props.onDisposeInlineModel
        })
      )
    )
  )
}

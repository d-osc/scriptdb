/**
 * Local Docker image library with containers and reusable run configuration.
 */

import { div, h2, h3, p, span, button, label, input, pre, strong } from '@elitjs/el'
import { reactive, computed } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { DockerIcon } from '../icons'
import { createDefaultRuntimeConfig } from '../dockerConfig'
import type { RuntimeConfig } from '../dockerConfig'

export interface ImageInfo {
  name: string
  tag: string
  id: string
  createdSince: string
  size: string
  ref: string
}

export interface ContainerInfo {
  id: string
  name: string
  status: string
  ports: string
  imageRef: string
  endpoints?: {
    raw?: string
    websocket?: string
    api?: string
    docker?: string
  }
}

export interface DockerImagesListProps {
  images: State<ImageInfo[]>
  containers: State<Record<string, ContainerInfo[]>>
  expandedRef: State<string | null>
  runtimeConfigs: State<Record<string, RuntimeConfig>>
  loading: State<boolean>
  error: State<string>
  actionError: State<string>
  available: State<boolean>
  onSelectImage: (ref: string) => void
  onRefresh: () => void
  onRun: (ref: string) => void
  onStop: (containerId: string) => void
  onRestart: (ref: string, containerId: string) => void
  onRemove: (ref: string) => void
  onSaveRuntimeConfig: (ref: string, config: RuntimeConfig) => void
  onUpdateRuntimeConfig: (ref: string, config: RuntimeConfig) => void
  onRebuild: (ref: string) => void
}

const EMPTY_RUNTIME_CONFIG: RuntimeConfig = createDefaultRuntimeConfig()

export function DockerImagesList(props: DockerImagesListProps) {
  const {
    images,
    containers,
    expandedRef,
    runtimeConfigs,
    loading,
    error,
    actionError,
    available,
    onSelectImage,
    onRefresh,
    onRun,
    onStop,
    onRestart,
    onRemove,
    onSaveRuntimeConfig,
    onUpdateRuntimeConfig,
    onRebuild,
  } = props

  const headerCount = computed([images], (list) => list.length)
  const runningSummary = computed([containers, available], (all, isAvailable) => ({
    isAvailable,
    count: Object.values(all).flat().filter((container) => container.status.startsWith('Up')).length,
  }))

  const libraryState = computed(
    [images, error],
    (list, errorMessage) => ({ list, errorMessage })
  )

  const cardState = computed(
    [expandedRef, runtimeConfigs, containers, actionError],
    (expanded, cfg, cs, actionErrorMessage) => ({ expanded, cfg, cs, actionErrorMessage })
  )

  const stringListEditor = (
    imageRef: string,
    field: keyof RuntimeConfig,
    labelText: string,
    placeholder: string,
    current: RuntimeConfig
  ) => {
    const items: string[] = (current as any)[field] || []
    return div({ class: 'docker-runtime-field' },
      label({ class: 'docker-runtime-field-label' }, labelText),
      div({ class: 'docker-runtime-rows', 'data-image-ref': imageRef, 'data-field': field },
        ...items.map((value, idx) =>
          div({ class: 'docker-runtime-row' },
            input({
              type: 'text',
              class: 'docker-input docker-runtime-input',
              placeholder,
              value,
              oninput: (e: Event) => {
                const target = e.target as HTMLInputElement
                const existing = runtimeConfigs.value[imageRef] || EMPTY_RUNTIME_CONFIG
                const values = [...((existing as any)[field] as string[])]
                values[idx] = target.value
                onUpdateRuntimeConfig(imageRef, { ...existing, [field]: values } as RuntimeConfig)
              }
            }),
            button({
              class: 'docker-runtime-remove-btn',
              title: 'Remove',
              onclick: () => {
                const existing = runtimeConfigs.value[imageRef] || EMPTY_RUNTIME_CONFIG
                const values = [...((existing as any)[field] as string[])]
                values.splice(idx, 1)
                onSaveRuntimeConfig(imageRef, { ...existing, [field]: values } as RuntimeConfig)
              }
            }, span({ class: 'docker-remove-line' }))
          )
        ),
        button({
          class: 'docker-runtime-add-btn',
          onclick: () => {
            const existing = runtimeConfigs.value[imageRef] || EMPTY_RUNTIME_CONFIG
            const values = [...((existing as any)[field] as string[]), '']
            onSaveRuntimeConfig(imageRef, { ...existing, [field]: values } as RuntimeConfig)
          }
        }, span({ class: 'docker-plus-icon' }), `Add ${labelText.toLowerCase()}`)
      )
    )
  }

  const sectionHeading = (kicker: string, title: string, count?: number) =>
    div({ class: 'docker-expanded-section-heading' },
      div(
        span({ class: 'docker-card-kicker' }, kicker),
        h3({ class: 'docker-subsection-title' }, title)
      ),
      typeof count === 'number' ? span({ class: 'docker-section-count' }, `${count}`) : null
    )

  const authEditor = (imageRef: string, current: RuntimeConfig) => {
    const authMode = current.authMode === 'users' ? 'users' : 'none'
    const users = Array.isArray(current.users) ? current.users : []
    const updateUsers = (nextUsers: RuntimeConfig['users']) => {
      const existing = runtimeConfigs.value[imageRef] || EMPTY_RUNTIME_CONFIG
      onUpdateRuntimeConfig(imageRef, { ...existing, users: nextUsers })
    }

    return div({ class: 'docker-auth-config' },
      div({ class: 'docker-auth-heading' },
        div(
          label({ class: 'docker-runtime-field-label' }, 'ScriptDB authentication'),
          p({ class: 'docker-runtime-field-hint' },
            'Choose anonymous access or require credentials for one or more users.'
          )
        ),
        div({ class: 'docker-auth-mode' },
          button({
            class: `docker-auth-mode-btn${authMode === 'none' ? ' active' : ''}`,
            type: 'button',
            onclick: () => {
              const existing = runtimeConfigs.value[imageRef] || EMPTY_RUNTIME_CONFIG
              onUpdateRuntimeConfig(imageRef, { ...existing, authMode: 'none' })
            }
          }, 'No authentication'),
          button({
            class: `docker-auth-mode-btn${authMode === 'users' ? ' active' : ''}`,
            type: 'button',
            onclick: () => {
              const existing = runtimeConfigs.value[imageRef] || EMPTY_RUNTIME_CONFIG
              onUpdateRuntimeConfig(imageRef, {
                ...existing,
                authMode: 'users',
                users: existing.users?.length
                  ? existing.users
                  : [{ username: 'admin', password: '' }],
              })
            }
          }, 'Username & password')
        )
      ),
      authMode === 'users'
        ? div({ class: 'docker-auth-users' },
            ...users.map((user, index) =>
              div({ class: 'docker-auth-user-row' },
                span({ class: 'docker-auth-user-number' }, `${index + 1}`),
                input({
                  type: 'text',
                  class: 'docker-input docker-auth-input',
                  placeholder: 'Username',
                  value: user.username,
                  autocomplete: 'off',
                  spellcheck: false,
                  oninput: (event: Event) => {
                    const nextUsers = users.map((entry, entryIndex) => entryIndex === index
                      ? { ...entry, username: (event.target as HTMLInputElement).value }
                      : entry)
                    updateUsers(nextUsers)
                  }
                }),
                input({
                  type: 'password',
                  class: 'docker-input docker-auth-input',
                  placeholder: 'Password',
                  value: user.password,
                  autocomplete: 'new-password',
                  oninput: (event: Event) => {
                    const nextUsers = users.map((entry, entryIndex) => entryIndex === index
                      ? { ...entry, password: (event.target as HTMLInputElement).value }
                      : entry)
                    updateUsers(nextUsers)
                  }
                }),
                button({
                  class: 'docker-runtime-remove-btn',
                  type: 'button',
                  title: 'Remove user',
                  onclick: () => updateUsers(users.filter((_, entryIndex) => entryIndex !== index))
                }, span({ class: 'docker-remove-line' }))
              )
            ),
            div({ class: 'docker-auth-footer' },
              p({ class: 'docker-runtime-field-hint' },
                `${users.length} configured user${users.length === 1 ? '' : 's'}. Passwords are hidden on screen.`
              ),
              button({
                class: 'docker-runtime-add-btn',
                type: 'button',
                onclick: () => updateUsers([...users, { username: '', password: '' }])
              }, span({ class: 'docker-plus-icon' }), 'Add user')
            )
          )
        : div({ class: 'docker-auth-anonymous' },
            span({ class: 'docker-status-dot' }),
            div(
              strong('Anonymous access enabled'),
              p('The container starts without requiring a ScriptDB username or password.')
            )
          )
    )
  }

  const expandedPanel = (img: ImageInfo, actionErrorMessage?: string) => {
    const cfg = runtimeConfigs.value[img.ref] || EMPTY_RUNTIME_CONFIG
    const imageContainers = containers.value[img.ref] || []

    return div({ class: 'docker-image-expanded' },
      actionErrorMessage
        ? div({ class: 'docker-action-error' },
            div({ class: 'docker-action-error-icon' }, '!'),
            div({ class: 'docker-action-error-body' },
              strong('Action failed'),
              p(actionErrorMessage)
            ),
            button({
              class: 'docker-action-error-dismiss',
              title: 'Dismiss',
              onclick: () => { actionError.value = '' }
            }, '×')
          )
        : null,
      div({ class: 'docker-expanded-section' },
        sectionHeading('Runtime', 'Containers', imageContainers.length),
        imageContainers.length === 0
          ? div({ class: 'docker-inline-empty' },
              span({ class: 'docker-inline-empty-dot' }),
              div(
                strong('No containers started'),
                p('Configure the launch settings below, then run this image.')
              )
            )
          : div({ class: 'docker-containers-list' },
              ...imageContainers.map((container) => {
                const endpointRows = [
                  ['TCP', container.endpoints?.raw],
                  ['WS', container.endpoints?.websocket],
                  ['API', container.endpoints?.api],
                  ['DOCKER', container.endpoints?.docker],
                ].filter((entry): entry is [string, string] => Boolean(entry[1]))
                return (
                div({ class: 'docker-container-item' },
                  div({ class: 'docker-container-info' },
                    span({ class: 'docker-container-name' }, container.name),
                    span({
                      class: container.status.startsWith('Up')
                        ? 'docker-container-status running'
                        : 'docker-container-status exited'
                    }, container.status),
                    container.ports ? span({ class: 'docker-container-ports' }, container.ports) : null,
                    endpointRows.length > 0
                      ? div({ class: 'docker-container-endpoints' },
                          ...endpointRows.map(([endpointLabel, endpoint]) =>
                            button({
                              class: 'docker-container-endpoint',
                              title: 'Copy endpoint',
                              onclick: () => navigator.clipboard?.writeText(endpoint),
                            },
                              span({ class: 'docker-container-endpoint-label' }, endpointLabel),
                              span({ class: 'docker-container-endpoint-value' }, endpoint)
                            )
                          )
                        )
                      : null
                  ),
                  div({ class: 'docker-container-actions' },
                    button({
                      class: 'btn-secondary docker-container-restart-btn',
                      title: 'Recreate this container with the latest saved configuration',
                      onclick: () => onRestart(img.ref, container.id)
                    }, 'Restart'),
                    button({
                      class: 'btn-secondary docker-container-stop-btn',
                      disabled: !container.status.startsWith('Up'),
                      title: container.status.startsWith('Up') ? 'Stop container' : 'Already stopped',
                      onclick: () => onStop(container.id)
                    }, 'Stop')
                  )
                ))
              })
            )
      ),

      div({ class: 'docker-expanded-section' },
        sectionHeading('Launch settings', 'Run configuration'),
        div({ class: 'docker-runtime-form' },
          authEditor(img.ref, cfg),
          div({ class: 'docker-runtime-grid' },
            div({ class: 'docker-runtime-primary' },
              div({ class: 'docker-runtime-field' },
                label({ class: 'docker-runtime-field-label' }, 'Container name'),
                input({
                  type: 'text',
                  class: 'docker-input',
                  placeholder: `${img.name}-${img.tag}`,
                  value: cfg.containerName,
                  oninput: (e: Event) => {
                    const target = e.target as HTMLInputElement
                    const existing = runtimeConfigs.value[img.ref] || EMPTY_RUNTIME_CONFIG
                    onUpdateRuntimeConfig(img.ref, { ...existing, containerName: target.value })
                  }
                })
              ),
              stringListEditor(img.ref, 'ports', 'Ports', 'host:container (e.g. 19343:9343)', cfg)
            ),
            div({ class: 'docker-runtime-secondary' },
              div({ class: 'docker-cloudflare-env-block' },
                stringListEditor(img.ref, 'envVars', 'Environment variables', 'KEY=value', cfg),
                p({ class: 'docker-runtime-field-hint' },
                  'Cloudflare Tunnel starts automatically when CLOUDFLARE_TUNNEL_TOKEN has a value.'
                )
              ),
              stringListEditor(img.ref, 'volumes', 'Volumes', 'host-path:container-path[:ro]', cfg)
            )
          ),
          div({ class: 'docker-runtime-actions' },
            p('Saved launch settings are reused the next time you run this image.'),
            button({
              class: 'btn-secondary',
              onclick: () => onSaveRuntimeConfig(img.ref, runtimeConfigs.value[img.ref] || cfg),
              title: 'Save configuration to localStorage'
            }, 'Save config'),
            button({
              class: 'docker-build-btn',
              onclick: () => imageContainers.length > 0
                ? onRestart(img.ref, imageContainers[0].id)
                : onRun(img.ref),
              title: imageContainers.length > 0
                ? 'Recreate the existing container with the latest configuration'
                : 'Run this image with the current configuration'
            }, DockerIcon(16), span(imageContainers.length > 0 ? 'Restart image' : 'Run image'))
          )
        )
      ),

      div({ class: 'docker-expanded-section' },
        sectionHeading('Image actions', 'Manage image'),
        div({ class: 'docker-rebuild-row' },
          div({ class: 'docker-rebuild-copy' },
            strong('Build from this image reference'),
            p({ class: 'docker-rebuild-hint' }, 'Load its name and tag into the build configuration above.')
          ),
          button({
            class: 'btn-secondary',
            onclick: () => onRebuild(img.ref),
            title: 'Load this image name and tag into the build form'
          }, 'Load configuration'),
          button({
            class: 'btn-secondary docker-remove-btn',
            onclick: () => onRemove(img.ref),
            title: 'Remove Docker image'
          }, 'Remove image')
        )
      )
    )
  }

  const imageCard = (img: ImageInfo) =>
    reactive(cardState, ({ expanded, cs, actionErrorMessage }) => {
      const isOpen = expanded === img.ref
      const runningCount = (cs[img.ref] || [])
        .filter((container) => container.status.startsWith('Up'))
        .length
      const cardClass = `docker-image-card${isOpen ? ' expanded' : ''}${runningCount > 0 ? ' running' : ''}`
      return div({ class: cardClass },
        div({
          class: 'docker-image-card-header',
          onclick: () => onSelectImage(img.ref),
          title: isOpen ? 'Collapse' : 'Manage image'
        },
          div({ class: 'docker-image-identity' },
            span({ class: 'docker-image-icon' },
              DockerIcon(22),
              runningCount > 0
                ? span({
                    class: 'docker-image-running-dot',
                    title: `${runningCount} running container${runningCount === 1 ? '' : 's'}`
                  })
                : null
            ),
            div({ class: 'docker-image-name-wrap' },
              span({ class: 'docker-image-name' }, img.name),
              span({ class: 'docker-image-tag' }, img.tag)
            )
          ),
          div({ class: 'docker-image-metadata' },
            div({ class: 'docker-image-meta-item' },
              span({ class: 'docker-image-meta-label' }, 'Size'),
              span({ class: 'docker-image-meta-value' }, img.size)
            ),
            div({ class: 'docker-image-meta-item' },
              span({ class: 'docker-image-meta-label' }, 'Created'),
              span({ class: 'docker-image-meta-value' }, img.createdSince)
            ),
            div({ class: 'docker-image-meta-item id' },
              span({ class: 'docker-image-meta-label' }, 'Image ID'),
              span({ class: 'docker-image-meta-value mono' }, img.id.slice(0, 12))
            )
          ),
          span({ class: isOpen ? 'docker-image-manage open' : 'docker-image-manage' },
            isOpen ? 'Close' : 'Manage',
            span({ class: 'docker-image-chevron' })
          )
        ),
        isOpen ? expandedPanel(img, actionErrorMessage) : null
      )
    })

  return div({ class: 'docker-images-section' },
    div({ class: 'docker-images-toolbar' },
      div({ class: 'docker-images-heading-group' },
        span({ class: 'docker-card-kicker' }, 'Local library'),
        div({ class: 'docker-images-title-row' },
          h2({ class: 'docker-images-title' }, 'Available images'),
          reactive(headerCount, (count) => span({ class: 'docker-section-count' }, `${count}`))
        ),
        p({ class: 'docker-section-hint' }, 'Manage ScriptDB images, containers, and reusable launch settings.')
      ),
      div({ class: 'docker-images-toolbar-actions' },
        reactive(runningSummary, ({ isAvailable, count }) => isAvailable
          ? div({ class: 'docker-running-summary' },
              span({ class: 'docker-status-dot' }),
              strong(`${count}`),
              span(count === 1 ? 'running container' : 'running containers')
            )
          : div({ class: 'docker-running-summary disconnected' }, span('Docker unavailable'))
        ),
        reactive(loading, (isLoading) => button({
          class: 'btn-secondary docker-refresh-btn',
          onclick: onRefresh,
          disabled: isLoading,
          title: 'Refresh local Docker image list'
        },
          span({ class: isLoading ? 'docker-refresh-icon spinning' : 'docker-refresh-icon' }),
          span(isLoading ? 'Refreshing...' : 'Refresh')
        ))
      )
    ),
    reactive(libraryState, ({ list, errorMessage }) =>
      list.length > 0
        ? div({ class: 'docker-image-list' }, ...list.map(imageCard))
        : div({ class: 'docker-images-empty' },
            div({ class: 'docker-images-empty-icon' }, DockerIcon(30)),
            h3(errorMessage
                ? 'Could not load Docker images'
                : 'No images in your local library'),
            p(errorMessage
                ? errorMessage
                : 'Build a ScriptDB image above, then refresh this list to manage and run it.'),
            button({ class: 'btn-secondary docker-refresh-btn', onclick: onRefresh },
              span({ class: 'docker-refresh-icon' }),
              errorMessage ? 'Try again' : 'Check again'
            )
          )
    ),
    reactive(containers, () => pre({ class: 'hidden' }, ''))
  )
}

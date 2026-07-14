/**
 * Docker workspace
 * Builds Local/Cloud ScriptDB images and streams build logs in real time.
 */

import { div, h1, h2, h3, p, label, input, button, span, pre, strong } from '@elitjs/el'
import { reactive, computed } from '@elitjs/state'
import type { State } from '@elitjs/core'
import { DockerIcon } from '../icons'
import { DockerImagesList } from './DockerImagesList'
import type { ImageInfo, ContainerInfo } from './DockerImagesList'
import type { RuntimeConfig } from '../dockerConfig'

export interface DockerPageProps {
  flavor: State<'local' | 'cloud'>
  imageName: State<string>
  imageTag: State<string>
  imageSuffix: State<string>
  cloudflareEnabled: State<boolean>
  cloudflareTunnelToken: State<string>
  cloudflareTunnelId: State<string>
  cloudflareTunnelSecret: State<string>
  cloudflareApiToken: State<string>
  cloudflareAccountId: State<string>
  cloudflareZoneId: State<string>
  cloudflareZoneName: State<string>
  appsBaseDomain: State<string>
  appsDbDomain: State<string>
  appsDbWsDomain: State<string>
  appsDbApiDomain: State<string>
  building: State<boolean>
  buildLogs: State<string[]>
  onBuild: () => void | Promise<void>
  onClearLogs: () => void
  images: State<ImageInfo[]>
  containers: State<Record<string, ContainerInfo[]>>
  expandedRef: State<string | null>
  runtimeConfigs: State<Record<string, RuntimeConfig>>
  imagesLoading: State<boolean>
  imagesError: State<string>
  actionError: State<string>
  inventoryAvailable: State<boolean>
  onSelectImage: (ref: string) => void
  onRefreshImages: () => void
  onRunImage: (ref: string) => void
  onStopContainer: (containerId: string) => void
  onRestartContainer: (ref: string, containerId: string) => void
  onRemoveImage: (ref: string) => void
  onSaveRuntimeConfig: (ref: string, config: RuntimeConfig) => void
  onUpdateRuntimeConfig: (ref: string, config: RuntimeConfig) => void
  onRebuildImage: (ref: string) => void
}

export function DockerPage({
  flavor,
  imageName,
  imageTag,
  imageSuffix,
  cloudflareEnabled,
  cloudflareTunnelToken,
  cloudflareTunnelId,
  cloudflareTunnelSecret,
  cloudflareApiToken,
  cloudflareAccountId,
  cloudflareZoneId,
  cloudflareZoneName,
  appsBaseDomain,
  appsDbDomain,
  appsDbWsDomain,
  appsDbApiDomain,
  building,
  buildLogs,
  onBuild,
  onClearLogs,
  images,
  containers,
  expandedRef,
  runtimeConfigs,
  imagesLoading,
  imagesError,
  actionError,
  inventoryAvailable,
  onSelectImage,
  onRefreshImages,
  onRunImage,
  onStopContainer,
  onRestartContainer,
  onRemoveImage,
  onSaveRuntimeConfig,
  onUpdateRuntimeConfig,
  onRebuildImage,
}: DockerPageProps) {
  buildLogs.subscribe(() => {
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => {
        const panel = document.querySelector('.docker-log-panel')
        if (panel) panel.scrollTop = panel.scrollHeight
      })
    }
  })

  const buildButtonState = computed(
    [imageName, building, inventoryAvailable],
    (name, isBuilding, dockerAvailable) => {
      const hasName = (name || '').trim().length > 0
      const dockerUnavailable = !dockerAvailable
      return {
        isBuilding,
        canBuild: hasName && !isBuilding && !dockerUnavailable,
        title: dockerUnavailable
          ? 'The Docker API is unavailable for the selected server'
          : hasName
            ? 'Build image'
            : 'Enter an image name to build'
      }
    }
  )

  const flavorState = computed(
    [flavor, inventoryAvailable],
    (selected, dockerAvailable) => ({ selected, dockerAvailable })
  )

  const buildReference = computed(
    [imageName, imageTag, imageSuffix],
    (name, tag, suffix) => `${(name || '').trim() || 'scriptdb-server'}-${suffix}:${(tag || '').trim() || 'latest'}`
  )

  const cloudflareField = (
    state: State<string>,
    labelText: string,
    placeholder: string,
    options: { secret?: boolean; wide?: boolean } = {}
  ) => div({ class: `docker-form-field${options.wide ? ' docker-cloudflare-field-wide' : ''}` },
    label(labelText),
    reactive(state, (value) => input({
      type: options.secret ? 'password' : 'text',
      class: 'docker-input',
      placeholder,
      value,
      autocomplete: 'off',
      spellcheck: false,
      oninput: (e: Event) => { state.value = (e.target as HTMLInputElement).value }
    }))
  )

  const flavorCard = (id: 'local' | 'cloud', title: string, description: string) =>
    reactive(flavorState, ({ selected, dockerAvailable }) => {
      const isDisabled = id === 'local' && selected === 'local' && !dockerAvailable
      const isActive = selected === id
      return (
      div({
        class: `docker-flavor-card${isActive ? ' active' : ''}${isDisabled ? ' disabled' : ''}`,
        onclick: () => { if (!isDisabled) flavor.value = id },
        title: isDisabled ? 'Start Docker to enable Local Server' : `Select ${title} flavor`,
        'aria-disabled': isDisabled ? 'true' : 'false'
      },
        div({ class: 'docker-flavor-card-header' },
          span({ class: 'docker-flavor-icon' }, DockerIcon(20)),
          span({ class: 'docker-flavor-card-title' }, title),
          isDisabled ? span({ class: 'docker-flavor-unavailable' }, 'Docker offline') : null,
          span({ class: isActive ? 'docker-radio selected' : 'docker-radio' },
            isActive ? span({ class: 'docker-radio-dot' }) : null
          )
        ),
        p({ class: 'docker-flavor-card-desc' },
          isDisabled ? 'Start Docker to build and run a local server image.' : description
        )
      )
      )
    })

  return div({ class: 'page page-docker' },
    div({ class: 'page-inner' },
      div({ class: 'docker-hero' },
        div({ class: 'docker-hero-icon' }, DockerIcon(30)),
        div({ class: 'docker-hero-copy' },
          span({ class: 'docker-eyebrow' }, 'Container workspace'),
          h1({ class: 'page-title' }, 'Docker Images'),
          p({ class: 'page-subtitle' },
            'Build and run ScriptDB images on local or cloud Docker servers.'
          )
        ),
        div({ class: 'docker-hero-badges' },
          span({ class: 'docker-hero-badge' }, span({ class: 'docker-status-dot' }), 'Docker runtime'),
          span({ class: 'docker-hero-badge subtle' }, 'Local images')
        )
      ),

      div({ class: 'docker-workspace-grid' },
        div({ class: 'docker-builder-card' },
          div({ class: 'docker-card-heading' },
            div(
              span({ class: 'docker-card-kicker' }, 'New image'),
              h2({ class: 'docker-card-title' }, 'Build configuration')
            ),
            span({ class: 'docker-card-step' }, '3 steps')
          ),

          div({ class: 'docker-config-block' },
            div({ class: 'docker-config-heading' },
              span({ class: 'docker-config-number' }, '01'),
              div(
                h3({ class: 'docker-config-title' }, 'Choose a runtime'),
                p({ class: 'docker-config-description' }, 'Select the deployment profile for this image.')
              )
            ),
            div({ class: 'docker-flavor-grid' },
              flavorCard('local', 'Local Server', 'Single node, fast setup, ideal for development.'),
              flavorCard('cloud', 'Cloud Server', 'Cluster-ready runtime for horizontal scaling.')
            )
          ),

          div({ class: 'docker-config-block' },
            div({ class: 'docker-config-heading' },
              span({ class: 'docker-config-number' }, '02'),
              div(
                h3({ class: 'docker-config-title' }, 'Name the image'),
                p({ class: 'docker-config-description' }, 'Choose a base name; an 8-character random suffix is added automatically.')
              )
            ),
            div({ class: 'docker-form-row' },
              div({ class: 'docker-form-field' },
                label('Base image name'),
                reactive(imageName, (value) => input({
                  type: 'text',
                  class: 'docker-input',
                  placeholder: 'scriptdb-server',
                  value,
                  oninput: (e: Event) => { imageName.value = (e.target as HTMLInputElement).value }
                }))
              ),
              div({ class: 'docker-form-field docker-form-field-small' },
                label('Tag'),
                reactive(imageTag, (value) => input({
                  type: 'text',
                  class: 'docker-input',
                  placeholder: 'latest',
                  value,
                  oninput: (e: Event) => { imageTag.value = (e.target as HTMLInputElement).value }
                }))
              )
            )
          ),

          div({ class: 'docker-config-block docker-cloudflare-config' },
            div({ class: 'docker-config-heading' },
              span({ class: 'docker-config-number' }, '03'),
              div(
                h3({ class: 'docker-config-title' }, 'Configure Cloudflare Tunnel'),
                p({ class: 'docker-config-description' },
                  'Optional deployment settings. Credentials are saved as launch configuration and are never baked into the image.'
                )
              ),
              reactive(cloudflareEnabled, (isEnabled) =>
                label({ class: isEnabled ? 'docker-cloudflare-toggle enabled' : 'docker-cloudflare-toggle' },
                  input({
                    type: 'checkbox',
                    checked: isEnabled,
                    onchange: (event: Event) => {
                      cloudflareEnabled.value = (event.target as HTMLInputElement).checked
                    }
                  }),
                  span({ class: 'docker-cloudflare-toggle-control' },
                    span({ class: 'docker-cloudflare-toggle-knob' })
                  ),
                  span('Enable tunnel')
                )
              )
            ),
            reactive(cloudflareEnabled, (isEnabled) => isEnabled
              ? div({ class: 'docker-cloudflare-config-body' },
                  div({ class: 'docker-cloudflare-grid' },
                    cloudflareField(
                      cloudflareTunnelToken,
                      'CLOUDFLARE_TUNNEL_TOKEN',
                      'eyJ... tunnel token',
                      { secret: true, wide: true }
                    ),
                    cloudflareField(
                      cloudflareTunnelId,
                      'CLOUDFLARE_TUNNEL_ID',
                      '00000000-0000-0000-0000-000000000000'
                    ),
                    cloudflareField(
                      cloudflareTunnelSecret,
                      'CLOUDFLARE_TUNNEL_SECRET',
                      'Tunnel secret',
                      { secret: true }
                    ),
                    cloudflareField(
                      cloudflareApiToken,
                      'CLOUDFLARE_API_TOKEN',
                      'Cloudflare API token',
                      { secret: true, wide: true }
                    ),
                    cloudflareField(cloudflareAccountId, 'CLOUDFLARE_ACCOUNT_ID', 'Cloudflare account ID'),
                    cloudflareField(cloudflareZoneId, 'CLOUDFLARE_ZONE_ID', 'Cloudflare zone ID'),
                    cloudflareField(cloudflareZoneName, 'CLOUDFLARE_ZONE_NAME', 'example.com'),
                    cloudflareField(appsBaseDomain, 'APPS_BASE_DOMAIN', 'example.com'),
                    cloudflareField(appsDbDomain, 'APPS_DB_DOMAIN', 'db.example.com'),
                    cloudflareField(appsDbWsDomain, 'APPS_DB_WS_DOMAIN', 'dbws.example.com'),
                    cloudflareField(appsDbApiDomain, 'APPS_DB_API_DOMAIN', 'api.example.com')
                  ),
                  p({ class: 'docker-cloudflare-note' },
                    'The tunnel starts when the image is run and CLOUDFLARE_TUNNEL_TOKEN has a value.'
                  )
                )
              : div({ class: 'docker-cloudflare-disabled' },
                  strong('Cloudflare Tunnel is off'),
                  p('Enable tunnel to configure credentials and application domains for this image.')
                )
            )
          )
        ),

        div({ class: 'docker-build-rail' },
          div({ class: 'docker-preview-card' },
            div({ class: 'docker-preview-top' },
              span({ class: 'docker-card-kicker' }, 'Build preview'),
              span({ class: 'docker-ready-pill' }, span({ class: 'docker-status-dot' }), 'Ready')
            ),
            div({ class: 'docker-preview-icon' }, DockerIcon(34)),
            reactive(buildReference, (ref) => div({ class: 'docker-preview-ref' }, ref)),
            div({ class: 'docker-preview-details' },
              div({ class: 'docker-preview-detail' },
                span('Runtime'),
                reactive(flavor, (value) => strong(value === 'local' ? 'Local server' : 'Cloud server'))
              ),
              div({ class: 'docker-preview-detail' },
                span('Image store'),
                reactive(flavor, (value) => strong(value === 'local' ? 'Local Docker' : 'Cloud Server'))
              )
            ),
            reactive(buildButtonState, ({ isBuilding, canBuild, title }) =>
              button({
                class: 'docker-build-btn docker-build-btn-full',
                onclick: onBuild,
                disabled: !canBuild,
                title
              },
                DockerIcon(17),
                span(isBuilding ? 'Building image...' : 'Build Image')
              )
            ),
            p({ class: 'docker-build-note' }, 'The image is built by Docker on the selected server. Build output appears below when complete.')
          ),

          div({ class: 'docker-log-card' },
            div({ class: 'docker-log-header' },
              div(
                span({ class: 'docker-card-kicker' }, 'Live output'),
                h2({ class: 'docker-card-title small' }, 'Build logs')
              ),
              reactive(buildLogs, (logs) => logs.length === 0 ? null : button({
                class: 'docker-log-clear-btn',
                onclick: onClearLogs,
                title: 'Clear logs'
              }, 'Clear'))
            ),
            reactive(buildLogs, (logs) =>
              pre({ class: 'docker-log-panel' },
                logs.length === 0
                  ? span({ class: 'docker-log-empty' }, span({ class: 'docker-terminal-prompt' }, '$'), ' Waiting for a build...')
                  : logs.join('\n') + '\n'
              )
            )
          )
        )
      ),

      DockerImagesList({
        images,
        containers,
        expandedRef,
        runtimeConfigs,
        loading: imagesLoading,
        error: imagesError,
        actionError,
        available: inventoryAvailable,
        onSelectImage,
        onRefresh: onRefreshImages,
        onRun: onRunImage,
        onStop: onStopContainer,
        onRestart: onRestartContainer,
        onRemove: onRemoveImage,
        onSaveRuntimeConfig,
        onUpdateRuntimeConfig,
        onRebuild: onRebuildImage,
      })
    )
  )
}

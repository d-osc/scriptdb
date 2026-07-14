import type { ContainerInfo, ImageInfo } from './components/DockerImagesList'
import type { RuntimeConfig } from './dockerConfig'

export interface DockerInventory {
  images: ImageInfo[]
  containers: Record<string, ContainerInfo[]>
}

export const LOCAL_DOCKER_API_URL = 'http://localhost:9246'
export const DEFAULT_CLOUD_SERVER_BASE_URL = 'https://docker-scriptdb.d-osc.com/'

export const normalizeDockerApiBaseUrl = (
  value: string,
  fallback = DEFAULT_CLOUD_SERVER_BASE_URL
): string => {
  try {
    const url = new URL((value || '').trim())
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
      return fallback
    }
    return url.toString().replace(/\/$/, '')
  } catch {
    return fallback
  }
}

const dockerApiRequest = async <T>(
  path: string,
  oauthToken: string,
  init: RequestInit = {},
  timeoutMs = 10000,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<T> => {
  if (!oauthToken) throw new Error('Sign in is required to manage Docker')
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(`${normalizeDockerApiBaseUrl(baseUrl, LOCAL_DOCKER_API_URL)}${path}`, {
      ...init,
      signal: controller.signal,
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${oauthToken}`,
        ...(init.headers || {}),
      },
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok || !result?.ok) {
      throw new Error(result?.error || `Docker API request failed (${response.status})`)
    }
    return result as T
  } finally {
    clearTimeout(timeout)
  }
}

export async function loadLocalDockerInventory(
  oauthToken: string,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<DockerInventory> {
  const result = await dockerApiRequest<any>('/v1/inventory', oauthToken, {}, 10000, baseUrl)
  return {
    images: Array.isArray(result.images) ? result.images : [],
    containers: result.containers && typeof result.containers === 'object'
      ? result.containers
      : {},
  }
}

export async function loadLocalDockerDefaultRuntimeConfig(
  oauthToken: string,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<RuntimeConfig> {
  const result = await dockerApiRequest<any>('/v1/configs/default', oauthToken, {}, 10000, baseUrl)
  if (!result.config || typeof result.config !== 'object') {
    throw new Error('Docker API returned an invalid default configuration')
  }
  return result.config as RuntimeConfig
}

export async function buildLocalDockerImage(params: {
  flavor: 'local' | 'cloud'
  imageName: string
  imageTag: string
  oauthToken: string
  baseUrl?: string
}): Promise<{ fullTag: string; logs: string[] }> {
  return dockerApiRequest('/v1/images/build', params.oauthToken, {
    method: 'POST',
    body: JSON.stringify({
      flavor: params.flavor,
      imageName: params.imageName,
      imageTag: params.imageTag,
    }),
  }, 30 * 60 * 1000, params.baseUrl)
}

export async function listLocalDockerContainers(
  imageRef: string,
  oauthToken: string,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<{ containers: ContainerInfo[] }> {
  return dockerApiRequest(
    `/v1/containers?imageRef=${encodeURIComponent(imageRef)}`,
    oauthToken,
    {},
    10000,
    baseUrl
  )
}

export async function runLocalDockerImage(
  imageRef: string,
  config: RuntimeConfig,
  oauthToken: string,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<{ containerId: string; endpoints: ContainerInfo['endpoints'] }> {
  return dockerApiRequest('/v1/containers', oauthToken, {
    method: 'POST',
    body: JSON.stringify({ imageRef, config, saveConfig: true }),
  }, 10000, baseUrl)
}

export async function stopLocalDockerContainer(
  containerId: string,
  oauthToken: string,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<void> {
  await dockerApiRequest(`/v1/containers/${encodeURIComponent(containerId)}/stop`, oauthToken, {
    method: 'POST',
  }, 10000, baseUrl)
}

export async function restartLocalDockerContainer(
  containerId: string,
  imageRef: string,
  config: RuntimeConfig,
  oauthToken: string,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<{ containerId: string; endpoints: ContainerInfo['endpoints'] }> {
  return dockerApiRequest(`/v1/containers/${encodeURIComponent(containerId)}/restart`, oauthToken, {
    method: 'POST',
    body: JSON.stringify({ imageRef, config, saveConfig: true }),
  }, 30000, baseUrl)
}

export async function removeLocalDockerContainer(
  containerId: string,
  oauthToken: string,
  force = true,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<void> {
  await dockerApiRequest(
    `/v1/containers/${encodeURIComponent(containerId)}?force=${force ? 'true' : 'false'}`,
    oauthToken,
    { method: 'DELETE' },
    10000,
    baseUrl
  )
}

export async function removeLocalDockerImage(
  imageRef: string,
  oauthToken: string,
  removeDependentContainers = false,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<{ removedContainers: string[] }> {
  const result = await dockerApiRequest<any>('/v1/images', oauthToken, {
    method: 'DELETE',
    body: JSON.stringify({ imageRef, removeDependentContainers }),
  }, 10000, baseUrl)
  return {
    removedContainers: Array.isArray(result.removedContainers) ? result.removedContainers : [],
  }
}

export async function saveLocalDockerRuntimeConfig(
  imageRef: string,
  config: RuntimeConfig,
  oauthToken: string,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<void> {
  await dockerApiRequest('/v1/configs', oauthToken, {
    method: 'PUT',
    body: JSON.stringify({ imageRef, config }),
  }, 10000, baseUrl)
}

export async function loadLocalDockerRuntimeConfig(
  imageRef: string,
  oauthToken: string,
  baseUrl = LOCAL_DOCKER_API_URL
): Promise<RuntimeConfig | null> {
  const result = await dockerApiRequest<any>(
    `/v1/configs?imageRef=${encodeURIComponent(imageRef)}`,
    oauthToken,
    {},
    10000,
    baseUrl
  )
  return result.config && typeof result.config === 'object'
    ? result.config as RuntimeConfig
    : null
}

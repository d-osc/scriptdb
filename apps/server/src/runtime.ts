import { server } from '../../../packages/server/src/index'

server().catch((err) => {
  console.error('Failed to start server:', err)
  process.exit(1)
})

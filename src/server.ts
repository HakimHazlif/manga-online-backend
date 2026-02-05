import { server } from './app'
import { Config } from './config/config'

const port = Config.getInstance().port || 3000
server.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`)
})

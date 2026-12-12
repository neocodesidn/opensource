import { auth } from '../server/auth.js'
export default {
  fetch(request) {
    return auth(process.env).handle(request)
  },
}

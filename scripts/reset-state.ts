import { getRedis, stateKey } from '../api/_store.js'

const key = stateKey()
console.log(`Se borrará la clave: ${key}`)
if (!process.argv.includes('--yes')) {
  console.error('Falta --yes para confirmar.')
  process.exit(1)
}
await getRedis().del(key)
console.log('Estado borrado.')

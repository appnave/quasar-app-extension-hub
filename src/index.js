import fs from 'fs'
import { pathToFileURL } from 'url'

export default async function (api) {
  const hubConfigPath = 'hub.config.js'

  // verifica se existe o arquivo "hub.config.js" na raiz do projeto
  const hasHubConfigFile = fs.existsSync(hubConfigPath)

  // caminho do arquivo "hub.config.js"
  const aliasPath = hasHubConfigFile
    ? api.resolve.app(hubConfigPath)
    : api.resolve.src('./templates/hub.config.js')

  // importa o arquivo "hub.config.js"
  const { default: hubConfig } = await import(pathToFileURL(aliasPath).href)

  api.extendQuasarConf(quasar => {
    // Boot
    const boots = []

    api.compatibleWith('axios', '>=0.21.1')

    const quasarVersion = api.getPackageVersion('quasar')
    const [quasarMajorVersion] = quasarVersion.split('.')

    const isLatestQuasar = Number(quasarMajorVersion) === 2
    const isPinia = api.hasPackage('pinia')
    const usePinia = isPinia && isLatestQuasar

    /**
     * Adiciona o boot de login de desenvolvimento apenas se:
     * - O ambiente for diferente de produção.
     * - Conter a extensão do asteroid.
     * - Estiver utilizando a versão "2" do Quasar.
     */
    if (
      process.env.ENVIRONMENT !== 'production' &&
      hubConfig?.hasAsteroid &&
      isLatestQuasar
    ) {
      boots.push('auth-dev-login')
    }

    boots.push(usePinia ? 'auth-pinia' : 'auth-vuex')

    // Chat com IA: só quando ligado no hub.config.js (precisa vir depois do auth).
    if (hubConfig?.chat?.enabled) {
      boots.push('chat')
    }

    boots.forEach(boot => {
      quasar.boot.push(`~@appnave/quasar-app-extension-hub/src/boot/${boot}.js`)
    })

    // Plugins
    const plugins = [
      'LocalStorage',
      'Notify'
    ]

    plugins.forEach(plugin => quasar.framework.plugins.push(plugin))
  })

  const alias = {
    hub: api.resolve.app('node_modules/@appnave/quasar-app-extension-hub/src/globals'),
    hubConfig: aliasPath
  }

  if (api.hasVite) {
    api.compatibleWith('@quasar/app-vite', '^2.0.0 || ^3.0.0')

    api.extendViteConf(viteConf => {
      Object.assign(viteConf.resolve.alias, alias)

      // optimizeDeps (necessário para funcionamento do QasMap)
      viteConf.optimizeDeps = viteConf.optimizeDeps || {}
      viteConf.optimizeDeps.include = viteConf.optimizeDeps.include || []
      viteConf.optimizeDeps.include.push(...[
        'humps'
      ])

      // Chat: a extensão entra como código-fonte (.vue e alias do Asteroid);
      // a AI SDK, que tem dependências em CommonJS, é pré-empacotada.
      if (hubConfig?.chat?.enabled) {
        viteConf.optimizeDeps.include.push('ai', '@ai-sdk/vue')
        viteConf.optimizeDeps.exclude = [...(viteConf.optimizeDeps.exclude || []), '@appnave/quasar-app-extension-hub']
      }
    })

    return
  }
}

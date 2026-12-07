# Quasar App Extension Hub

Adiciona integração com o Hub de autenticação. Compatível com quasar v1 quasar v2.

Para fazer o controle de estado da aplicação, esta extensão aceita `pinia` e `vuex`, dependendo de qual versão do quasar estiver utilizando:

- Quasar v1:
  - [] pinia ❌
  - [x] vuex ✅
- Quasar v2:
  - [x] pinia ✅
  - [x] vuex ✅

## Instalação

Entre no diretório do seu projeto Quasar e execute o comando:

```bash
$ quasar ext add @bildvitta/hub
```

Após isto, será gerado um arquivo `hub.config.js` com a seguinte configuração:

```js
export default {
  hasAsteroid: true, // usado caso tenha extensão @bildvitta/asteroid instalada na aplicação
  forbiddenRouteName: 'Forbidden', // usado para definir o nome da rota da pagina de erro 404 (Forbidden)
  storeAdapter: 'vuex', // usado para definir qual store esta utilizando na aplicação "vuex" ou "pinia"
  development: { // ambiente de desenvolvimento
    localhost: {
      useAutomaticLogin: true, // usado para definir se o login automático sera feito
      environment: 'development', // flag para definir o ambiente
      url: '' // url do ambiente a ser acessado
    },

    preview: {
      useAutomaticLogin: true, // usado para definir se o login automático sera feito
      environment: 'temporary', // flag para definir o ambiente
      url: '' // url do ambiente a ser acessado
    }
  },
  defaultFilters: {} // usado para deixar dinâmico e personalizável o filtro padrão salvo no storage.
}
```

A chave `defaultFilters`, serve como referência para salvar no storage quais serão os filtros padrões e da onde será pego a primeira opção. Ex:
```js
{
  properties: 'property'
}
```

A chave (properties) é a listagem de referência que será utilizada para pegar a primeira opção. Já o valor (property), é como vamos salvar no storage o primeiro item encontrado dentro de properties. Sendo assim, vamos salvar no storage property: `property: <valor-da-primeira-opção-de-properties>`.

Lembrando que este arquivo não é obrigatório sendo possível utilizar somente para alterar configurações especificas como por exemplo usar apenas para alterar o `storeAdapter`.

**Variáveis de ambiente:**

| Nome           | Tipo                                   | Obrigatório |
|-------------   |-------------------------------------   |-------------|
| `ME_VERSION`   | `1\|2`                                 | Sim         |
| `ENVIRONMENT`  | `production\|development\|temporary`   | Sim         |

### Dica
O path `'hub'` quando utilizado para importação `import { ... } from 'hub/vuex'` ou `import { ... } from 'hub/pinia'` é criado via alias, então é perdido todo o autocomplete/intellisense do vscode, para contornar isto, dentro do `jsconfig.json`, adicione:

**pinia:**
```json
"compilerOptions": {
  "baseUrl": ".",
  "paths": {
    "hub/pinia": ["node_modules/@bildvitta/quasar-app-extension-hub/src/globals/pinia/index.js"]
  }
}
```

**vuex:**
```json
"compilerOptions": {
  "baseUrl": ".",
  "paths": {
    "hub/vuex": ["node_modules/@bildvitta/quasar-app-extension-hub/src/globals/vuex/index.js"]
  }
}
```

Pronto, agora ao importar vai aparecer todas possíveis opções a serem importadas, e o JSDOC irá funcionar.

## Usando com Vuex
Por padrão a store de controle de estado é utilizando vuex, como estamos dando compatibilidade tanto para pinia quando para vuex, não existem `mutations` dentro da nossa store, uma vez que mutations não existem no `pinia`, por conta disto quando utilizar vuex é necessário desativar o modo `strict`, caso contrario vai aparecer vários erros de alteração de `state` fora de `mutations`, entre no `index.js` do `store` e desabilite, por exemplo:

```js
export default store(function (/* { ssrContext } */) {
  const Store = createStore({
    modules: {
      // example
    },

    strict: false // Aqui desativamos o strict!!!
  })

  return Store
})
```

Pronto, agora podemos utilizar nossa extensão com `vuex`.

Usando store do vuex:
```js
import { mapState } from 'vuex'

...mapState('hub', ['user', 'accessToken'])

// ou

// esta forma de utilizar é a MENOS recomendada
this.$store.state.hub.user
this.$store.state.hub.accessToken
```

## Usando com Pinia
Caso não exista o arquivo `hub.config.js`, crie um na raiz da aplicação e adicione a seguinte configuração:

```js
// hub.config.js
export default {
  storeAdapter: 'pinia'
}
```

Usando store do pinia:
```js
import { hubStore } from 'hub/pinia'

const hub = hubStore()

hub.user // retorna o usuário caso exista
hub.accessToken // retorna o accessToken caso existe, e assim por diante...

// ou

// esta forma de utilizar é a MENOS recomendada
this.$piniaStore.hub.user
this.$piniaStore.hub.accessToken
```

Para mais detalhes de como utilizar uma store do Pinia, clique [aqui](https://pinia.vuejs.org/).

## Estrutura da store (pinia ou vuex)
A store gerada contém a seguinte estrutura abaixo, independente se utilizar pinia ou vuex:

### State
- accessToken
- user

### Getters
- hasAccessToken
- hasUser
- userPermissions

### Actions
- clear
- callback
- getUser
- login
- logout
- refresh
- getUserMeURL
- setAccessToken

## Validação das rotas

Para a validação das rotas, será necessário adicionar no objeto correspondente a rota o seguinte trecho de código: `meta: { requiresAuth: true }`.

Ele poderá ser adicionado diretamente na raiz, assim atribuindo a validação nas rotas filhas.

## Endpoints

Esta extensão comunica-se apenas com a aplicação servidor diretamente ligada ao projeto, que deve possuir os seguintes _endpoints_:

| Endpoint | Método | Parâmetros | Retorno | Descrição |
|----------|--------|------------|---------|-----------|
| `/users/me?version={process.env.ME_VERSION}` | `GET` | | `{ user: { ... } }` | Busca os dados do usuário autenticado. |
| `/auth/callback` | `GET` | `code` e `state`: Chaves do Hub. | `{ accessToken: '...' }` | Irá retornar o JWT. |
| `/auth/login` | `GET` | `url`: Endereço de _callback_. | `{ loginUrl: '...' }` | Busca o endereço de autenticação. |
| `/auth/logout` | `GET` | `url`: Endereço de _callback_. | `{ logoutUrl: '...' }` | Busca o endereço de desconexão. |
| `/auth/refresh` | `GET` | | `{ accessToken: '...' }` | Irá retornar um novo JWT. |

## Eventos

É possível solicitar o `accessToken` e `user` através do [window.postMessage](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage) (muito útil para utilizar com PWA).

- solicitar `accessToken` na aplicação:
  ```js
  // aqui você solicita o accessToken
  window.postMessage({ type: 'requestAccessToken' })

  // aqui você recebe a solicitação do accessToken
  window.addEventListener('message', ({ data }) => {
    data.type // responseAccessToken
    data.accessToken // accessToken atual
  })
  ```

- solicitar `user` na aplicação:
  ```js
  // aqui você solicita o user
  window.postMessage({ type: 'requestUser' })

  // aqui você recebe a solicitação do user
  window.addEventListener('message', ({ data }) => {
    data.type // responseUser
    data.user // user atual
  })
  ```

- Evento que retorna toda vez que o `user` é atualizado (users/me):
  ```js
  
  window.addEventListener('message', ({ data }) => {
    data.type // updateUser
    data.user // user atualizado
  })
  ```

- Evento que retorna toda vez que o `accessToken` é atualizado:
  ```js
  window.addEventListener('message', ({ data }) => {
    data.type // updateAccessToken
    data.accessToken // token atualizado
  })
  ```

## Composables
É possível importar o composable `useCan` e `useAppCan` para utilizar com Composition API, existem 2 opções, para o pinia e para o vuex:

```js
import { useCan, useAppCan } from 'hub/vuex'

const { can, canAny } = useCan()

const {
  can,
  canList,
  canCreate,
  canByPermission,
  canEdit,
  canDelete,
  canShow
} = useAppCan()
```

```js
import { useCan } from 'hub/pinia'

const { can, canAny, useAppCan } = useCan()

const {
  can,
  canList,
  canCreate,
  canByPermission,
  canEdit,
  canDelete,
  canShow
} = useAppCan()
```

Os métodos de permissionamento, irão olhar para a chave `companyPermissions` dentro do `user` (recebido do `/me`).
A chave se trata de um objeto no qual retorna a `key` é o `UUID` da company em questão e seu valor é um array com a lista de permissões do usuário naquela company.
Ex:
```js
companyPermissions = {
  'ebde8a05-fe11-44ad-9b3a-39dee841c83b': [
    'permission.list',
    'otherPermission.list'
  ]
}
```

As permissões internamente são convertidas para `camelCase`, tanto a action quanto a entidade em questão, então para utilização do composable podemos utilizar a `entity` para facilitar o uso. Exemplo de uso:
```js
can('otherPermission', { action: 'viewContract' })
```

## Chat com IA (assistente)

Página de chat com IA que abre em overlay a partir de um botão no menu lateral. A parte visual é o `QasChat` do Asteroid (`>= 4.0.0-beta.5`). A extensão liga o componente às rotas de conversa (na base URL do produto) e ao Worker do chat, que é quem chama a IA.

Só aparece para super usuário ou para quem tem a permissão `hub.mcp_access` na empresa mãe atual (`companyPermissions` do `/me`).

### Ativando em um módulo

**1. Ligar no `hub.config.js`:**

```js
export default {
  // ...
  chat: {
    enabled: true,
    module: 'vendas', // hub | vendas | crm | cadastros | minutas | relacionamento | assistencia
    apiUrl: '' // opcional; padrão: SERVER_BASE_URL (ou a env CHAT_API_URL)
  }
}
```

O Worker é escolhido pelo `ENVIRONMENT` que o front já define: `local` usa o Worker da máquina (`http://localhost:8787`); os outros ambientes usam o Worker publicado, único para todos. Para forçar outro endereço, informe `chat.workerUrl`. Sem URL, o chat fica desligado (aviso no console), sem afetar o resto do app.

Enquanto o back não tem as rotas de conversa, use `apiUrl: 'http://localhost:8787/mock-api'` (back simulado do Worker) ou a env `CHAT_API_URL`, declarada no `defineEnv` do `quasar.config.js`.

**2. Adicionar a rota** nos `children` da rota do layout principal (`src/router/routes.js`):

```js
import { createChatRoutes } from 'hub/chat'

const routes = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      ...createChatRoutes(),
      // ...rotas atuais
    ]
  }
]
```

**3. Colocar o botão no menu** (`src/layouts/MainLayout.vue`), pela prop `bottomListItems` do `QasAppMenu`:

```js
import { useHubChat } from 'hub/chat'

const { chatMenuItems } = useHubChat()

const appMenuProps = computed(() => ({
  // ...props atuais
  bottomListItems: [...chatMenuItems.value]
}))
```

Em options API, chame `useHubChat()` dentro do `setup()` e devolva `chatMenuItems`.

### No nave-hub-client (sem a extensão)

Instale o pacote só como dependência (`npm i @appnave/quasar-app-extension-hub`, sem `quasar ext add`) e importe de `@appnave/quasar-app-extension-hub/chat`:

```js
// src/boot/chat.js
import { createChat } from '@appnave/quasar-app-extension-hub/chat'

export default ({ app }) => {
  const store = useAuthStore() // store do próprio front

  app.use(createChat({
    apiUrl: import.meta.env.SERVER_BASE_URL,
    module: 'hub',
    getToken: () => store.accessToken,
    getUser: () => store.user
  }))
}
```

A rota (`createChatRoutes({ requiresAuth: true })`) e o botão (`useHubChat`) seguem os passos 2 e 3.

### O que fica disponível em `hub/chat`

| Export | Para quê |
| --- | --- |
| `createChat(options)` | Plugin com a configuração (`apiUrl`, `module`, `getToken`, `getUser`, `workerUrl?`, `environment?`, `shortcuts?`) |
| `createChatRoutes(meta?)` | Rota `HubChat` em `/assistente/:chatId?`, com `meta.useOverlay`; sem chat ligado ou sem permissão, redireciona para `/` |
| `useHubChat()` | `chatMenuItems` (vazio sem permissão), `canUseChat` e `openChat()` |
| `useChatSession()` | Estado e ações da página, para montar uma tela própria |
| `canUseChat(user)` | Regra de permissão do chat |
| `HubChatPage` | A página pronta |

A pasta `src/chat` não importa nada do boot nem da store da extensão: tudo chega pelo `createChat`.

## Funções globais

Esta extensão também verifica se o usuário possui ou não permissões para visualizar o conteúdo com a função `$can`
A função verifica no retorno do usuário logado, se ele possui ou não privilégios atrelados à chamada do `/me` salvo na storage

`$can('permissionName.permissionAction', 'id')`

`permissionName` = Nome da permissão em questão
`permissionAction` = Ação da permissão
`id` = Chave única da entidade (não obrigatório), necessário quando existe a verificação de um item especifico

ex.: `$can('realState.create')` -> Verifica se o usuário possui permissões de criação de empreendimento
ex. 2: `$can('realState.show`, realStateId)` -> Verifica se o usuário possui permissão para ver o empreendimento de id `realStateId`

Obs.: Caso o usuário tenha permissões de verificar `todas as entidades`, ele terá um wildcard `*`.
Obs. 2: Essa função também verifica se o usuário é superuser, caso positivo, ira retornar sempre `true`

**Observação importante:**
Não existe uma função global para o composable `useAppCan`, para isto, quando utilizado em options api, continue utilizando o composable, exemplo:
```js
import { useAppCan } from 'hub/vuex'

export default {
  name: 'XPTO',

  data () {
    permission: useAppCan()
  },

  created () {
    ...

    if (this.permission.canList('xpto')) ...
  }
}
```

## Contribuindo

Com este repositório em sua máquina, basta instalar a extensão apontando o diretório local de dentro de uma aplicação Quasar, por exemplo:

```bash
$ npm i -D file://../quasar-app-extension-hub
```

Ainda que dispensável para esta extensão, você pode invocar o arquivo de instalação executando o comando:

```bash
$ quasar ext invoke @bildvitta/hub
```

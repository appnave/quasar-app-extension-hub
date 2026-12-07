export default {
  /**
   * @type {boolean=true} hasAsteroid - usado caso tenha extensão @bildvitta/asteroid instalada na aplicação.
   */
  hasAsteroid: true,

  /**
   * @type {string='Forbidden'} forbiddenRouteName - usado para definir o nome da rota da pagina de erro 404 (Forbidden)
   */
  forbiddenRouteName: 'Forbidden',

  /**
   * @type {'vuex'|'pinia'} storeAdapter - usado para definir qual store esta utilizando na aplicação "vuex" ou "pinia"
   */
  storeAdapter: 'vuex',

  development: {
    localhost: {
      /**
       * @type {boolean=true} useAutomaticLogin - usado para definir se o login automático sera feito
       */
      useAutomaticLogin: true,

      /**
       * @type {'temporary'|'development'} environment - flag para definir o ambiente
       */
      environment: 'development',

      /**
       * @type {string} url - url do ambiente a ser acessado
       */
      url: ''
    },

    preview: {
      /**
       * @type {boolean=true} useAutomaticLogin - usado para definir se o login automático sera feito
       */
      useAutomaticLogin: true,

      /**
       * @type {'temporary'|'development'} environment - flag para definir o ambiente
       */
      environment: '',

      /**
       * @type {string} url - url do ambiente a ser acessado
       */
      url: ''
    }
  },

  /**
   * Chat com IA (assistente). Desligado por padrão.
   */
  chat: {
    /**
     * @type {boolean=false} enabled - liga o boot do chat (rota e item do menu continuam no módulo)
     */
    enabled: false,

    /**
     * @type {'hub'|'vendas'|'crm'|'cadastros'|'minutas'|'relacionamento'|'assistencia'} module - módulo gravado na conversa
     */
    module: '',

    /**
     * @type {string} workerUrl - opcional. Padrão: Worker local (ENVIRONMENT=local) ou o Worker publicado.
     */
    workerUrl: '',

    /**
     * @type {string} apiUrl - base URL das rotas de conversa. Padrão: `SERVER_BASE_URL`. A env `CHAT_API_URL` tem prioridade.
     */
    apiUrl: ''
  },

  /**
   * @type {object} defaultFilters - usado para deixar dinâmico e personalizável o filtro padrão salvo no storage.
   */
  defaultFilters: {}
}

import _ from 'lodash'

const CONFIG_STORAGE_KEY = 'RSSANT_CONFIG'
const CONFIGS = {
  DEBUG: { defaultValue: false },
  PWA_ENABLE: { defaultValue: false },
  HELP_READED: { defaultValue: false },
  AGENT_READED: { defaultValue: false },
  AI_READING_SKIPPED: { defaultValue: false },
  READING_FONT_SIZE: { defaultValue: 15 },
  HAS_LOGIN_HISTORY: { defaultValue: false },
  VIP_NOTICED_TIMESTAMP: { defaultValue: 0 },
  LOGIN_TOKEN: { defaultValue: null },
  STORY_ORDER: { defaultValue: 'old_first' },
  ARTICLE_LIST_CONTENT: { defaultValue: 'title' },
}

const localConfig = (function() {
  const storage = window.localStorage
  const self = {
    enable: !_.isNil(storage),
    _cache: null,
    _load() {
      let config = {}
      let configData = storage.getItem(CONFIG_STORAGE_KEY)
      if (!_.isNil(configData)) {
        try {
          config = JSON.parse(configData)
        } catch (ex) {
          // eslint-disable-next-line no-console
          console.error('Load local config failed: ' + ex)
          self.clear()
        }
      }
      return _.defaultTo(config, {})
    },
    clear() {
      if (!self.enable) {
        return
      }
      self._cache = {}
      storage.removeItem(CONFIG_STORAGE_KEY)
    },
    get(key, defaultValue) {
      if (!self.enable) {
        return defaultValue
      }
      if (_.isNil(self._cache)) {
        self._cache = self._load()
      }
      return _.defaultTo(self._cache[key], defaultValue)
    },
    set(key, value) {
      if (!self.enable) {
        return
      }
      let config = self._load()
      config[key] = value
      storage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config))
      self._cache = config
    },
  }

  /** all configs */
  _.forOwn(CONFIGS, (item, key) => {
    self[key] = {
      get() {
        return self.get(key, item.defaultValue)
      },
      set(value) {
        self.set(key, value)
      },
    }
  })

  return self
})()

export default localConfig

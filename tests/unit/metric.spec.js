import { expect } from 'chai'
import { reportEvent } from '@/plugin/metric'

describe('plugin/metric', () => {
  let rumCalls
  let hmtCalls

  beforeEach(() => {
    rumCalls = []
    hmtCalls = []
    window.aegis = { reportEvent: (payload) => rumCalls.push(payload) }
    window._hmt = { push: (args) => hmtCalls.push(args) }
    window.__RSSANT_RUM_QUEUE = []
  })

  afterEach(() => {
    window.aegis = null
    window._hmt = null
    window.__RSSANT_RUM_QUEUE = []
  })

  it('现有事件同时分发给 RUM 与百度', () => {
    reportEvent('AI_READ_OPEN', 'welcome')
    reportEvent('AI_READ_COPY')
    reportEvent('REGISTER')
    reportEvent('LOGIN_PWA')
    reportEvent('VISIT_VIP_HOME')
    expect(rumCalls).to.deep.equal([
      { name: 'AI_READ_OPEN', ext2: 'welcome' },
      { name: 'AI_READ_COPY' },
      { name: 'REGISTER' },
      { name: 'LOGIN_PWA' },
      { name: 'VISIT_VIP_HOME' },
    ])
    expect(hmtCalls).to.deep.equal([
      ['_trackEvent', 'metric', 'AI_READ_OPEN'],
      ['_trackEvent', 'metric', 'AI_READ_COPY'],
      ['_trackEvent', 'metric', 'REGISTER'],
      ['_trackEvent', 'metric', 'LOGIN_PWA'],
      ['_trackEvent', 'metric', 'VISIT_VIP_HOME'],
    ])
  })

  it('单个 provider 抛错不影响其他 provider', () => {
    window._hmt = {
      push: () => {
        throw new Error('baidu failed')
      },
    }
    reportEvent('REGISTER')
    expect(rumCalls).to.deep.equal([{ name: 'REGISTER' }])
  })

  it('Aegis 未就绪时事件进入队列', () => {
    window.aegis = null
    reportEvent('REGISTER')
    reportEvent('AI_READ_OPEN', 'entry')
    expect(window.__RSSANT_RUM_QUEUE).to.deep.equal([
      { name: 'REGISTER' },
      { name: 'AI_READ_OPEN', ext2: 'entry' },
    ])
  })
})

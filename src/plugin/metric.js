import _ from 'lodash'

function _sendRumEvent(name, ext2, ext3) {
  const payload = { name }
  if (!_.isNil(ext2) && ext2 !== '') {
    payload.ext2 = ext2
  }
  if (!_.isNil(ext3) && ext3 !== '') {
    payload.ext3 = ext3
  }
  const aegis = window.aegis
  if (!_.isNil(aegis) && typeof aegis.reportEvent === 'function') {
    aegis.reportEvent(payload)
    return
  }
  if (_.isNil(window.__RSSANT_RUM_QUEUE)) {
    window.__RSSANT_RUM_QUEUE = []
  }
  window.__RSSANT_RUM_QUEUE.push(payload)
}

function _sendEvent(name, ext2, ext3) {
  const providers = [
    () => {
      if (!_.isNil(window.plausible)) {
        // https://docs.plausible.io/custom-event-goals/
        window.plausible(name)
      }
    },
    () => {
      if (!_.isNil(window._paq)) {
        // https://matomo.org/docs/event-tracking/
        window._paq.push(['trackEvent', 'metric', name, 1])
      }
    },
    () => {
      if (!_.isNil(window._hmt)) {
        // https://tongji.baidu.com/ 事件分析
        window._hmt.push(['_trackEvent', 'metric', name])
      }
    },
    () => {
      if (!_.isNil(window.ga)) {
        // https://developers.google.com/analytics/devguides/collection/analyticsjs/events
        window.ga('send', 'event', {
          eventCategory: 'metric',
          eventAction: name,
          eventLabel: '',
        })
      }
    },
    () => _sendRumEvent(name, ext2, ext3),
  ]
  providers.forEach((send) => {
    try {
      send()
    } catch (ex) {
      // eslint-disable-next-line no-console
      console.log(`send event failed: ${ex}`)
    }
  })
}

export function reportEvent(name, ext2, ext3) {
  try {
    _sendEvent(name, ext2, ext3)
  } catch (ex) {
    // eslint-disable-next-line no-console
    console.log(`reportEvent failed: ${ex}`)
  }
}

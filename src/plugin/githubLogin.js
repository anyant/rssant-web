import { reportEvent } from '@/plugin/metric'

const LOGIN_SOURCE_KEY = 'RSSANT_GITHUB_LOGIN_SOURCE'

// 点击 GitHub 登录时记录发起页，供 OAuth 回调回到站点后识别来源页面。
export function startGithubLogin() {
  const source = window.location.pathname
  reportEvent('LOGIN_GITHUB_START', source)
  try {
    window.sessionStorage.setItem(LOGIN_SOURCE_KEY, source)
  } catch (ex) {
    // sessionStorage 不可用时只影响回调事件的来源页，不阻塞登录跳转
  }
}

// OAuth 回调成功带回 login_token 后记录回跳事件，不携带 token 值。
export function finishGithubLogin() {
  let source = null
  try {
    source = window.sessionStorage.getItem(LOGIN_SOURCE_KEY)
    window.sessionStorage.removeItem(LOGIN_SOURCE_KEY)
  } catch (ex) {
    // sessionStorage 不可用时回调事件不带来源页
  }
  reportEvent('LOGIN_GITHUB_CALLBACK', source)
}

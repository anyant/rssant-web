import { expect } from 'chai'
import { startGithubLogin, finishGithubLogin } from '@/plugin/githubLogin'

describe('plugin/githubLogin', () => {
  let rumCalls
  let originalPathname

  beforeEach(() => {
    rumCalls = []
    window.aegis = { reportEvent: payload => rumCalls.push(payload) }
    window.sessionStorage.clear()
    originalPathname = window.location.pathname
  })

  afterEach(() => {
    window.history.replaceState(null, '', originalPathname)
    window.aegis = null
    window.sessionStorage.clear()
  })

  function visit(pathname) {
    window.history.replaceState(null, '', pathname)
  }

  it('发起 GitHub 登录时记录发起页，回调时带上来源页', () => {
    visit('/register')
    startGithubLogin()
    expect(rumCalls).to.deep.equal([{ name: 'LOGIN_GITHUB_START', ext2: '/register' }])
    finishGithubLogin()
    expect(rumCalls).to.deep.equal([
      { name: 'LOGIN_GITHUB_START', ext2: '/register' },
      { name: 'LOGIN_GITHUB_CALLBACK', ext2: '/register' },
    ])
    expect(window.sessionStorage.getItem('RSSANT_GITHUB_LOGIN_SOURCE')).to.equal(null)
  })

  it('回调来源按最近一次发起的页面区分', () => {
    visit('/login')
    startGithubLogin()
    finishGithubLogin()
    expect(rumCalls[1]).to.deep.equal({ name: 'LOGIN_GITHUB_CALLBACK', ext2: '/login' })
  })

  it('没有发起来源时仍上报回调事件且不带 ext2', () => {
    visit('/')
    finishGithubLogin()
    expect(rumCalls).to.deep.equal([{ name: 'LOGIN_GITHUB_CALLBACK' }])
  })
})

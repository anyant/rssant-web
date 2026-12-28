import { expect } from 'chai'
import { userStore } from '@/store/user'
import { API } from '@/plugin/api'
import localConfig from '@/plugin/localConfig'

describe('user/login event', () => {
  let rumCalls
  let originalPathname
  let originalLoginApi

  beforeEach(() => {
    rumCalls = []
    window.aegis = { reportEvent: payload => rumCalls.push(payload) }
    window.localStorage.clear()
    localConfig.clear()
    userStore.loading.reset()
    originalPathname = window.location.pathname
    originalLoginApi = API.user.login
  })

  afterEach(() => {
    API.user.login = originalLoginApi
    window.aegis = null
    window.history.replaceState(null, '', originalPathname)
    window.localStorage.clear()
    localConfig.clear()
    userStore.loading.reset()
  })

  function visit(pathname) {
    window.history.replaceState(null, '', pathname)
  }

  function stubLoginSuccess() {
    API.user.login = async () => ({ token: 'secret-token', nickname: 'tester' })
  }

  function loginEvents() {
    return rumCalls.filter(event => event.name === 'LOGIN')
  }

  it('登录页邮箱密码登录成功上报 LOGIN 且只带入口路径', async () => {
    visit('/login')
    stubLoginSuccess()
    await userStore.login({ account: 'user@example.com', password: 'secret-password' })
    expect(loginEvents()).to.deep.equal([{ name: 'LOGIN', ext2: '/login' }])
    const payloadText = JSON.stringify(loginEvents())
    expect(payloadText).to.not.include('secret-password')
    expect(payloadText).to.not.include('secret-token')
    expect(payloadText).to.not.include('user@example.com')
  })

  it('注册页注册成功后自动登录上报 LOGIN 且入口为 /register', async () => {
    visit('/register')
    stubLoginSuccess()
    await userStore.login({ account: 'user@example.com', password: 'secret-password' })
    expect(loginEvents()).to.deep.equal([{ name: 'LOGIN', ext2: '/register' }])
  })

  it('路由守卫无参 token 校验成功不上报 LOGIN', async () => {
    visit('/login')
    stubLoginSuccess()
    await userStore.login()
    expect(rumCalls).to.deep.equal([])
  })

  it('登录失败不上报 LOGIN', async () => {
    visit('/login')
    API.user.login = async () => {
      throw new Error('账号或密码错误')
    }
    let error = null
    try {
      await userStore.login({ account: 'user@example.com', password: 'wrong-password' })
    } catch (ex) {
      error = ex
    }
    expect(error).to.be.an('error')
    expect(rumCalls).to.deep.equal([])
  })
})

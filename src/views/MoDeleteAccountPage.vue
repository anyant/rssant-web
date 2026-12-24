<template>
  <MoLayout header border solo>
    <MoBackHeader center-title>
      <template v-slot:title>注销账号</template>
    </MoBackHeader>
    <div class="main delete-page">
      <template v-if="pageState === 'loading'">
        <div class="state-block">
          <div class="loading-text">正在加载账号信息…</div>
        </div>
      </template>
      <template v-else-if="pageState === 'login_required'">
        <div class="state-block">
          <div class="state-title">请先登录</div>
          <div class="state-desc">
            <div>登录后才能注销账号。</div>
            <div>如果账号已注销，原注册邮箱可以重新注册新账号。</div>
          </div>
        </div>
        <div class="action-area">
          <MoAntGreenButton class="primary-outline" @click="goLogin">去登录</MoAntGreenButton>
        </div>
      </template>
      <template v-else-if="pageState === 'success'">
        <div class="state-block">
          <div class="state-title">账号已注销</div>
          <div class="state-desc">
            <div>账号已注销，无法再登录。</div>
            <div>原注册邮箱可以重新注册新账号。</div>
          </div>
        </div>
        <div class="action-area">
          <MoAntGreenButton class="primary-outline" @click="goHome">返回首页</MoAntGreenButton>
        </div>
      </template>
      <template v-else-if="pageState === 'error'">
        <div class="state-block">
          <div class="state-title">{{ errorTitle }}</div>
          <div class="state-desc">{{ errorText }}</div>
        </div>
        <div class="action-area">
          <MoAntGreenButton v-if="errorRetry" class="primary-outline" @click="loadInfo">重试</MoAntGreenButton>
          <MoAntGreenButton v-else class="primary-outline" @click="goAccount">返回设置</MoAntGreenButton>
        </div>
      </template>
      <template v-else>
        <div class="account-section">
          <div class="account-label">当前账号</div>
          <div class="account-name">{{ accountName }}</div>
          <div v-for="(hint, index) in accountHints" :key="index" class="account-hint">{{ hint }}</div>
        </div>
        <div class="section">
          <div class="section-title">注销后无法恢复</div>
          <ul class="delete-list">
            <li>账号无法再登录，原注册邮箱可以重新注册新账号</li>
            <li>订阅、收藏、阅读记录和发布配置永久删除</li>
            <li>发布页会同时关闭</li>
            <li>如有未到期会员，会员权益同时失效</li>
          </ul>
          <div class="tip">如需保留订阅和收藏，请先导出。</div>
        </div>
        <template v-if="method === 'none'">
          <div class="section">
            <div class="section-title">无法自助注销</div>
            <div class="verify-hint">
              <div>当前账号没有可用邮箱，请发邮件到 guyskk@anyant.com 联系我们注销。</div>
            </div>
          </div>
          <div class="action-area">
            <MoAntGreenButton class="primary-outline" @click="goAccount">返回设置</MoAntGreenButton>
          </div>
        </template>
        <template v-else>
          <div class="trigger-section">
            <mu-button
              full-width
              class="button-trigger"
              :color="antRed"
              @click="openDialog"
            >注销账号</mu-button>
          </div>
        </template>
      </template>
    </div>
    <mu-dialog
      v-if="pageState === 'ready' && (method === 'email_code' || method === 'github')"
      class="delete-account-dialog"
      title="注销账号"
      :open.sync="isDialogOpen"
      :overlay-close="false"
    >
      <div class="dialog-body">
        <template v-if="method === 'email_code'">
          <div class="verify-hint">
            <div>{{ codeSent ? '验证码已发送至 ' : '验证码将发送至 ' }}{{ email }}，</div>
            <div>10 分钟内有效。</div>
          </div>
          <div class="code-row">
            <mu-text-field
              v-model="code"
              class="code-input"
              placeholder="请输入 6 位验证码"
              :disabled="isSubmitting"
              @input="onCodeInput"
            ></mu-text-field>
            <mu-button
              class="send-button"
              flat
              :color="antGreen"
              :disabled="countdown > 0 || isSendingCode || isSubmitting"
              data-mu-loading-size="20"
              v-loading="isSendingCode"
              @click="onSendCode"
            >{{ sendButtonText }}</mu-button>
          </div>
          <div v-if="errorText" class="error-text">{{ errorText }}</div>
        </template>
        <template v-else>
          <div class="verify-hint">
            <template v-if="githubLogin || username">
              <div>请重新授权绑定的 GitHub 账号 {{ githubLogin || username }}，</div>
              <div>确认是你本人操作。</div>
            </template>
            <div v-else>请重新授权当前账号绑定的 GitHub 账号，确认是你本人操作。</div>
          </div>
          <div v-if="githubVerified" class="verified-text">
            <fa-icon icon="check" />
            <span>GitHub 身份已验证，<br />请在 10 分钟内确认注销。</span>
          </div>
          <MoAntGreenButton
            v-else
            class="github-button"
            :disabled="isStartingGithub || isSubmitting"
            @click="onVerifyGithub"
          ><fa-icon icon="fab/github" /><span class="github-text">{{ isStartingGithub ? '正在跳转…' : '用 GitHub 验证身份' }}</span></MoAntGreenButton>
          <div v-if="errorText" class="error-text">{{ errorText }}</div>
        </template>
        <div class="dialog-actions">
          <MoAntGreenButton
            class="dialog-button dialog-cancel"
            :disabled="isBusy"
            @click="closeDialog"
          >取消</MoAntGreenButton>
          <mu-button
            class="dialog-button dialog-confirm"
            :color="antRed"
            :disabled="!canConfirm || isBusy"
            data-mu-loading-size="24"
            v-loading="isSubmitting"
            @click="onConfirmDelete"
          >确认注销账号</mu-button>
        </div>
      </div>
    </mu-dialog>
  </MoLayout>
</template>

<script>
import MoLayout from '@/components/MoLayout'
import MoBackHeader from '@/components/MoBackHeader'
import MoAntGreenButton from '@/components/MoAntGreenButton'
import { antRed, antGreen } from '@/plugin/common'
import { userStore } from '@/store/user'

export default {
  name: 'MoDeleteAccountPage',
  components: { MoLayout, MoBackHeader, MoAntGreenButton },
  data() {
    return {
      antRed,
      antGreen,
      pageState: 'loading',
      method: null,
      email: '',
      username: '',
      githubLogin: '',
      githubVerified: false,
      code: '',
      codeSent: false,
      countdown: 0,
      isSendingCode: false,
      isStartingGithub: false,
      isSubmitting: false,
      errorText: null,
      errorTitle: null,
      errorRetry: false,
      isDialogOpen: false,
      timer: null,
      githubMarker: null,
    }
  },
  computed: {
    accountName() {
      if (this.method === 'github') {
        return this.email || this.githubLogin || this.username
      }
      return this.email || this.username
    },
    accountHints() {
      const hints = []
      if (this.githubLogin) {
        hints.push('GitHub：' + this.githubLogin)
      }
      if (this.username && this.username !== this.email && this.username !== this.githubLogin) {
        hints.push('用户名：' + this.username)
      }
      return hints
    },
    sendButtonText() {
      if (this.isSendingCode) {
        return '发送中'
      }
      if (this.countdown > 0) {
        return '重新发送 (' + this.countdown + 's)'
      }
      if (this.codeSent) {
        return '重新发送'
      }
      return '发送验证码'
    },
    canConfirm() {
      if (this.method === 'email_code') {
        return /^\d{6}$/.test(this.code)
      }
      if (this.method === 'github') {
        return this.githubVerified
      }
      return false
    },
    isBusy() {
      return this.isSendingCode || this.isStartingGithub || this.isSubmitting
    },
  },
  created() {
    const marker = this.$route.query.github
    if (marker) {
      this.githubMarker = marker
      window.history.replaceState(window.history.state, '', '/delete-account')
    }
    this.loadInfo()
  },
  beforeDestroy() {
    this.stopCountdown()
  },
  methods: {
    async loadInfo() {
      this.pageState = 'loading'
      this.errorText = null
      this.errorRetry = false
      try {
        const data = await userStore.getDeleteAccountInfo()
        this.method = data.method || 'none'
        this.email = data.email || ''
        this.username = data.username || ''
        this.githubLogin = data.github_login || ''
        this.githubVerified = !!data.github_verified
        this.codeSent = !!data.code_sent
        this.countdown = data.retry_after || 0
        if (this.countdown > 0) {
          this.startCountdown()
        }
        this.pageState = 'ready'
        if (this.githubMarker === 'mismatch' && this.method === 'github') {
          this.errorText = 'GitHub 账号与当前账号不一致，请使用原绑定的 GitHub 账号重新验证。'
        } else if (this.githubMarker === 'failed' && this.method === 'github') {
          this.errorText = 'GitHub 验证未完成，请重试。'
        } else if (this.githubMarker === 'verified' && this.method === 'github' && !this.githubVerified) {
          this.errorText = 'GitHub 验证已过期，请重新验证。'
        }
        if (this.method === 'github' && this.githubMarker) {
          this.isDialogOpen = true
        }
        this.githubMarker = null
      } catch (error) {
        const response = error.response
        if (response && (response.status === 401 || response.status === 403)) {
          this.isDialogOpen = false
          this.pageState = 'login_required'
          return
        }
        const data = (response && response.data) || {}
        if (data.code === 'DELETE_ADMIN_DISABLED') {
          this.errorTitle = '无法注销'
          this.errorText = data.message || '管理员账号不能自助注销，请联系作者处理'
          this.errorRetry = false
        } else {
          this.errorTitle = '无法加载账号信息'
          this.errorText = data.message || '请检查网络后重试。'
          this.errorRetry = true
        }
        this.pageState = 'error'
      }
    },
    onCodeInput(value) {
      this.code = String(value || '').replace(/\D/g, '').slice(0, 6)
    },
    async onSendCode() {
      if (this.isSendingCode || this.countdown > 0 || this.isSubmitting) {
        return
      }
      this.isSendingCode = true
      this.errorText = null
      try {
        const data = await userStore.requestDeleteCode()
        if (data && data.email) {
          this.email = data.email
        }
        this.codeSent = true
        this.code = ''
        this.countdown = 60
        this.startCountdown()
      } catch (error) {
        const response = error.response
        if (response && (response.status === 401 || response.status === 403)) {
          this.isDialogOpen = false
          this.pageState = 'login_required'
          return
        }
        const data = (response && response.data) || {}
        if (data.retry_after) {
          this.countdown = data.retry_after
          this.startCountdown()
        }
        this.errorText = data.message || '验证码邮件发送失败，请稍后重试'
      } finally {
        this.isSendingCode = false
      }
    },
    async onVerifyGithub() {
      if (this.isStartingGithub || this.isSubmitting) {
        return
      }
      this.isStartingGithub = true
      this.errorText = null
      try {
        const data = await userStore.startGithubDeleteVerify()
        if (!data || !data.url) {
          throw new Error('missing url')
        }
        window.location.assign(data.url)
      } catch (error) {
        const response = error.response
        if (response && (response.status === 401 || response.status === 403)) {
          this.isDialogOpen = false
          this.pageState = 'login_required'
          return
        }
        const data = (response && response.data) || {}
        this.errorText = data.message || 'GitHub 验证启动失败，请稍后重试'
        this.isStartingGithub = false
      }
    },
    async onConfirmDelete() {
      if (!this.canConfirm || this.isSubmitting) {
        return
      }
      this.isSubmitting = true
      this.errorText = null
      try {
        const params = this.method === 'email_code' ? { code: this.code } : {}
        await userStore.confirmDeleteAccount(params)
        this.stopCountdown()
        userStore.clearLocalLogin()
        this.isDialogOpen = false
        this.pageState = 'success'
      } catch (error) {
        const response = error.response
        if (response && (response.status === 401 || response.status === 403)) {
          this.isDialogOpen = false
          this.pageState = 'login_required'
          return
        }
        const data = (response && response.data) || {}
        if (data.code === 'DELETE_GITHUB_VERIFICATION_EXPIRED' || data.code === 'DELETE_GITHUB_NOT_VERIFIED') {
          this.githubVerified = false
        }
        this.errorText = data.message || '注销失败，请稍后重试'
      } finally {
        this.isSubmitting = false
      }
    },
    startCountdown() {
      this.stopCountdown()
      if (this.countdown <= 0) {
        return
      }
      this.timer = setInterval(() => {
        if (this.countdown > 0) {
          this.countdown -= 1
        }
        if (this.countdown <= 0) {
          this.stopCountdown()
        }
      }, 1000)
    },
    stopCountdown() {
      if (this.timer) {
        clearInterval(this.timer)
        this.timer = null
      }
    },
    openDialog() {
      if (this.isDialogOpen) {
        return
      }
      this.errorText = null
      this.isDialogOpen = true
    },
    closeDialog() {
      if (this.isBusy) {
        return
      }
      this.isDialogOpen = false
      this.errorText = null
    },
    goLogin() {
      this.$router.replace('/login')
    },
    goHome() {
      this.$router.replace('/')
    },
    goAccount() {
      this.$router.replace('/account')
    },
  },
}
</script>

<style lang="less" scoped>
@import '~@/styles/common';

.main {
  padding: 16 * @pr;
  padding-bottom: 32 * @pr;
}

.delete-page {
  color: @antTextSemi;
}

.account-section {
  padding-bottom: 16 * @pr;
  border-bottom: solid 1 * @pr lighten(@antLineGrey, 3%);
}

.account-label {
  color: @antTextGrey;
  font-size: 13 * @pr;
  line-height: 1.5;
}

.account-name {
  margin-top: 4 * @pr;
  color: @antTextBlack;
  font-size: 20 * @pr;
  font-weight: bold;
  line-height: 1.4;
  word-break: break-all;
}

.account-hint {
  margin-top: 2 * @pr;
  color: @antTextGrey;
  font-size: 13 * @pr;
  line-height: 1.5;
}

.section {
  padding-top: 16 * @pr;
}

.section-title {
  color: @antTextBlack;
  font-size: 15 * @pr;
  font-weight: bold;
  margin-bottom: 8 * @pr;
}

.delete-list {
  margin: 0;
  padding-left: 20 * @pr;
  color: @antTextSemi;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
}

.delete-list li {
  margin: 4 * @pr 0;
}

.tip {
  margin-top: 8 * @pr;
  color: @antTextGrey;
  font-size: 13 * @pr;
  line-height: 1.5;
}

.verify-hint {
  color: @antTextSemi;
  font-size: 13 * @pr;
  line-height: 1.6;
}

.code-row {
  display: flex;
  align-items: flex-start;
  margin-top: 4 * @pr;
}

.code-input {
  flex: 1;
  min-width: 0;
  margin-right: 8 * @pr;
}

.code-input /deep/ .mu-text-field {
  margin-bottom: 0;
  min-height: 40 * @pr;
  padding-bottom: 0;
}

.code-input /deep/ .mu-text-field-content {
  padding-bottom: 2 * @pr;
}

.send-button {
  height: 36 * @pr;
  min-width: 96 * @pr;
  padding: 0 10 * @pr;
  font-size: 14 * @pr;
  margin-top: 4 * @pr;
  text-transform: none;
}

.error-text {
  margin-top: 6 * @pr;
  color: @antRed;
  font-size: 13 * @pr;
  line-height: 1.5;
}

.verified-text {
  display: flex;
  align-items: flex-start;
  margin-top: 8 * @pr;
  color: @antGreen;
  font-size: 14 * @pr;
  line-height: 1.5;
}

.verified-text .fa-icon {
  margin-right: 4 * @pr;
  margin-top: 2 * @pr;
}

.github-button {
  height: 36 * @pr;
  font-size: 14 * @pr;
  margin-top: 8 * @pr;
  text-transform: none;
}

.github-text {
  margin-left: 4 * @pr;
}

.trigger-section {
  padding-top: 24 * @pr;
}

.button-trigger {
  height: 40 * @pr;
  font-size: 18 * @pr;
  font-weight: bold;
  box-shadow: none;
}

.delete-account-dialog /deep/ .mu-dialog {
  width: 400 * @pr;
  max-width: calc(100vw - 32 * @pr);
}

.delete-account-dialog /deep/ .mu-dialog-title {
  font-size: 18 * @pr;
  line-height: 26 * @pr;
  font-weight: 600;
  color: @antTextSemi;
}

.dialog-body {
  color: @antTextSemi;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
}

.dialog-actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-gap: 12 * @pr;
  margin-top: 20 * @pr;
}

.dialog-actions .dialog-button {
  width: 100%;
  min-width: 0;
  height: 40 * @pr;
  font-size: 16 * @pr;
  padding: 0 8 * @pr;
  box-shadow: none;
}

.dialog-actions .dialog-confirm.disabled {
  color: #ffffff;
  background-color: lighten(@antRed, 10%);
  opacity: 0.8;
}

.state-block {
  padding-top: 64 * @pr;
  text-align: center;
}

.state-title {
  color: @antTextBlack;
  font-size: 20 * @pr;
  font-weight: bold;
  line-height: 1.4;
  margin-bottom: 12 * @pr;
}

.state-desc {
  color: @antTextSemi;
  font-size: 14 * @pr;
  line-height: 1.8;
}

.loading-text {
  color: @antTextGrey;
  font-size: 14 * @pr;
}

.action-area {
  margin-top: 28 * @pr;
  display: flex;
  justify-content: center;
  align-items: center;
}

.primary-outline {
  min-width: 120 * @pr;
}
</style>

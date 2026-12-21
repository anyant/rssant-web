<template>
  <MoLayout :header="!isWelcome" solo class="agent-layout" :class="{ 'is-welcome-layout': isWelcome }">
    <MoBackHeader v-if="!isWelcome" border>
      <template v-slot:title>用 AI 阅读</template>
    </MoBackHeader>

    <div class="agent-body" :class="{ 'no-header': isWelcome }">
      <div class="agent-scroll">
        <!-- 加载态 -->
        <div v-if="viewState === 'loading'" class="state-loading" aria-busy="true">
          <div v-if="isWelcome" class="sk sk-logo"></div>
          <div class="sk sk-title"></div>
          <div class="sk sk-preview"></div>
          <div class="sk sk-line"></div>
          <div class="sk sk-button"></div>
          <p class="loading-text">正在准备连接信息…</p>
          <div v-if="isWelcome" class="welcome-skip-inline">
            <button type="button" class="skip-btn" @click="skipWelcome">
              跳过，先用阅读界面
            </button>
          </div>
        </div>

        <!-- 无权限 / 登录失效态 -->
        <div v-else-if="viewState === 'unauth'" class="state-full" role="alert">
          <fa-icon class="state-icon" icon="exclamation-circle" :size="32" />
          <h1 class="state-title">登录状态已失效</h1>
          <p class="state-desc">请重新登录后获取 AI 阅读提示词。</p>
          <button type="button" class="primary-btn state-action-btn" @click="goLogin">
            重新登录
          </button>
        </div>

        <!-- 正常态（含欢迎引导模式与常规入口模式） -->
        <div v-else class="agent-content">
          <!-- 首屏主决策区：居中构图 -->
          <section class="hero-section">
            <!-- 欢迎模式去掉单独 header，Logo + 蚁阅居中置于标题上方 -->
            <div v-if="isWelcome" class="welcome-brand-center">
              <img class="welcome-logo" src="@/assets/rssant-logo.svg" alt="蚁阅" />
              <span class="welcome-brand-text">蚁阅</span>
            </div>

            <h1 class="hero-title">用你的 AI 读订阅</h1>

            <!-- 能力与价值卡片：回应新用户的期待与困惑，不用具体文章示例 -->
            <div class="value-card" aria-label="AI 阅读能帮你做什么">
              <div class="value-row">
                <span class="value-icon value-icon-blue" aria-hidden="true">
                  <svg viewBox="0 0 20 20">
                    <circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="1.8" />
                    <path d="M13.3 13.3L17 17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                  </svg>
                </span>
                <div class="value-text">
                  <div class="value-title">自动找源并订阅</div>
                  <div class="value-desc">不用到处找链接，告诉 AI 你的兴趣，它直接挑好公开源订上，随时可改。</div>
                </div>
              </div>
              <div class="value-row">
                <span class="value-icon value-icon-green" aria-hidden="true">
                  <svg viewBox="0 0 20 20">
                    <rect x="3" y="3.5" width="14" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.8" />
                    <path d="M6.5 8H13.5M6.5 11.5H11" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
                  </svg>
                </span>
                <div class="value-text">
                  <div class="value-title">每天定时出精选</div>
                  <div class="value-desc">AI 替你筛掉水文、提炼重点，直接在常用 AI 里看，不用天天打开网页。</div>
                </div>
              </div>
              <div class="value-row">
                <span class="value-icon value-icon-ink" aria-hidden="true">
                  <svg viewBox="0 0 20 20">
                    <path d="M4.5 5.5H15.5V12.5H8.8L5.5 15.2V12.5H4.5V5.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
                  </svg>
                </span>
                <div class="value-text">
                  <div class="value-title">用你自己的 AI</div>
                  <div class="value-desc">复制下面这段提示词发给 AI 就完成接入，手机和电脑都能用。</div>
                </div>
              </div>
            </div>

            <!-- 复制按钮上方：单行水平滚动的提示词预览条（点击可展开完整全文） -->
            <div class="prompt-strip-wrap">
              <div
                class="prompt-strip"
                role="button"
                tabindex="0"
                aria-label="横向滚动预览 AI 提示词，点击可查看完整内容"
                @click="openPromptSheet"
                @keydown.enter.prevent="openPromptSheet"
                @keydown.space.prevent="openPromptSheet"
              >
                <div class="prompt-strip-scroll">{{ singleLinePromptPreview }}</div>
                <span class="prompt-strip-fade" aria-hidden="true"></span>
                <span class="prompt-strip-more">全文</span>
              </div>
            </div>

            <!-- 唯一主按钮 -->
            <button
              type="button"
              class="primary-btn copy-btn"
              :class="{ copied: isCopied }"
              @click="copyPrompt"
            >
              <fa-icon v-if="isCopied" class="copy-btn-icon" icon="check" :size="14" />
              <span>{{ isCopied ? '已复制，去发给 AI' : '复制 AI 提示词' }}</span>
            </button>

            <!-- 复制失败时的内联错误与手动复制区 -->
            <div v-if="copyFailed" class="copy-error-box" role="alert">
              <div class="copy-error-title">无法自动写入剪贴板</div>
              <p class="copy-error-desc">请长按或全选下方提示词手动复制，再发给你的 AI。</p>
              <textarea
                ref="manualPromptRef"
                class="manual-prompt-textarea"
                :value="fullPrompt"
                readonly
                rows="6"
                aria-label="完整 AI 提示词"
                @focus="selectManualPrompt"
                @click="selectManualPrompt"
              ></textarea>
              <button type="button" class="secondary-btn retry-copy-btn" @click="copyPrompt">
                重试复制
              </button>
            </div>
          </section>

          <!-- 下方保姆级接入指导区（左对齐，参照 ezboti-gzh 工作台设计） -->
          <div class="section-divider"></div>

          <section class="guide-section">
            <h2 class="section-title">怎么发给你的 AI</h2>
            <p class="section-sub">
              手机、电脑都能用。选一个你常用的 AI，把刚才复制的提示词粘贴发给它；其他能联网执行任务的 AI 同样适用。
            </p>

            <!-- 极简 3 步示意图（无技术实现细节） -->
            <ol class="ig-steps" aria-label="接入流程">
              <li class="ig-step" :class="{ active: !isCopied }">
                <div class="ig-art" aria-hidden="true">
                  <div class="art-prompt">
                    <span class="art-line"></span>
                    <span class="art-line short"></span>
                    <span class="art-badge art-badge-green">
                      <svg viewBox="0 0 24 24">
                        <rect x="8" y="8" width="11" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2" />
                        <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="2" />
                      </svg>
                    </span>
                  </div>
                </div>
                <span class="ig-num">1</span>
                <strong>复制提示词</strong>
              </li>
              <li class="ig-arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M5 12h14m-5-5 5 5-5 5" /></svg>
              </li>
              <li class="ig-step" :class="{ active: isCopied }">
                <div class="ig-art" aria-hidden="true">
                  <div class="art-chat">
                    <div class="art-bubble">
                      <span class="art-line"></span>
                      <span class="art-line short"></span>
                    </div>
                    <span class="art-send">
                      <svg viewBox="0 0 24 24"><path d="M4 12l16-8-5 16-4-6-7-2z" /></svg>
                    </span>
                  </div>
                </div>
                <span class="ig-num">2</span>
                <strong>发给 AI</strong>
              </li>
              <li class="ig-arrow" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M5 12h14m-5-5 5 5-5 5" /></svg>
              </li>
              <li class="ig-step">
                <div class="ig-art" aria-hidden="true">
                  <div class="art-done">
                    <span class="art-check">
                      <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    </span>
                    <small>每天看精选</small>
                  </div>
                </div>
                <span class="ig-num">3</span>
                <strong>自动开始读</strong>
              </li>
            </ol>

            <!-- 4 款 AI 保姆级 Tab 指南（去掉 Claude，含豆包 / WorkBuddy / ChatGPT / DeepSeek Harness） -->
            <div class="aig-tabs" role="tablist" aria-label="选择常用的 AI">
              <button
                v-for="guide in aiGuides"
                :key="guide.id"
                type="button"
                role="tab"
                class="aig-tab"
                :class="{ active: activeGuideId === guide.id }"
                :aria-selected="activeGuideId === guide.id ? 'true' : 'false'"
                @click="activeGuideId = guide.id"
              >
                {{ guide.name }}
              </button>
            </div>

            <div class="aig-panel" role="tabpanel">
              <div class="aig-head">
                <strong>{{ currentGuide.name }}</strong>
                <span class="aig-tag">{{ currentGuide.platforms }}</span>
                <span v-if="currentGuide.hint" class="aig-tag soft">{{ currentGuide.hint }}</span>
              </div>
              <div class="aig-body" :class="{ 'no-image': !currentGuide.image }">
                <figure v-if="currentGuide.image" class="aig-figure">
                  <img :src="currentGuide.image" :alt="currentGuide.imageAlt" />
                </figure>
                <ol class="aig-steps">
                  <li v-for="(step, idx) in currentGuide.steps" :key="idx">{{ step }}</li>
                </ol>
              </div>
            </div>
          </section>

          <div class="section-divider"></div>

          <section class="token-section">
            <h2 class="section-title">访问令牌</h2>
            <p class="token-desc">
              令牌等同于账号密码，只发给你信任的 AI。重置后旧令牌会立即失效，当前网页登录不受影响。
            </p>
            <p v-if="resetError" class="reset-error" role="alert">
              重置失败：{{ resetError }}
            </p>
            <button
              ref="resetTriggerRef"
              type="button"
              class="secondary-btn reset-btn"
              :disabled="isResetting"
              @click="openResetDialog"
            >
              重置令牌
            </button>
          </section>

          <!-- 新用户首次引导页面底部跳过入口（随页面自然滚动，不固定吸底） -->
          <div v-if="isWelcome" class="welcome-skip-section">
            <button type="button" class="skip-btn" @click="skipWelcome">
              跳过，先用阅读界面
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 查看完整提示词详情层：手机底部弹层，桌面居中宽对话框 -->
    <transition name="fade">
      <div
        v-if="isPromptSheetOpen"
        class="modal-overlay"
        @click.self="closePromptSheet"
      >
        <div
          ref="promptSheetRef"
          class="modal-dialog modal-dialog-wide"
          role="dialog"
          aria-modal="true"
          aria-labelledby="prompt-sheet-title"
          tabindex="-1"
          @keydown.esc.prevent="closePromptSheet"
        >
          <div class="modal-handle" aria-hidden="true"></div>
          <div class="modal-head">
            <h2 id="prompt-sheet-title" class="modal-title-left">AI 提示词全文</h2>
            <button
              type="button"
              class="modal-close-btn"
              aria-label="关闭"
              @click="closePromptSheet"
            >
              <fa-icon icon="times" :size="16" />
            </button>
          </div>
          <pre class="prompt-sheet-pre">{{ promptPreview }}</pre>
          <button
            type="button"
            class="primary-btn"
            :class="{ copied: isCopied }"
            @click="copyPrompt"
          >
            <fa-icon v-if="isCopied" class="copy-btn-icon" icon="check" :size="14" />
            <span>{{ isCopied ? '已复制，去发给 AI' : '复制 AI 提示词' }}</span>
          </button>
        </div>
      </div>
    </transition>

    <!-- 重置令牌确认层：手机底部弹层，桌面居中窄对话框；不加 X；竖排全宽，主/危险动作在上 -->
    <transition name="fade">
      <div
        v-if="isResetDialogOpen"
        class="modal-overlay"
        @click.self="onResetOverlayClick"
      >
        <div
          ref="resetDialogRef"
          class="modal-dialog modal-dialog-confirm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          tabindex="-1"
          @keydown="onResetDialogKeydown"
        >
          <div class="modal-handle" aria-hidden="true"></div>
          <h2 id="reset-dialog-title" class="confirm-title">重置访问令牌</h2>
          <p class="confirm-desc">
            重置后旧令牌会立即失效，已经发给 AI 的提示词不能再读取数据；当前网页登录不受影响。
          </p>
          <p v-if="resetError" class="confirm-error" role="alert">
            重置失败：{{ resetError }}
          </p>
          <div class="confirm-actions">
            <button
              type="button"
              class="danger-btn confirm-primary-btn"
              :disabled="isResetting"
              @click="confirmResetToken"
            >
              {{ isResetting ? '正在重置…' : '重置令牌' }}
            </button>
            <button
              type="button"
              class="secondary-btn confirm-cancel-btn"
              :disabled="isResetting"
              @click="closeResetDialog"
            >
              取消
            </button>
          </div>
        </div>
      </div>
    </transition>
  </MoLayout>
</template>

<script>
import _ from 'lodash'
import MoLayout from '@/components/MoLayout'
import MoBackHeader from '@/components/MoBackHeader'
import { API } from '@/plugin/api'
import localConfig from '@/plugin/localConfig'
import { reportEvent } from '@/plugin/metric'
import { userStore } from '@/store/user'
import doubaoImg from '@/assets/guide/doubao-app.jpg'
import workbuddyImg from '@/assets/guide/workbuddy-app.jpg'
import deepseekImg from '@/assets/guide/deepseek-harness.jpg'

const TOKEN_MASK = '••••••••••••••••••••'

const AI_GUIDES = [
  {
    id: 'doubao',
    name: '豆包',
    platforms: '手机 / 电脑',
    hint: '手机要切到工作模式',
    image: doubaoImg,
    imageAlt: '豆包界面：切到工作模式，在输入框粘贴 AI 提示词',
    steps: [
      '手机在应用商店搜「豆包」下载 App；电脑打开 doubao.com 下载安装并登录。',
      '切到「工作」模式（普通聊天模式无法替你联网读订阅和保存精选）。',
      '把刚才复制的提示词粘贴到输入框发送，等它配好订阅并建好每天早上的定时任务，之后每天直接看精选。',
    ],
  },
  {
    id: 'workbuddy',
    name: 'WorkBuddy',
    platforms: '手机 / 电脑',
    hint: '',
    image: workbuddyImg,
    imageAlt: 'WorkBuddy 界面：在输入框粘贴 AI 提示词并发送',
    steps: [
      '手机在应用商店搜「WorkBuddy」下载 App；电脑到 workbuddy.cn 下载安装并登录。',
      '新建对话，把复制的提示词直接粘贴到输入框并发送。',
      '等它配好订阅并建好每天早上的定时任务，之后每天直接看精选。',
    ],
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    platforms: '网页 / 电脑 / 手机',
    hint: '需开启联网与任务执行',
    image: '',
    imageAlt: '',
    steps: [
      '打开 chatgpt.com，或在电脑/手机端登录你的 ChatGPT 账号。',
      '新建对话（或打开 Codex / 支持运行代码和联网的模式）。',
      '把刚才复制的提示词粘贴发送，等它配好订阅并建好每天早上的定时任务，之后每天直接看精选。',
    ],
  },
  {
    id: 'deepseek-harness',
    name: 'DeepSeek Harness',
    platforms: '电脑',
    hint: '运行命令时点允许',
    image: deepseekImg,
    imageAlt: 'DeepSeek Harness 中文界面：点击新会话并在输入框发送提示词',
    steps: [
      '电脑打开 deepseek.com/harness，下载并安装桌面端（Windows / macOS），登录账号。',
      '点左侧「新会话」，把复制的提示词粘贴到输入框发送；需要运行命令时点允许。',
      '等它配好订阅并建好每天早上的定时任务，之后每天直接看精选。',
    ],
  },
]

export default {
  name: 'MoAgentPage',
  components: { MoLayout, MoBackHeader },
  data() {
    return {
      isCopied: false,
      copyFailed: false,
      isPromptSheetOpen: false,
      isResetDialogOpen: false,
      isResetting: false,
      resetError: '',
      copyTimer: null,
      aiGuides: AI_GUIDES,
      activeGuideId: AI_GUIDES[0].id,
    }
  },
  mounted() {
    reportEvent('AI_READ_OPEN')
  },
  beforeDestroy() {
    if (this.copyTimer) {
      clearTimeout(this.copyTimer)
      this.copyTimer = null
    }
  },
  computed: {
    isWelcome() {
      return this.$route.query.welcome === '1'
    },
    token() {
      const user = userStore.loginUser
      if (_.isNil(user) || _.isEmpty(user.token)) {
        return ''
      }
      return user.token
    },
    hasToken() {
      return !_.isEmpty(this.token)
    },
    viewState() {
      if (userStore.isLoading && !this.hasToken) {
        return 'loading'
      }
      if (!this.hasToken) {
        return 'unauth'
      }
      return 'ready'
    },
    currentGuide() {
      return this.aiGuides.find(item => item.id === this.activeGuideId) || this.aiGuides[0]
    },
    promptPreview() {
      return this.buildPrompt(TOKEN_MASK)
    },
    singleLinePromptPreview() {
      return this.promptPreview.replace(/\s+/g, ' ').trim()
    },
    fullPrompt() {
      return this.buildPrompt(this.token)
    },
  },
  methods: {
    buildPrompt(token) {
      const origin = window.location.origin
      return [
        '你是我的蚁阅（RSSAnt）AI 阅读助手。用下面的令牌调用蚁阅接口，帮我发现和添加订阅、整理订阅、筛选阅读并生成每日精选。',
        '',
        '请先阅读下面两份文档，并把接口说明、阅读指令、令牌和我的偏好保存到你会长期保留的位置（不要放临时目录或一次性工作区）；之后每次新对话先读回再继续：',
        '- 接口说明：' + origin + '/docs/agent.md',
        '- 阅读指令：' + origin + '/docs/ai-reading.md',
        '',
        '令牌：',
        token,
        '',
        '首次连接请按阅读指令执行：',
        '1. 先调用 feed.query 查看我的订阅数量：',
        '   - 如果订阅数为 0：结合我的兴趣（可先问 1–2 个简短问题，或从对话推断），从公开的 RSS/网页源里选 10 个直接用 feed.import 添加；加完后列出清单请我确认，我不满意随时可以让你删改。',
        '   - 如果订阅数为 1–10 个：结合已有订阅和我的兴趣推荐合适的新源并列出清单，不要自动添加，等我确认后再加。',
        '   - 如果订阅数超过 10 个：不主动推荐订阅，直接进入每日精选。',
        '2. 如果你的环境支持定时任务（如 WorkBuddy 等），直接帮我建一个每天早上 8:00 的定时任务，按阅读指令生成「每日精选」存到本地；不支持就告诉我每天对你说「今天有什么值得看的」。',
        '',
        '规则：先读接口说明再调用；列表先 detail=false，选中文章再取正文；只添加公开可访问的 RSS/网页源；除「订阅数为 0 首次初始化直接添加 10 个公开源」和「按我已确认的偏好标已读」外，修改数据（添加/删除订阅、改标题/分组、标已读、收藏、导入）前先问我；返回 401 就告诉我令牌已失效，让我到蚁阅「用 AI 阅读」重新复制提示词。',
      ].join('\n')
    },
    async copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text)
        return
      }
      const textarea = document.createElement('textarea')
      textarea.value = text
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(textarea)
      if (!ok) {
        throw new Error('copy command rejected')
      }
    },
    async copyPrompt() {
      if (!this.hasToken) {
        return
      }
      try {
        await this.copyText(this.fullPrompt)
        this.copyFailed = false
        this.isCopied = true
        if (this.copyTimer) {
          clearTimeout(this.copyTimer)
        }
        this.copyTimer = setTimeout(() => {
          this.isCopied = false
        }, 4000)
        this.$toast.success('提示词已复制，粘贴发给你的 AI 即可')
        reportEvent('AI_READ_COPY')
      } catch (error) {
        this.isCopied = false
        this.copyFailed = true
        this.$nextTick(() => {
          this.selectManualPrompt()
        })
      }
    },
    selectManualPrompt() {
      const el = this.$refs.manualPromptRef
      if (el) {
        el.select()
      }
    },
    openPromptSheet() {
      this.isPromptSheetOpen = true
      this.$nextTick(() => {
        if (this.$refs.promptSheetRef) {
          this.$refs.promptSheetRef.focus()
        }
      })
    },
    closePromptSheet() {
      this.isPromptSheetOpen = false
    },
    skipWelcome() {
      localConfig.AI_READING_SKIPPED.set(true)
      this.$router.replace('/')
    },
    goLogin() {
      this.$router.replace('/login')
    },
    openResetDialog() {
      this.resetError = ''
      this.isResetDialogOpen = true
      this.$nextTick(() => {
        if (this.$refs.resetDialogRef) {
          this.$refs.resetDialogRef.focus()
        }
      })
    },
    closeResetDialog() {
      if (this.isResetting) {
        return
      }
      this.isResetDialogOpen = false
      this.$nextTick(() => {
        if (this.$refs.resetTriggerRef) {
          this.$refs.resetTriggerRef.focus()
        }
      })
    },
    onResetOverlayClick() {
      if (this.isResetting) {
        return
      }
      if (window.innerWidth < 768) {
        this.closeResetDialog()
      }
    },
    onResetDialogKeydown(event) {
      if (event.key === 'Escape' && !this.isResetting) {
        event.preventDefault()
        this.closeResetDialog()
      }
    },
    async confirmResetToken() {
      if (this.isResetting) {
        return
      }
      this.isResetting = true
      this.resetError = ''
      try {
        const res = await API.user.resetToken()
        userStore.SET_TOKEN(res.token)
        this.isCopied = false
        this.copyFailed = false
        this.isResetDialogOpen = false
        this.$toast.success('令牌已重置，旧令牌已失效')
      } catch (error) {
        this.resetError = error.message || '网络异常，请稍后重试'
      } finally {
        this.isResetting = false
      }
    },
  },
}
</script>

<style lang="less" scoped>
@import '~@/styles/common';

.agent-layout {
  font-family: 'PingFang SC', 'HarmonyOS Sans SC', 'Noto Sans SC',
    'Microsoft YaHei', 'Source Han Sans SC', system-ui, sans-serif;
  line-break: strict;
}

.layout .agent-body {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: @antBackWhite;
}

.layout .agent-body.no-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.agent-scroll {
  flex: 1 1 auto;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}

.agent-content {
  max-width: 560 * @pr;
  margin: 0 auto;
  padding: 24 * @pr 16 * @pr 40 * @pr;
}

.is-welcome-layout .agent-content {
  padding-top: 32 * @pr;
}

@media (min-width: 768px) {
  .agent-content {
    padding: 32 * @pr 24 * @pr 48 * @pr;
  }

  .is-welcome-layout .agent-content {
    padding-top: 44 * @pr;
  }
}

/* 首屏居中决策区 */
.hero-section {
  text-align: center;
}

.welcome-brand-center {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8 * @pr;
  margin-bottom: 12 * @pr;
}

.welcome-logo {
  display: block;
  width: 28 * @pr;
  height: 28 * @pr;
}

.welcome-brand-text {
  font-size: 18 * @pr;
  line-height: 28 * @pr;
  font-weight: 600;
  color: @antInk;
  letter-spacing: 0.5px;
}

.hero-title {
  margin: 0 0 20 * @pr;
  font-size: 24 * @pr;
  line-height: 34 * @pr;
  font-weight: 600;
  color: @antTextBlack;
}

/* 能力与价值卡片 */
.value-card {
  text-align: left;
  padding: 4 * @pr 16 * @pr;
  margin-bottom: 20 * @pr;
  border-radius: 8 * @pr;
  background: @antBackGrey;
}

.value-row {
  display: flex;
  align-items: flex-start;
  gap: 12 * @pr;
  padding: 12 * @pr 0;
}

.value-row + .value-row {
  border-top: 1px solid @antLineGrey;
}

.value-icon {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32 * @pr;
  height: 32 * @pr;
  margin-top: 2 * @pr;
  border-radius: 8 * @pr;

  svg {
    width: 18 * @pr;
    height: 18 * @pr;
    display: block;
  }
}

.value-icon-blue {
  background: #eaf5fd;
  color: #2b8fd6;
}

.value-icon-green {
  background: #ebf7ec;
  color: #3d9a42;
}

.value-icon-ink {
  background: #eef2f5;
  color: #536e82;
}

.value-text {
  flex: 1 1 auto;
  min-width: 0;
}

.value-title {
  font-size: 14 * @pr;
  line-height: 20 * @pr;
  font-weight: 600;
  color: @antTextBlack;
}

.value-desc {
  margin-top: 2 * @pr;
  font-size: 13 * @pr;
  line-height: 20 * @pr;
  color: @antTextGrey;
}

/* 复制按钮上方：单行水平滚动提示词预览条 */
.prompt-strip-wrap {
  margin-bottom: 12 * @pr;
}

.prompt-strip {
  position: relative;
  display: flex;
  align-items: center;
  height: 40 * @pr;
  border: 1px solid @antLineGrey;
  border-radius: 6 * @pr;
  background: @antBackGrey;
  overflow: hidden;
  cursor: pointer;

  &:hover {
    border-color: darken(@antLineGrey, 10%);
  }

  &:focus-visible {
    outline: 2px solid @antBlue;
    outline-offset: 2px;
  }
}

.prompt-strip-scroll {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  white-space: nowrap;
  padding: 0 56 * @pr 0 12 * @pr;
  font-family: Menlo, Consolas, monospace;
  font-size: 12 * @pr;
  line-height: 38 * @pr;
  color: @antTextGrey;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}

.prompt-strip-fade {
  position: absolute;
  top: 0;
  right: 44 * @pr;
  bottom: 0;
  width: 24 * @pr;
  background: linear-gradient(to right, rgba(250, 250, 250, 0), @antBackGrey);
  pointer-events: none;
}

.prompt-strip-more {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  display: inline-flex;
  align-items: center;
  padding: 0 12 * @pr 0 6 * @pr;
  background: @antBackGrey;
  font-size: 12 * @pr;
  font-weight: 500;
  color: @antInk;
  pointer-events: none;
}

/* 按钮体系 */
.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8 * @pr;
  width: 100%;
  min-height: 48 * @pr;
  padding: 12 * @pr 20 * @pr;
  border: none;
  border-radius: 6 * @pr;
  background: @antGreen;
  color: @antTextWhite;
  font-size: 15 * @pr;
  line-height: 22 * @pr;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:hover:not(:disabled) {
    background: darken(@antGreen, 6%);
  }

  &:active:not(:disabled) {
    background: darken(@antGreen, 10%);
  }

  &:focus-visible {
    outline: 2px solid @antBlue;
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.copy-btn.copied {
  background: darken(@antGreen, 9%);
}

.copy-btn-icon {
  flex-shrink: 0;
}

.secondary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44 * @pr;
  padding: 10 * @pr 16 * @pr;
  border: 1px solid @antLineGrey;
  border-radius: 6 * @pr;
  background: @antBackWhite;
  color: @antTextSemi;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  font-weight: 500;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover:not(:disabled) {
    border-color: darken(@antLineGrey, 14%);
    background: @antBackGrey;
  }

  &:focus-visible {
    outline: 2px solid @antBlue;
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.danger-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44 * @pr;
  padding: 10 * @pr 16 * @pr;
  border: none;
  border-radius: 6 * @pr;
  background: @antRed;
  color: @antTextWhite;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease;

  &:hover:not(:disabled) {
    background: darken(@antRed, 7%);
  }

  &:focus-visible {
    outline: 2px solid @antBlue;
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

/* 复制失败兜底区 */
.copy-error-box {
  margin-top: 16 * @pr;
  padding: 16 * @pr;
  border-left: 3px solid @antRed;
  border-radius: 4 * @pr;
  background: #fff5f5;
  text-align: left;
}

.copy-error-title {
  font-size: 14 * @pr;
  line-height: 20 * @pr;
  font-weight: 600;
  color: darken(@antRed, 8%);
}

.copy-error-desc {
  margin: 4 * @pr 0 12 * @pr;
  font-size: 13 * @pr;
  line-height: 20 * @pr;
  color: @antTextSemi;
}

.manual-prompt-textarea {
  box-sizing: border-box;
  width: 100%;
  height: 144 * @pr;
  padding: 12 * @pr;
  border: 1px solid @antLineGrey;
  border-radius: 6 * @pr;
  background: @antBackWhite;
  color: @antTextSemi;
  font-family: Menlo, Consolas, monospace;
  font-size: 12 * @pr;
  line-height: 20 * @pr;
  resize: none;

  &:focus {
    outline: none;
    border-color: @antBlue;
  }
}

.retry-copy-btn {
  margin-top: 12 * @pr;
}

/* 下方左对齐保姆级指导区 */
.section-divider {
  height: 1px;
  margin: 24 * @pr 0;
  background: @antLineGrey;
}

.section-title {
  margin: 0 0 8 * @pr;
  font-size: 16 * @pr;
  line-height: 24 * @pr;
  font-weight: 600;
  color: @antTextBlack;
}

.section-sub {
  margin: 0 0 16 * @pr;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  color: @antTextGrey;
}

/* 3 步极简图解（借鉴 ezboti-gzh InstallGuide，配色对齐蚁阅） */
.ig-steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr) auto minmax(0, 1fr);
  align-items: center;
  gap: 4 * @pr;
  margin: 0 0 16 * @pr;
  padding: 0;
  list-style: none;
}

.ig-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6 * @pr;
  min-width: 0;
  padding: 10 * @pr 6 * @pr;
  border-radius: 8 * @pr;
  background: @antBackGrey;
  transition: background-color 0.15s ease;

  &.active {
    background: #ebf7ec;

    strong {
      color: #2e7d32;
    }

    .ig-num {
      color: #2e7d32;
    }
  }

  strong {
    font-size: 13 * @pr;
    line-height: 18 * @pr;
    font-weight: 600;
    color: @antTextSemi;
    text-align: center;
    white-space: nowrap;
  }
}

.ig-art {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 40 * @pr;
}

.ig-num {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18 * @pr;
  height: 18 * @pr;
  border-radius: 9 * @pr;
  background: @antBackWhite;
  color: @antTextGrey;
  font-size: 11 * @pr;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.ig-arrow {
  width: 14 * @pr;
  color: #cccccc;

  svg {
    display: block;
    width: 14 * @pr;
    height: 14 * @pr;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
}

.art-prompt {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4 * @pr;
  width: 44 * @pr;
  height: 30 * @pr;
  padding: 6 * @pr;
  border-radius: 6 * @pr;
  background: @antBackWhite;
}

.art-line {
  display: block;
  height: 3 * @pr;
  border-radius: 2 * @pr;
  background: #d8dee6;

  &.short {
    width: 62%;
  }
}

.art-badge {
  position: absolute;
  right: -6 * @pr;
  bottom: -4 * @pr;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18 * @pr;
  height: 18 * @pr;
  border-radius: 9 * @pr;
  background: @antGreen;
  color: #ffffff;

  svg {
    width: 11 * @pr;
    height: 11 * @pr;
  }
}

.art-chat {
  display: flex;
  align-items: center;
}

.art-bubble {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4 * @pr;
  width: 42 * @pr;
  height: 28 * @pr;
  padding: 5 * @pr 6 * @pr;
  border-radius: 8 * @pr 8 * @pr 2 * @pr 8 * @pr;
  background: @antBackWhite;
}

.art-send {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18 * @pr;
  height: 18 * @pr;
  margin-left: -4 * @pr;
  border-radius: 9 * @pr;
  background: #3fa3e8;
  color: #ffffff;

  svg {
    width: 10 * @pr;
    height: 10 * @pr;
    fill: currentColor;
  }
}

.art-done {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3 * @pr;

  small {
    font-size: 10 * @pr;
    line-height: 12 * @pr;
    color: #3d9a42;
  }
}

.art-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20 * @pr;
  height: 20 * @pr;
  border-radius: 10 * @pr;
  background: #dcf2de;
  color: #3d9a42;

  svg {
    width: 12 * @pr;
    height: 12 * @pr;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
}

/* 保姆级 AI 选择 Tab 指南 */
.aig-tabs {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8 * @pr;
  margin-bottom: 12 * @pr;
}

@media (min-width: 520px) {
  .aig-tabs {
    display: flex;
    flex-wrap: nowrap;
  }
}

.aig-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44 * @pr;
  padding: 8 * @pr 14 * @pr;
  border: 1px solid @antLineGrey;
  border-radius: 6 * @pr;
  background: @antBackWhite;
  color: @antTextSemi;
  font-size: 13 * @pr;
  line-height: 20 * @pr;
  font-weight: 500;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color 0.15s ease, background-color 0.15s ease;

  &:hover:not(.active) {
    border-color: darken(@antLineGrey, 14%);
  }

  &.active {
    border-color: @antGreen;
    background: #ebf7ec;
    color: #2e7d32;
    font-weight: 600;
  }

  &:focus-visible {
    outline: 2px solid @antBlue;
    outline-offset: 2px;
  }
}

.aig-panel {
  padding: 16 * @pr;
  border-radius: 8 * @pr;
  background: @antBackGrey;
}

.aig-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8 * @pr;

  strong {
    font-size: 15 * @pr;
    line-height: 22 * @pr;
    font-weight: 600;
    color: @antTextBlack;
  }
}

.aig-tag {
  display: inline-block;
  padding: 2 * @pr 8 * @pr;
  border-radius: 4 * @pr;
  background: #eaf5fd;
  color: #237bb8;
  font-size: 12 * @pr;
  line-height: 18 * @pr;
  font-weight: 500;

  &.soft {
    background: @antBackWhite;
    color: @antTextSemi;
  }
}

.aig-body {
  display: grid;
  gap: 12 * @pr;
  margin-top: 12 * @pr;
}

@media (min-width: 640px) {
  .aig-body:not(.no-image) {
    grid-template-columns: minmax(0, 230 * @pr) minmax(0, 1fr);
    align-items: start;
    gap: 16 * @pr;
  }
}

.aig-figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin: 0;

  img {
    display: block;
    width: 100%;
    max-width: 280 * @pr;
    height: auto;
    border: 1px solid @antLineGrey;
    border-radius: 6 * @pr;
    background: @antBackWhite;
  }
}

.aig-steps {
  margin: 0;
  padding-left: 20 * @pr;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  color: @antTextSemi;

  li + li {
    margin-top: 8 * @pr;
  }
}

/* 访问令牌区块 */
.token-desc {
  margin: 0 0 16 * @pr;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  color: @antTextGrey;
}

.reset-error {
  margin: 0 0 12 * @pr;
  font-size: 13 * @pr;
  line-height: 20 * @pr;
  color: @antRed;
}

.reset-btn {
  min-width: 120 * @pr;
}

/* 页面底部跳过区（自然随页面滚动，不固定在屏幕底部） */
.welcome-skip-section {
  display: flex;
  justify-content: center;
  margin-top: 32 * @pr;
  padding-top: 20 * @pr;
  padding-bottom: env(safe-area-inset-bottom, 0px);
  border-top: 1px solid @antLineGrey;
}

.welcome-skip-inline {
  margin-top: 24 * @pr;
}

.skip-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44 * @pr;
  padding: 8 * @pr 20 * @pr;
  border: none;
  border-radius: 6 * @pr;
  background: transparent;
  color: @antTextGrey;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  font-weight: 500;
  cursor: pointer;

  &:hover {
    color: @antTextBlack;
    background: @antBackGrey;
  }

  &:focus-visible {
    outline: 2px solid @antBlue;
    outline-offset: 2px;
  }
}

/* 加载态 */
.state-loading {
  max-width: 560 * @pr;
  margin: 0 auto;
  padding: 40 * @pr 16 * @pr;
  text-align: center;
}

.sk {
  border-radius: 6 * @pr;
  background: #f0f0f0;
  margin-left: auto;
  margin-right: auto;
}

.sk-logo {
  width: 40 * @pr;
  height: 40 * @pr;
  border-radius: 10 * @pr;
  margin-bottom: 16 * @pr;
}

.sk-title {
  width: 180 * @pr;
  height: 28 * @pr;
  margin-bottom: 20 * @pr;
}

.sk-preview {
  width: 100%;
  height: 212 * @pr;
  border-radius: 8 * @pr;
  margin-bottom: 20 * @pr;
}

.sk-line {
  width: 100%;
  height: 40 * @pr;
  margin-bottom: 12 * @pr;
}

.sk-button {
  width: 100%;
  height: 48 * @pr;
}

.loading-text {
  margin: 16 * @pr 0 0;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  color: @antTextGrey;
}

/* 登录失效 / 无权限态 */
.state-full {
  max-width: 400 * @pr;
  margin: 0 auto;
  padding: 72 * @pr 24 * @pr;
  text-align: center;
}

.state-icon {
  color: @antTextGrey;
}

.state-title {
  margin: 16 * @pr 0 8 * @pr;
  font-size: 20 * @pr;
  line-height: 28 * @pr;
  font-weight: 600;
  color: @antTextBlack;
}

.state-desc {
  margin: 0 0 24 * @pr;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  color: @antTextGrey;
}

.state-action-btn {
  max-width: 240 * @pr;
}

/* 弹层统一规范：手机底部弹层，桌面居中对话框 */
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
}

.modal-dialog {
  box-sizing: border-box;
  width: 100%;
  padding: 12 * @pr 20 * @pr calc(20 * @pr + env(safe-area-inset-bottom, 0px));
  border-radius: 12 * @pr 12 * @pr 0 0;
  background: @antBackWhite;
  outline: none;
}

.modal-handle {
  width: 36 * @pr;
  height: 4 * @pr;
  margin: 0 auto 16 * @pr;
  border-radius: 2 * @pr;
  background: @antLineGrey;
}

.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12 * @pr;
}

.modal-title-left {
  margin: 0;
  font-size: 16 * @pr;
  line-height: 24 * @pr;
  font-weight: 600;
  color: @antTextBlack;
}

.modal-close-btn {
  display: none;
  align-items: center;
  justify-content: center;
  width: 40 * @pr;
  height: 40 * @pr;
  margin-right: -8 * @pr;
  border: none;
  border-radius: 20 * @pr;
  background: transparent;
  color: @antTextGrey;
  cursor: pointer;

  &:hover {
    background: @antBackGrey;
    color: @antTextBlack;
  }
}

@media (min-width: 768px) {
  .modal-close-btn {
    display: inline-flex;
  }
}

.prompt-sheet-pre {
  box-sizing: border-box;
  margin: 0 0 16 * @pr;
  max-height: 280 * @pr;
  overflow-y: auto;
  padding: 12 * @pr 16 * @pr;
  border: 1px solid @antLineGrey;
  border-radius: 6 * @pr;
  background: @antBackGrey;
  color: @antTextSemi;
  font-family: Menlo, Consolas, monospace;
  font-size: 12 * @pr;
  line-height: 20 * @pr;
  white-space: pre-wrap;
  word-break: break-word;
}

.confirm-title {
  margin: 0 0 12 * @pr;
  font-size: 18 * @pr;
  line-height: 26 * @pr;
  font-weight: 600;
  color: @antTextBlack;
  text-align: center;
}

.confirm-desc {
  margin: 0 0 20 * @pr;
  font-size: 14 * @pr;
  line-height: 22 * @pr;
  color: @antTextSemi;
  text-align: left;
}

.confirm-error {
  margin: 0 0 16 * @pr;
  font-size: 13 * @pr;
  line-height: 20 * @pr;
  color: @antRed;
  text-align: left;
}

.confirm-actions {
  display: flex;
  flex-direction: column;
  gap: 8 * @pr;
}

.confirm-primary-btn,
.confirm-cancel-btn {
  width: 100%;
}

@media (min-width: 768px) {
  .modal-overlay {
    align-items: center;
    padding: 24 * @pr;
  }

  .modal-dialog {
    padding: 24 * @pr;
    border-radius: 12 * @pr;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.14);
  }

  .modal-dialog-confirm {
    max-width: 400 * @pr;
  }

  .modal-dialog-wide {
    max-width: 560 * @pr;
  }

  .modal-handle {
    display: none;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.16s ease;
}

.fade-enter,
.fade-leave-to {
  opacity: 0;
}
</style>

<template>
  <div>
    <MoHeader border board v-show="showHeader">
      <div class="left">
        <MoDebugTool class="title">蚁阅</MoDebugTool>
        <button
          type="button"
          class="action-ai"
          aria-label="用 AI 阅读"
          title="用 AI 阅读"
          @click="goAgent"
        >
          <svg class="ai-entry-icon" viewBox="0 0 24 24" aria-hidden="true">
            <g transform="translate(0, -1.1)">
              <path d="M3 6.2C3 5.4 3.7 4.7 4.5 4.7H9.2C10.5 4.7 11.5 5.3 12 6.3C12.5 5.3 13.5 4.7 14.8 4.7H19.5C20.3 4.7 21 5.4 21 6.2V17.4C21 18.2 20.3 18.9 19.5 18.9H14.5C13.3 18.9 12.4 19.4 12 20C11.6 19.4 10.7 18.9 9.5 18.9H4.5C3.7 18.9 3 18.2 3 17.4V6.2Z" fill="#EDF5FB" stroke="#4D7E9E" stroke-width="1.6" stroke-linejoin="round" />
              <line x1="12" y1="6.5" x2="12" y2="19.1" stroke="#4D7E9E" stroke-width="1.4" />
              <rect x="11.5" y="1.8" width="11.5" height="9.2" rx="4.5" fill="#52B858" stroke="#FFFFFF" stroke-width="1.2" />
              <path d="M14.1 8.5L15.4 4.3H16.4L17.7 8.5H16.7L16.45 7.55H15.3L15.05 8.5H14.1ZM15.5 6.7H16.25L15.9 5.4L15.5 6.7Z" fill="#FFFFFF" />
              <rect x="18.5" y="4.3" width="1.05" height="4.2" rx="0.3" fill="#FFFFFF" />
            </g>
          </svg>
        </button>
      </div>
      <div class="right">
        <MoReadedButton @click="setAllReaded" class="action-readed"></MoReadedButton>
        <mu-button
          ref="wizardTrigger"
          icon
          class="action-add"
          @click="()=>{this.routeTo('/feed-creation')}"
        >
          <fa-icon class="action-icon" icon="plus" />
        </mu-button>
        <MoHeaderTip v-if="!showExpired" :open.sync="openWizard" :trigger="wizardTrigger" content="点这里添加订阅" />
        <mu-button ref="actionMenuRef" icon class="action-menu" @click="toggleMenu">
          <fa-icon class="action-icon" icon="bars" />
          <span v-if="showMenuAccountDot || showMenuHelpDot || showMenuAgentDot" class="action-menu-dot"></span>
        </mu-button>
        <transition name="mu-fade-transition">
          <mu-list ref="actionMenuListRef" class="action-menu-list" v-show="isMenuOpen">
            <mu-list-item button @click="goAgent">
              <mu-list-item-title>用 AI 阅读</mu-list-item-title>
              <span v-if="showMenuAgentDot" class="action-menu-agent-dot"></span>
            </mu-list-item>
            <mu-list-item button @click="goDiscover">
              <mu-list-item-title>发现订阅源</mu-list-item-title>
            </mu-list-item>
            <mu-list-item button @click="goAccount">
              <mu-list-item-title>账号设置</mu-list-item-title>
              <span v-if="showMenuAccountDot" class="action-menu-account-dot"></span>
            </mu-list-item>
            <mu-list-item button @click="goFeedClean">
              <mu-list-item-title>整理订阅</mu-list-item-title>
            </mu-list-item>
            <mu-list-item button @click="goFeedFavorited">
              <mu-list-item-title>我的收藏</mu-list-item-title>
            </mu-list-item>
            <mu-list-item button @click="goPublishConfig">
              <mu-list-item-title>发布订阅</mu-list-item-title>
            </mu-list-item>
            <mu-list-item button @click="goHelp">
              <mu-list-item-title>蚁阅锦囊</mu-list-item-title>
              <span v-if="showMenuHelpDot" class="action-menu-help-dot"></span>
            </mu-list-item>
          </mu-list>
        </transition>
      </div>
    </MoHeader>
    <div class="main" ref="mainRef"><div v-if="showExpired" class="vip-expired-banner" role="link" tabindex="0" @click="goVip" @keydown.enter="goVip" @keydown.space.prevent="goVip"><span class="vip-expired-banner-icon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M2 6l5.5 4L12 3l4.5 7L22 6l-2.5 11h-15zM5 19h14v2H5z"/></svg></span><span class="vip-expired-banner-text">{{ expiryText }}</span><span class="vip-expired-banner-arrow" aria-hidden="true"><fa-icon icon="chevron-right" /></span></div>
      <div class="reader-feed-list" v-if="reader && isReady && !isEmpty">
        <template v-for="item in readerItems">
          <MoFeedGroupItem
            v-if="item.kind === 'group'"
            :key="item.key"
            class="reader-group-item"
            :class="{ 'reader-group-active': isCurrentGroup(item) }"
            :title="item.title"
            :number="item.number"
            :date="item.date"
            :link="item.link"
            :routeTo="routeTo"
          ></MoFeedGroupItem>
          <MoFeedItem
            v-else
            :key="item.key"
            class="reader-feed-item"
            :class="{ 'reader-feed-active': item.feed.id === currentFeedId }"
            :title="item.feed.title"
            :number="item.feed.num_unread_storys"
            :date="item.feed.dt_latest_story_published || item.feed.dt_created"
            :link="'/feed?id=' + item.feed.id"
            :routeTo="routeTo"
          ></MoFeedItem>
        </template>
      </div>
      <div class="list-placeholder-wrapper" v-if="!isReady">
        <div class="list-placeholder spinner">
          <div class="bounce1"></div>
          <div class="bounce2"></div>
          <div class="bounce3"></div>
        </div>
      </div>
      <transition name="mu-fade-transition" v-if="isReady && isEmpty">
        <div class="empty-placeholder-wrapper">
          <div class="empty-placeholder">
            <span>
              <span>点击上方</span>
              <fa-icon class="icon-add" icon="plus" />
              <span>号</span>
            </span>
            <br />
            <span>轻松订阅</span>
          </div>
        </div>
      </transition>
      <transition-group
        v-if="!reader"
        class="list list-upper"
        name="list"
        tag="div"
        :style="{ height: virtualUpperHeight + 'px' }"
      >
        <MoFeedVirtualItem
          v-for="item in virtualUpperList"
          :key="item.id"
          :feed="item.feed"
          :group="item.group"
          :routeTo="routeTo"
          @click.native.capture="setActiveItem(item.id)"
          :class="{'active-item': isActiveItem(item.id)}"
        ></MoFeedVirtualItem>
      </transition-group>
      <transition-group
        v-if="!reader"
        class="list list-lower"
        name="list"
        tag="div"
        :style="{ height: virtualLowerHeight + 'px' }"
      >
        <MoFeedVirtualItem
          v-for="item in virtualLowerList"
          :key="item.id"
          :feed="item.feed"
          :group="item.group"
          :routeTo="routeTo"
          @click.native.capture="setActiveItem(item.id)"
          :class="{'active-item': isActiveItem(item.id)}"
        ></MoFeedVirtualItem>
      </transition-group>
    </div>
    <!-- pre-load muse-ui icons -->
    <mu-icon value="favorite" v-if="isReady" style="position:fixed;top:-100px;" />
    <!-- end pre-load muse-ui icons -->
  </div>
</template>
<script>
import _ from 'lodash'
import MoHeader from '@/components/MoHeader'
import MoDebugTool from '@/components/MoDebugTool'
import MoFeedVirtualItem from '@/components/MoFeedVirtualItem.vue'
import MoFeedItem from '@/components/MoFeedItem.vue'
import MoFeedGroupItem from '@/components/MoFeedGroupItem.vue'
import MoReadedButton from '@/components/MoReadedButton.vue'
import MoHeaderTip from '@/components/MoHeaderTip.vue'

import initMathjax from '@/plugin/mathjax'
import localConfig from '@/plugin/localConfig'
import { antRippleGrey } from '@/plugin/common'
import { userStore } from '@/store/user'
import { storyStore } from '@/store/story'
import { rootStore } from '@/store/root'
import { feedStore } from '@/store/feed'

const ITEM_HEIGHT = 48
const PAGE_SIZE = Math.ceil(window.innerHeight / ITEM_HEIGHT)

export default {
  components: { MoHeader, MoDebugTool, MoFeedVirtualItem, MoReadedButton, MoHeaderTip, MoFeedItem, MoFeedGroupItem },
  props: {
    vid: {
      type: String,
      default: '/',
    },
    // 三栏阅读的左栏：分组下直接列出订阅
    reader: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      isActive: true,
      rippleColor: antRippleGrey,
      openWizard: false,
      wizardTrigger: null,
      isMenuOpen: false,
      isReady: false,
      activeItemKey: null,
      virtualUpperHeight: 0,
      virtualUpperList: [],
      virtualLowerHeight: 0,
      virtualLowerList: [],
      isHelpReaded: localConfig.HELP_READED.get(),
      isAgentReaded: localConfig.AGENT_READED.get(),
    }
  },
  computed: {
    showExpired() { return !userStore.isBalanceUsable },
    trialEnded() { const b = userStore.balance; return b.has_initial && b.has_charged === false },
    expiryText() { return this.trialEnded ? "试用已到期，开通会员后更新订阅内容" : "会员已到期，续费后更新订阅内容" },
    currentFeedId() {
      return this.$route.query.id || null
    },
    currentGroupName() {
      if (this.$route.name !== 'FeedGroup') {
        return null
      }
      return this.$route.query.name
    },
    readerItems() {
      let items = []
      for (let group of this.groups) {
        items.push({
          key: `group:${group.title}`,
          kind: 'group',
          title: group.title,
          number: group.getNumber(),
          date: group.getDate(),
          link: group.link,
        })
        if (group.title === '品读') {
          continue
        }
        let feedGroup = feedStore.getGroupByName(group.title)
        for (let feed of feedStore.feedListOfGroup(feedGroup)) {
          if (_.isNil(feed)) {
            continue
          }
          items.push({ key: feed.id, kind: 'feed', feed: feed })
        }
      }
      for (let feed of this.feedList) {
        if (_.isNil(feed)) {
          continue
        }
        items.push({ key: feed.id, kind: 'feed', feed: feed })
      }
      return items
    },
    groups() {
      if (this.isEmpty) {
        return []
      }
      let ret = []
      _.forEach(feedStore.feedGroups, group => {
        let groupName = encodeURIComponent(group.name)
        ret.push({
          title: group.name,
          link: `/group?name=${groupName}`,
          getNumber: () => feedStore.numUnreadOfGroup(group),
          getDate: () => feedStore.latestDateOfGroup(group),
        })
      })
      let mushroomsOfHome = storyStore.mushroomsOfHome
      let mushroomGroup = {
        title: '品读',
        link: '/mushroom',
        getNumber: () => storyStore.numUnreadOf(mushroomsOfHome),
        getDate: () => storyStore.latestDateOf(mushroomsOfHome),
      }
      if (mushroomGroup.getNumber() <= 0) {
        ret.splice(0, 0, mushroomGroup)
      } else {
        // insert mushroomGroup after all readed groups
        let pos = 0
        for (let g of ret) {
          if (g.getNumber() <= 0) {
            pos += 1
          }
        }
        ret.splice(pos, 0, mushroomGroup)
      }
      return ret
    },
    feedList() {
      return feedStore.homeFeedList
    },
    isEmpty() {
      return feedStore.numFeeds <= 0
    },
    showHeader() {
      return this.isReady || !this.$LAYOUT.hasBoard
    },
    showMenuAccountDot() {
      return this.isReady && !this.isEmpty && userStore.shouldNoticeVip
    },
    showMenuHelpDot() {
      return this.isReady && !this.isEmpty && !this.isHelpReaded
    },
    showMenuAgentDot() {
      return this.isReady && !this.isEmpty && !this.isAgentReaded
    },
    replaceRouter() {
      return this.$LAYOUT.hasBoard && this.$route.path !== '/'
    },
  },
  mounted() {
    this.wizardTrigger = this.$refs.wizardTrigger.$el
    rootStore.syncFeedLoadMushrooms().then(() => {
      this.openWizard = this.isEmpty
      this.isReady = true
      this.renderVirtualList()
      this.$watch('feedList', () => {
        this.updateVirtualList()
      })
      initMathjax()
    })
  },
  activated() {
    this.openWizard = this.isReady && this.isEmpty
    this.isActive = true
    this.$pageState.restoreScrollTop({ el: this.$refs.mainRef })
  },
  deactivated() {
    this.openWizard = false
    this.isMenuOpen = false
    this.isActive = false
  },
  savePageState() {
    if (this.$pageState.saveScrollTop({ el: this.$refs.mainRef })) {
      this.$pageState.commit()
    }
  },
  methods: {
    goVip() { return userStore.openVipHomeLink() },
    isCurrentGroup(item) {
      if (item.link === '/mushroom') {
        return this.$route.name === 'Mushroom'
      }
      return item.title === this.currentGroupName
    },
    numTextOf(n) {
      return n > 0 ? n : ''
    },
    routeTo(path) {
      if (this.$route.fullPath === path) {
        return
      }
      if (this.replaceRouter) {
        this.$router.replace(path)
      } else {
        this.$router.push(path)
      }
    },
    setActiveItem(key) {
      this.activeItemKey = key
    },
    toggleMenu() {
      this.isMenuOpen = !this.isMenuOpen
      if (this.isMenuOpen) {
        window.addEventListener('click', this.handleClickOutsideMenu)
      } else {
        window.removeEventListener('click', this.handleClickOutsideMenu)
      }
    },
    handleClickOutsideMenu(event) {
      let actionMenuRef = this.$refs.actionMenuRef
      let actionMenuListRef = this.$refs.actionMenuListRef
      if (!_.isNil(actionMenuRef) && !_.isNil(actionMenuListRef)) {
        if (actionMenuRef.$el.contains(event.target) || actionMenuListRef.$el.contains(event.target)) {
          return
        }
      }
      this.isMenuOpen = false
      window.removeEventListener('click', this.handleClickOutsideMenu)
    },
    goAgent() {
      this.$router.push('/agent')
      this.isMenuOpen = false
      if (!this.isAgentReaded) {
        localConfig.AGENT_READED.set(true)
        this.isAgentReaded = true
      }
    },
    goDiscover() {
      this.$router.push('/discover')
      this.isMenuOpen = false
    },
    goAccount() {
      this.routeTo('/account')
      this.isMenuOpen = false
    },
    goFeedClean() {
      this.routeTo('/feed-clean')
      this.isMenuOpen = false
    },
    goFeedFavorited() {
      this.routeTo('/favorited')
      this.isMenuOpen = false
    },
    goPublishConfig(){
      this.routeTo('/publish-config')
      this.isMenuOpen = false
    },
    goHelp() {
      this.routeTo('/help')
      this.isMenuOpen = false
      if (!this.isHelpReaded) {
        localConfig.HELP_READED.set(true)
        this.isHelpReaded = true
      }
    },
    setAllReaded() {
      let feedIds = feedStore.feedIds
      feedStore.setAllReaded({ feedIds })
    },
    isReaded(story) {
      return storyStore.isReaded(story)
    },
    isActiveItem(key) {
      if (_.isNil(this.activeItemKey) || !this.$LAYOUT.hasBoard) {
        return false
      }
      return this.activeItemKey === key
    },
    _upperSize() {
      let upperSize = 0
      for (var i = 0; i < this.groups.length; i++) {
        if (this.groups[i].getNumber() > 0) {
          break
        }
        upperSize += 1
      }
      return upperSize
    },
    _virtualLayout(bufferList) {
      // setup layout height
      let upperSize = this._upperSize()
      let lowerSize = bufferList.length - upperSize
      let virtualUpperHeight = Math.max(0, upperSize * ITEM_HEIGHT)
      let virtualLowerHeight = lowerSize * ITEM_HEIGHT
      return {
        upperSize,
        lowerSize,
        virtualUpperHeight,
        virtualLowerHeight,
      }
    },
    _virtualListBuffer() {
      // prepare virtual list data
      let result = []
      _.forEach(this.groups, group => {
        let item = {
          id: `GROUP:${group.title}`,
          group: group,
          visible: false,
        }
        result.push(item)
      })
      _.forEach(this.feedList, feed => {
        let item = {
          id: feed.id,
          feed: feed,
          visible: false,
        }
        result.push(item)
      })
      return result
    },
    updateVirtualList() {
      let bufferList = this._virtualListBuffer()
      let { upperSize, virtualUpperHeight, virtualLowerHeight } = this._virtualLayout(bufferList)
      let virtualUpperList = []
      let virtualLowerList = []
      for (var i = 0; i < upperSize; i++) {
        virtualUpperList.push(bufferList[i])
      }
      for (var j = upperSize; j < bufferList.length; j++) {
        virtualLowerList.push(bufferList[j])
      }
      this.virtualUpperHeight = virtualUpperHeight
      this.virtualLowerHeight = virtualLowerHeight
      this.virtualUpperList = virtualUpperList
      this.virtualLowerList = virtualLowerList
    },
    renderVirtualList() {
      let bufferList = this._virtualListBuffer()
      // setup layout height
      let { upperSize, virtualUpperHeight, virtualLowerHeight } = this._virtualLayout(bufferList)
      this.virtualUpperList = []
      this.virtualLowerList = []
      this.virtualUpperHeight = virtualUpperHeight
      this.virtualLowerHeight = virtualLowerHeight
      // setup scroll position
      let scrollTop = this.$pageState.get('scrollTop')
      if (_.isNil(scrollTop) || scrollTop <= 0) {
        scrollTop = this.virtualUpperHeight
      }
      let upperIndex = upperSize - 1
      let lowerIndex = upperSize
      // render first page quickly
      let renderFirstPage = () => {
        for (var i = 0; i < PAGE_SIZE; i++) {
          if (lowerIndex >= bufferList.length) {
            break
          }
          let item = bufferList[lowerIndex]
          this.virtualLowerList.push(item)
          lowerIndex += 1
        }
      }
      // render data in batchs to avoid freeze browser
      let batchSize = 15
      let step = () => {
        let stop = false
        for (var i = 0; i < batchSize; i++) {
          let hasLower = lowerIndex < bufferList.length
          let hasUpper = upperSize > 0 && upperIndex >= 0
          if (!hasLower && !hasUpper) {
            stop = true
            break
          }
          if (hasLower) {
            let item = bufferList[lowerIndex]
            this.virtualLowerList.push(item)
            lowerIndex += 1
          }
          if (hasUpper) {
            let item = bufferList[upperIndex]
            this.virtualUpperList.push(item)
            upperIndex -= 1
          }
        }
        if (!stop) {
          requestAnimationFrame(step)
        }
      }
      // 1. update scroll position
      // 2. render first page
      // 3. render other pages in batches
      setTimeout(() => {
        let el = this.$refs.mainRef
        if (!_.isNil(el)) {
          // fix scroll unexpected position by setTimeout
          setTimeout(() => {
            el.scrollTo(0, scrollTop)
          }, 0)
        }
        renderFirstPage()
        setTimeout(() => {
          requestAnimationFrame(step)
        }, 0)
      }, 0)
    },
  },
}
</script>

<style lang="less">
@import '~@/styles/common';

.action-menu-list {
  .header-menu-popover;
}
</style>

<style lang="less" scoped>
@import '~@/styles/common';

.reader-feed-list {
  padding-bottom: 8 * @pr;
}

.reader-group-item {
  margin-top: 12 * @pr;
}

.reader-feed-item {
  margin-top: 2 * @pr;
}

.reader-feed-active,
.reader-group-active {
  background: #eef4f8;
}

.left {
  display: flex;
  align-items: center;
}

.title {
  color: @antTextBlack;
  font-weight: bold;
  font-size: 16 * @pr;
  line-height: 22 * @pr;
  cursor: default;
}

.action-ai {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44 * @pr;
  height: 44 * @pr;
  margin-left: 0;
  padding: 0;
  border: none;
  border-radius: 22 * @pr;
  background: transparent;
  cursor: pointer;
  transition: background-color 0.15s ease, transform 0.12s ease;

  &:hover {
    background: fade(@antTextSemi, 8%);
  }

  &:active {
    transform: scale(0.94);
  }

  &:focus-visible {
    outline: 2px solid @antBlue;
    outline-offset: -2px;
  }
}

.ai-entry-icon {
  display: block;
  width: 22 * @pr;
  height: 22 * @pr;
}

.right {
  display: flex;
}

.user {
  width: 32 * @pr;
  height: 32 * @pr;
  cursor: pointer;
}

.action-readed,
.action-add,
.action-menu {
  width: 32 * @pr;
  height: 32 * @pr;
  color: @antTextSemi;
  margin-left: 16 * @pr;
  margin-right: 16 * @pr;
  position: relative;
  right: -24 * @pr;
}

.action-menu-dot,
.action-menu-account-dot,
.action-menu-help-dot,
.action-menu-agent-dot {
  position: absolute;
  display: inline-block;
  width: 8 * @pr;
  height: 8 * @pr;
  border-radius: 4 * @pr;
  background: @antBlue;
  z-index: 99;
}

.action-menu-dot {
  right: 4 * @pr;
  top: 6 * @pr;
}

.action-menu-account-dot,
.action-menu-help-dot,
.action-menu-agent-dot {
  right: 5 * @pr;
  top: 20 * @pr;
}

.menu-list {
  padding: 0 0;
}

.menu-list .mu-item-title {
  font-size: 15 * @pr;
}

.list .feed-group-item,
.list .feed-item {
  margin-top: 8 * @pr;
  cursor: pointer;
}

.list .active-item {
  box-shadow: 0 0 4 * @pr 0 @antInk;
}

.list-upper {
  display: flex;
  flex-direction: column-reverse;
}

.empty-placeholder-wrapper,
.list-placeholder-wrapper {
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: default;
}

.empty-placeholder,
.list-placeholder {
  margin: auto;
  opacity: 0.33;
}

.empty-placeholder {
  font-size: 36 * @pr;
  font-family: Helvetica, Arial, sans-serif;
  color: darken(@antBackGrey, 20%);
  text-align: center;

  .icon-add {
    display: inline-block;
    font-size: 40 * @pr;
    margin-left: 4px;
    margin-right: 4px;
    color: @antTextSemi;
  }
}

/** https://tobiasahlin.com/spinkit/ */
.spinner {
  width: 70px;
  text-align: center;
}

.spinner > div {
  width: 18px;
  height: 18px;
  background-color: darken(@antBackGrey, 20%);

  border-radius: 100%;
  display: inline-block;
  -webkit-animation: sk-bouncedelay 1.4s infinite ease-in-out both;
  animation: sk-bouncedelay 1.4s infinite ease-in-out both;
}

.spinner .bounce1 {
  -webkit-animation-delay: -0.32s;
  animation-delay: -0.32s;
}

.spinner .bounce2 {
  -webkit-animation-delay: -0.16s;
  animation-delay: -0.16s;
}

@-webkit-keyframes sk-bouncedelay {
  0%,
  80%,
  100% {
    -webkit-transform: scale(0);
  }
  40% {
    -webkit-transform: scale(1);
  }
}

@keyframes sk-bouncedelay {
  0%,
  80%,
  100% {
    -webkit-transform: scale(0);
    transform: scale(0);
  }
  40% {
    -webkit-transform: scale(1);
    transform: scale(1);
  }
}

.list-enter-active,
.list-leave-active {
  transition: all 1s ease;
}

.list-enter,
.list-leave-to {
  opacity: 0;
}
</style>

<style lang="less">
@import "~@/styles/common";
 .vip-expired-banner {
  position: sticky; top: 0; z-index: 2; display: flex; align-items: center;
  gap: 8px; min-height: 44px; padding: 8px 16px;
  background: lighten(@antGold, 47%); color: darken(@antGold, 22%); cursor: pointer;
  font-size: 14px; line-height: 22px;
  &:hover { background: lighten(@antGold, 44%); }
  &:focus-visible { outline: 2px solid currentColor; outline-offset: -3px; }
}
.vip-expired-banner-icon { display: flex; flex: none; color: @antGold; }
.vip-expired-banner-text { color: darken(@antGold, 22%); flex: auto; }
.vip-expired-banner-arrow { color: darken(@antGold, 22%); flex: none; display: inline-flex; align-items: center; }
</style>

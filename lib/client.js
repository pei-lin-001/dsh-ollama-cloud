/**
 * dsh-ollama-cloud — browser half.
 *
 * Written directly in the loader's factory form (no bundler, no build step):
 * executing this file only registers the factory; the plugin body runs when the
 * shell materializes it. Everything it needs from the host arrives over the
 * same-origin routes the host half registers, so no Typert codegen is involved
 * and the API key never reaches the browser.
 *
 * Contributes:
 *   - a Settings section styled like the shipped settings pages (one CSS pass,
 *     design tokens with fallbacks so the older web runtime still renders)
 *   - a sidebar footer chip with the two quota bars
 */
window.__ModuleLoader__.load({
  id: 'dsh-ollama-cloud',
  factory: (require) => {
    const module = { exports: {} }
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const Button = primitives.Button

    const ROUTES = {
      status: '/_dsh/ollama-cloud/status',
      usage: '/_dsh/ollama-cloud/usage',
      key: '/_dsh/ollama-cloud/key',
      sync: '/_dsh/ollama-cloud/sync',
      context: '/_dsh/ollama-cloud/context',
    }
    const USAGE_POLL_MS = 5 * 60 * 1000

    /** UI copy. Chinese-first: the harness locale differs per install. */
    const copy = {
      nav: 'Ollama Cloud',
      title: 'Ollama Cloud',
      keyLabel: 'API Key',
      connection: '连接',
      keyPlaceholder: '粘贴 ollama.com 的 API key',
      save: '保存并同步',
      saving: '同步中…',
      replace: '更新密钥',
      remove: '删除密钥',
      resync: '重新拉取模型',
      configured: '已配置',
      missing: '未配置',
      models: '个模型',
      lastSync: '上次同步',
      never: '从未',
      synced: '目录已同步',
      unchanged: '目录无变化',
      quota: '套餐额度',
      session: '会话',
      weekly: '每周',
      used: '已用',
      remaining: '剩余',
      resetting: '即将重置',
      minutesLater: '分钟后重置',
      hoursLater: '小时后重置',
      daysLater: '天后重置',
      unused: '额度信息不可用',
      requests: '次请求',
      requestsShort: '请求',
      inputTokens: '输入',
      cachedTokens: '缓存',
      outputTokens: '输出',
      totalTokens: '合计',
      thinking: '其中思考',
      cost: '费用',
      historyTitle: '用量统计',
      spanTitle: '时间跨度',
      span24h: '24 小时',
      span7d: '7 天',
      span30d: '30 天',
      span90d: '90 天',
      spanAll: '全部',
      unitRequests: '每格请求数',
      unitTokens: '每格 token（输入+缓存+输出）',
      metricRequests: '请求',
      metricTokens: '合计 token',
      historyServerNote: '请求数来自官方接口（含其他客户端），token 来自本机计量。',
      historyLocalNote: '超出官方接口范围，请求数与 token 均为本机计量。',
      historySince: '统计自',
      historyEmpty: '这段时间没有记录。',
      contextSeat: '上下文',
      contextSeatTitle: '上下文窗口，点击设置',
      contextTitle: '模型上下文',
      contextSave: '保存',
      contextReset: '恢复目录值',
      contextInvalid: '上下文长度必须是正整数。',
      overridden: '已覆盖',
      catalogValue: '目录值',
      modelSection: '模型分布',
      modelName: '模型',
      noUsage: '配置 API key 后显示额度与用量。',
      updated: '更新于',
      purchased: '附加额度余额',
      refreshUsage: '刷新用量',
      loading: '加载中…',
      keySet: '密钥已保存，目录已更新。',
      keySetSyncFailed: '密钥已保存，但目录同步失败',
      syncFailed: '目录同步失败',
      keyRemoved: '密钥已删除。',
      chipTitle: 'Ollama Cloud 套餐额度（5h / 7d）',
      emptySeries: '暂无数据',
      peak: '峰值',
      total: '合计',
      today: '今天',
    }

    const t = (key) => copy[key] || key

    /** Span keys the history card offers, mirroring USAGE_SPANS on the host. */
    const SPAN_KEYS = ['24h', '7d', '30d', '90d', 'all']
    const spanLabel = (key) => t(key === 'all' ? 'spanAll' : `span${key}`)

    /** Design tokens of the shipped settings pages, with older-runtime fallbacks. */
    const css = `
.doc-section{max-width:720px;color:var(--dsw-alias-label-primary);display:flex;flex-direction:column;gap:12px;font:inherit}
.doc-head{display:flex;align-items:flex-start;gap:12px}
.doc-title{margin:0;font-size:16px;font-weight:500;line-height:24px}
.doc-status{display:inline-flex;align-items:center;gap:6px;margin-left:auto;flex:none;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.doc-dot{width:8px;height:8px;border-radius:50%;flex:none;background:var(--dsw-alias-state-success-primary,#16a34a)}
.doc-dot[data-missing="true"]{background:var(--dsw-alias-state-error-primary,#dc2626)}
.doc-rows{display:flex;flex-direction:column;gap:12px}
.doc-card{border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2,rgba(0,0,0,.12)));background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,transparent));border-radius:var(--dsw-radius-xl,14px);padding:14px 16px;display:flex;flex-direction:column;gap:12px}
.doc-card-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.doc-card-title{font-size:13px;font-weight:500;line-height:20px}
.doc-card-note{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.doc-card-actions{margin-left:auto;display:inline-flex;gap:6px}
.doc-row{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.doc-field{display:flex;align-items:center;gap:10px;flex:1 1 100%}
.doc-input{flex:1 1 240px;box-sizing:border-box;height:36px;border:.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:var(--dsw-radius-md,10px);padding:0 10px;background:var(--dsw-alias-bg-base,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.doc-input:focus{border-color:var(--dsw-static-deepseek-450,var(--dsw-alias-brand-primary,#4d6bfe));box-shadow:0 0 0 2px var(--dsw-alias-state-business-primary,rgba(77,107,254,.25))}
.doc-input:disabled{opacity:.55;cursor:not-allowed}
.doc-field-label{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);min-width:64px;flex:none}
.doc-hint{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.doc-error{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary,#dc2626)}
.doc-success{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-state-success-primary,#16a34a)}
.doc-sep{height:1px;background:var(--dsw-alias-border-l1,var(--dsw-alias-border-l2,rgba(0,0,0,.08)));margin:2px 0}
.doc-quota{display:flex;flex-direction:column;gap:4px}
.doc-quota-line{display:flex;align-items:center;gap:12px;min-width:0}
.doc-quota-label{flex:0 0 86px;font-size:13px;line-height:20px}
.doc-quota-track{position:relative;flex:1 1 auto;min-width:0;height:10px;border-radius:999px;background:var(--dsw-alias-border-l2,rgba(0,0,0,.14));box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3,rgba(0,0,0,.06))}
.doc-quota-fill{position:absolute;inset:0 auto 0 0;min-width:3px;border-radius:999px;transition:width 240ms ease}
.doc-quota-tick{position:absolute;top:0;bottom:0;width:1px;background:var(--dsw-alias-bg-layer-1,rgba(255,255,255,.75))}
.doc-quota-value{flex:0 0 88px;text-align:right;font-size:13px;line-height:20px;font-variant-numeric:tabular-nums}
.doc-quota-meta{align-self:flex-end;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));white-space:nowrap}
.doc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:8px}
.doc-stat{border:.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.1));border-radius:var(--dsw-radius-md,10px);padding:8px 10px;display:flex;flex-direction:column;gap:2px}
.doc-stat-label{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.doc-stat-value{font-size:15px;line-height:22px;font-weight:500;font-variant-numeric:tabular-nums}
.doc-split{display:flex;height:8px;border-radius:999px;overflow:hidden;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-border-l2,rgba(0,0,0,.08)))}
.doc-split-part{height:100%}
.doc-legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.doc-legend-item{display:inline-flex;align-items:center;gap:6px}
.doc-legend-total{font-weight:500;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}
.doc-swatch{width:8px;height:8px;border-radius:2px;flex:none}
.doc-chart{position:relative;height:64px;margin:2px 0 6px}
.doc-chart[data-weekly="true"]{height:72px}
.doc-chart svg{display:block;width:100%;height:100%;overflow:visible}
.doc-chart-line{fill:none}
.doc-chart-hit{fill:transparent}
.doc-chart-dot{position:absolute;width:7px;height:7px;margin:-3.5px 0 0 -3.5px;border-radius:50%;box-shadow:0 0 0 2px var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1,#fff));pointer-events:none}
.doc-axis{display:flex;justify-content:space-between;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.doc-table{display:flex;flex-direction:column;gap:2px}
.doc-table[data-compact="true"] .doc-table-head,.doc-table[data-compact="true"] .doc-table-row{grid-template-columns:minmax(0,1.6fr) 72px}
.doc-table-head,.doc-table-row{display:grid;grid-template-columns:minmax(0,1.4fr) 52px 66px 66px 72px 66px;gap:8px;align-items:center;padding:6px 8px;border-radius:var(--dsw-radius-sm,8px)}
.doc-table-head{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.doc-table-row{font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}
.doc-table-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.04))}
.doc-table-model{display:flex;align-items:center;gap:8px;min-width:0}
.doc-table-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.doc-table-bar{position:relative;height:4px;border-radius:999px;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-border-l2,rgba(0,0,0,.08)));flex:1 1 40px;min-width:32px}
.doc-table-bar-fill{position:absolute;inset:0 auto 0 0;border-radius:999px;background:var(--dsw-static-deepseek-450,var(--dsw-alias-brand-primary,#4d6bfe))}
.doc-num{text-align:right;color:var(--dsw-alias-label-secondary)}
.doc-toggle{display:inline-flex;gap:2px;padding:2px;border-radius:999px;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.06)))}
.doc-toggle button{border:none;background:none;font:inherit;font-size:11px;line-height:16px;padding:2px 8px;border-radius:999px;color:var(--dsw-alias-label-secondary);cursor:pointer}
.doc-toggle button[data-active="true"]{background:var(--dsw-alias-bg-base,var(--dsw-alias-bg-layer-1,#fff));color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(0,0,0,.06)}
.doc-chip{display:flex;flex-direction:column;gap:5px;box-sizing:border-box;flex:1 1 100%;min-width:0;max-width:100%;font:inherit;font-size:11px;line-height:14px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));background:none;border:none;padding:2px 0 4px;cursor:default}
.doc-chip[data-wide="false"]{align-items:center;gap:4px}
.doc-chip-row{display:grid;grid-template-columns:16px minmax(0,1fr) auto;align-items:center;gap:6px;min-width:0}
.doc-chip[data-wide="false"] .doc-chip-row{grid-template-columns:minmax(0,1fr);gap:0}
.doc-chip-label{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.doc-chip-track{position:relative;display:block;height:6px;border-radius:999px;background:var(--dsw-alias-border-l2,rgba(0,0,0,.14));box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3,rgba(0,0,0,.05));overflow:hidden}
.doc-chip[data-wide="false"] .doc-chip-track{height:4px;width:100%}
.doc-chip-fill{position:absolute;inset:0 auto 0 0;display:block;min-width:4px;border-radius:999px;transition:width 240ms ease}
.doc-chip-value{text-align:right;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}
@media(max-width:560px){.doc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.doc-quota-label{flex-basis:64px}.doc-quota-value{flex-basis:76px}.doc-table-head,.doc-table-row{grid-template-columns:minmax(0,1.4fr) 44px 60px 60px}.doc-table-head span:nth-child(5),.doc-table-row span:nth-child(5),.doc-table-head span:nth-child(6),.doc-table-row span:nth-child(6){display:none}}
.doc-seat{display:inline-flex;align-items:center;min-width:0}
.doc-seat-button{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 8px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:1;cursor:pointer;white-space:nowrap}
.doc-seat-button:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
.doc-seat-button[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover,rgba(0,0,0,.05))}
.doc-seat-key{color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.doc-pop{position:fixed;z-index:100;display:flex;flex-direction:column;gap:10px;width:272px;box-sizing:border-box;padding:14px;border-radius:var(--dsw-radius-xl,14px);border:.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.12));background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1,#fff));box-shadow:0 12px 32px rgba(0,0,0,.18);color:var(--dsw-alias-label-primary)}
.doc-pop-head{display:flex;flex-direction:column;gap:2px;min-width:0}
.doc-pop-title{font-size:13px;font-weight:500;line-height:20px}
.doc-pop-sub{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.doc-pop-row{display:flex;align-items:center;gap:8px}
.doc-pop-input{flex:1;min-width:0;box-sizing:border-box;height:32px;border:.5px solid var(--dsw-alias-border-l2,rgba(0,0,0,.14));border-radius:var(--dsw-radius-md,10px);padding:0 10px;background:var(--dsw-alias-bg-base,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.doc-pop-input:focus{border-color:var(--dsw-static-deepseek-450,var(--dsw-alias-brand-primary,#4d6bfe))}
.doc-pop-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary))}
.doc-pop-error{margin:0;font-size:11px;line-height:16px;color:var(--dsw-alias-state-error-primary,#dc2626)}
`

    let styleInstalled = false
    function installStyles() {
      if (styleInstalled || typeof document === 'undefined') return
      const element = document.createElement('style')
      element.dataset.plugin = 'dsh-ollama-cloud'
      element.textContent = css
      document.head.appendChild(element)
      styleInstalled = true
    }

    // --- data helpers ---------------------------------------------------------

    /** Same-origin JSON call against the host half; throws the host's message. */
    async function call(path, options) {
      const response = await fetch(path, {
        credentials: 'same-origin',
        ...options,
        headers: { Accept: 'application/json', ...(options && options.body ? { 'Content-Type': 'application/json' } : {}) },
      })
      const body = await response.json().catch(() => undefined)
      if (!response.ok) throw new Error((body && body.error && body.error.message) || `HTTP ${response.status}`)
      if (body && body.ok === false) throw new Error((body.error && body.error.message) || 'request failed')
      return body
    }

    /** 1234 -> "1.2k", 1200000 -> "1.2M"; undefined stays a dash. */
    const num = (value) => {
      if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
      if (value < 1000) return String(Math.round(value))
      if (value < 1000000) return `${(value / 1000).toFixed(value < 10000 ? 1 : 0)}k`
      return `${(value / 1000000).toFixed(1)}M`
    }
    const clock = (value) => {
      const at = Date.parse(value)
      if (!Number.isFinite(at)) return ''
      return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    const day = (value) => {
      const at = Date.parse(value)
      if (!Number.isFinite(at)) return ''
      return new Date(at).toLocaleDateString([], { month: 'numeric', day: 'numeric' })
    }
    /** Quota color: green until 60% used, amber to 80%, red beyond. */
    const quotaColor = (used) =>
      used >= 80
        ? 'var(--dsw-alias-state-error-primary,#dc2626)'
        : used >= 60
          ? 'var(--dsw-alias-state-warn-primary,#d97706)'
          : 'var(--dsw-alias-state-success-primary,#16a34a)'

    /** Reset countdown in the app's own phrasing. */
    function resetText(resetsAt) {
      const at = Date.parse(resetsAt)
      if (!Number.isFinite(at)) return ''
      const minutes = Math.max(0, Math.round((at - Date.now()) / 60000))
      if (minutes < 1) return t('resetting')
      if (minutes < 60) return `${minutes} ${t('minutesLater')}`
      const hours = Math.floor(minutes / 60)
      if (hours < 24) return `${hours} ${t('hoursLater')}`
      return `${Math.floor(hours / 24)} ${t('daysLater')}`
    }

    // --- presentational pieces ------------------------------------------------

    /** One quota row: a fixed-width line (label, track, used %) plus reset detail. */
    function QuotaRow(props) {
      // `window` is a global in the browser half: take it as `quota` locally.
      const { label, window: quota } = props
      if (quota === undefined || quota.usedPercent === undefined) {
        return h(
          'div',
          { className: 'doc-quota' },
          h(
            'div',
            { className: 'doc-quota-line' },
            h('span', { className: 'doc-quota-label' }, label),
            h('span', { className: 'doc-hint' }, t('unused')),
          ),
        )
      }
      const used = Math.min(Math.max(quota.usedPercent, 0), 100)
      return h(
        'div',
        { className: 'doc-quota' },
        h(
          'div',
          { className: 'doc-quota-line' },
          h('span', { className: 'doc-quota-label' }, label),
          h(
            'span',
            { className: 'doc-quota-track', title: `${t('used')} ${used}%` },
            h('span', { className: 'doc-quota-fill', style: { width: `${used}%`, background: quotaColor(used) } }),
            h('span', { className: 'doc-quota-tick', style: { left: '60%' } }),
            h('span', { className: 'doc-quota-tick', style: { left: '80%' } }),
          ),
          h('span', { className: 'doc-quota-value' }, `${t('used')} ${used}%`),
        ),
        h(
          'span',
          { className: 'doc-quota-meta' },
          typeof quota.remainingPercent === 'number' ? `${t('remaining')} ${quota.remainingPercent}%` : '',
          resetText(quota.resetsAt) === '' ? '' : ` · ${resetText(quota.resetsAt)}`,
        ),
      )
    }

    /**
     * Segmented token composition. The counts are disjoint: input excludes cache
     * reads, and output already includes reasoning, so the widths are taken over
     * all three rather than making the cache segment overflow the bar.
     */
    function TokenSplit(props) {
      const { window: quota } = props
      if (quota === undefined) return null
      const input = typeof quota.inputTokens === 'number' ? quota.inputTokens : undefined
      const cached = typeof quota.cachedTokens === 'number' ? quota.cachedTokens : undefined
      const output = typeof quota.outputTokens === 'number' ? quota.outputTokens : undefined
      const reasoning = typeof quota.reasoningTokens === 'number' ? quota.reasoningTokens : 0
      if (input === undefined && output === undefined) return null
      const total = Math.max((input ?? 0) + (cached ?? 0) + (output ?? 0), 1)
      const text = (part) =>
        part.key === 'outputTokens' && reasoning > 0
          ? `${t(part.key)} ${num(part.value)}（${t('thinking')} ${num(reasoning)}）`
          : `${t(part.key)} ${num(part.value)}`
      const parts = [
        { key: 'inputTokens', value: input, opacity: 0.35 },
        { key: 'cachedTokens', value: cached, opacity: 0.18 },
        { key: 'outputTokens', value: output, opacity: 1 },
      ].filter((part) => typeof part.value === 'number' && part.value > 0)
      if (parts.length === 0) return null
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
        h(
          'div',
          { className: 'doc-split' },
          ...parts.map((part) =>
            h('span', {
              key: part.key,
              className: 'doc-split-part',
              style: { width: `${(part.value / total) * 100}%`, background: 'var(--dsw-static-deepseek-450,var(--dsw-alias-brand-primary,#4d6bfe))', opacity: part.opacity },
              title: text(part),
            }),
          ),
        ),
        h(
          'div',
          { className: 'doc-legend' },
          ...parts.map((part) =>
            h(
              'span',
              { key: part.key, className: 'doc-legend-item' },
              h('span', { className: 'doc-swatch', style: { background: 'var(--dsw-static-deepseek-450,var(--dsw-alias-brand-primary,#4d6bfe))', opacity: part.opacity } }),
              text(part),
            ),
          ),
          // The headline number of the same bar: input + cache + output.
          h(
            'span',
            { className: 'doc-legend-item', title: t('unitTokens') },
            h('span', { className: 'doc-legend-total' }, `${t('totalTokens')} ${num((input ?? 0) + (cached ?? 0) + (output ?? 0))}`),
          ),
        ),
      )
    }

    // --- curve chart ----------------------------------------------------------

    const CURVE_WIDTH = 100
    const CURVE_HEIGHT = 100
    const CURVE_TOP = 6
    const round2 = (value) => Math.round(value * 100) / 100

    /** Evenly spaced points in the viewBox, scaled against the series peak. */
    function curvePoints(values, peak) {
      const count = values.length
      return values.map((value, index) => ({
        x: count === 1 ? CURVE_WIDTH / 2 : (index / (count - 1)) * CURVE_WIDTH,
        y: CURVE_HEIGHT - (Math.max(0, value) / peak) * (CURVE_HEIGHT - CURVE_TOP),
      }))
    }

    /** Catmull-Rom cubic segments; the caller supplies the leading `M`. */
    function curveSegments(points) {
      let d = ''
      for (let index = 0; index < points.length - 1; index++) {
        const before = points[index - 1] ?? points[index]
        const from = points[index]
        const to = points[index + 1]
        const after = points[index + 2] ?? to
        const c1x = from.x + (to.x - before.x) / 6
        const c1y = Math.min(CURVE_HEIGHT, Math.max(0, from.y + (to.y - before.y) / 6))
        const c2x = to.x - (after.x - from.x) / 6
        const c2y = Math.min(CURVE_HEIGHT, Math.max(0, to.y - (after.y - from.y) / 6))
        d += ` C${round2(c1x)},${round2(c1y)} ${round2(c2x)},${round2(c2y)} ${round2(to.x)},${round2(to.y)}`
      }
      return d
    }

    function linePath(points) {
      if (points.length === 0) return ''
      return `M${round2(points[0].x)},${round2(points[0].y)}${curveSegments(points)}`
    }

    function areaPath(points) {
      if (points.length === 0) return ''
      const first = points[0]
      const last = points[points.length - 1]
      return `M${round2(first.x)},${CURVE_HEIGHT} L${round2(first.x)},${round2(first.y)}${curveSegments(points)} L${round2(last.x)},${CURVE_HEIGHT} Z`
    }

    /** Label for one bucket: a clock when hourly, a date when daily. */
    const bucketLabel = (from, granularity) => (granularity === 'hour' ? clock(from) : day(from))

    /**
     * Smooth area chart. Points live in a 100x100 viewBox and the SVG stretches
     * to the container, so nothing needs measuring and it stays sharp on resize.
     * @param {{buckets: object[], metric?: 'requests'|'tokens', granularity?: string}} props
     */
    function CurveChart(props) {
      const { buckets, granularity = 'hour' } = props
      const [hover, setHover] = React.useState(null)
      if (!Array.isArray(buckets) || buckets.length === 0) return h('span', { className: 'doc-hint' }, t('emptySeries'))
      // A token chart needs token columns; without them it falls back to the
      // series every plan reports, so the card is never a flat empty curve.
      const useTokens = props.metric === 'tokens' && buckets.some((bucket) => typeof bucket.totalTokens === 'number')
      const values = buckets.map((bucket) => (useTokens ? (bucket.totalTokens ?? 0) : (bucket.requests ?? 0)))
      const peak = Math.max(1, ...values)
      const points = curvePoints(values, peak)
      const fill = 'var(--dsw-static-deepseek-450,var(--dsw-alias-brand-primary,#4d6bfe))'
      const tooltip = (bucket) => {
        const parts = [bucketLabel(bucket.from, granularity), `${t('requestsShort')} ${bucket.requests ?? 0}`]
        if (typeof bucket.totalTokens === 'number') parts.push(`${t('totalTokens')} ${num(bucket.totalTokens)}`)
        if (typeof bucket.inputTokens === 'number') parts.push(`${t('inputTokens')} ${num(bucket.inputTokens)}`)
        if (typeof bucket.cachedTokens === 'number') parts.push(`${t('cachedTokens')} ${num(bucket.cachedTokens)}`)
        if (typeof bucket.outputTokens === 'number') parts.push(`${t('outputTokens')} ${num(bucket.outputTokens)}`)
        return parts.join(' · ')
      }
      return h(
        'div',
        {
          className: 'doc-chart',
          'data-weekly': granularity === 'hour' ? 'false' : 'true',
          title: `${t('peak')} ${num(peak)}`,
          onPointerLeave: () => setHover(null),
        },
        h(
          'svg',
          { viewBox: `0 0 ${CURVE_WIDTH} ${CURVE_HEIGHT}`, preserveAspectRatio: 'none' },
          h('line', {
            key: 'baseline',
            x1: 0,
            y1: CURVE_HEIGHT,
            x2: CURVE_WIDTH,
            y2: CURVE_HEIGHT,
            stroke: 'var(--dsw-alias-border-l2,rgba(0,0,0,.12))',
            strokeWidth: 1,
            vectorEffect: 'non-scaling-stroke',
          }),
          h('path', { key: 'area', d: areaPath(points), fill, opacity: useTokens ? 0.22 : 0.18 }),
          h('path', {
            key: 'line',
            className: 'doc-chart-line',
            d: linePath(points),
            stroke: fill,
            strokeWidth: 1.5,
            vectorEffect: 'non-scaling-stroke',
          }),
          ...buckets.map((bucket, index) => {
            const left = index === 0 ? 0 : (points[index - 1].x + points[index].x) / 2
            const right = index === buckets.length - 1 ? CURVE_WIDTH : (points[index].x + points[index + 1].x) / 2
            // The column is only the pointer target; the feedback is a dot on
            // the curve at this bucket's data point.
            return h(
              'rect',
              {
                key: `hit-${bucket.from || index}`,
                className: 'doc-chart-hit',
                x: round2(left),
                y: 0,
                width: round2(Math.max(0.5, right - left)),
                height: CURVE_HEIGHT,
                onPointerEnter: () => setHover(index),
              },
              h('title', null, tooltip(bucket)),
            )
          }),
        ),
        hover !== null && points[hover] !== undefined
          ? h('span', {
              className: 'doc-chart-dot',
              style: { left: `${points[hover].x}%`, top: `${points[hover].y}%`, background: fill },
            })
          : null,
      )
    }

    /** "峰值 47 · 合计 12k" summary for a series, so a chart carries its own scale. */
    function peakNote(buckets, metric) {
      if (!Array.isArray(buckets) || buckets.length === 0) return ''
      // Mirror the chart's own fallback: token columns exist only when the
      // meter (or the plan) reported them for this span.
      const hasTokens = buckets.some((bucket) => typeof bucket.totalTokens === 'number')
      const useTokens = metric === 'tokens' && hasTokens
      const values = buckets.map((bucket) => (useTokens ? (bucket.totalTokens ?? 0) : (bucket.requests ?? 0)))
      const peak = Math.max(0, ...values)
      const total = values.reduce((sum, value) => sum + value, 0)
      return `${t('peak')} ${num(peak)} · ${t('totalTokens')} ${num(total)}`
    }

    /** Axis captions for a bucket series: clocks for hours, dates for days. */
    function Axis(props) {
      const { buckets, granularity = 'hour' } = props
      if (!Array.isArray(buckets) || buckets.length === 0) return null
      if (granularity === 'hour') {
        const first = buckets[0] && buckets[0].from
        const middle = buckets[Math.floor(buckets.length / 2)] && buckets[Math.floor(buckets.length / 2)].from
        const last = buckets[buckets.length - 1] && buckets[buckets.length - 1].from
        return h('div', { className: 'doc-axis' }, h('span', null, clock(first)), h('span', null, clock(middle)), h('span', null, clock(last)))
      }
      const picks = [buckets[0], buckets[Math.floor(buckets.length / 2)], buckets[buckets.length - 1]]
      return h(
        'div',
        { className: 'doc-axis' },
        ...picks.map((bucket, index) => h('span', { key: index }, day(bucket && bucket.from))),
      )
    }

    /** One headline number. */
    function Stat(props) {
      return h(
        'div',
        { className: 'doc-stat' },
        h('span', { className: 'doc-stat-label' }, props.label),
        h('span', { className: 'doc-stat-value' }, props.value),
      )
    }

    /** Per-model breakdown table with an inline magnitude bar. */
    function ModelTable(props) {
      const { models } = props
      if (!Array.isArray(models) || models.length === 0) return h('span', { className: 'doc-hint' }, t('emptySeries'))
      const rows = models.slice(0, 8)
      const peak = Math.max(1, ...rows.map((row) => row.requests ?? 0))
      // Without token columns there is nothing to show beyond request counts, so
      // the numeric columns collapse instead of being dotted with dashes.
      const compact = !rows.some((row) => typeof row.inputTokens === 'number')
      return h(
        'div',
        { className: 'doc-table', 'data-compact': compact ? 'true' : 'false' },
        h(
          'div',
          { className: 'doc-table-head' },
          h('span', null, t('modelName')),
          h('span', { className: 'doc-num' }, t('requestsShort')),
          compact ? null : h('span', { className: 'doc-num' }, t('totalTokens')),
          compact ? null : h('span', { className: 'doc-num' }, t('inputTokens')),
          compact ? null : h('span', { className: 'doc-num' }, t('cachedTokens')),
          compact ? null : h('span', { className: 'doc-num' }, t('outputTokens')),
        ),
        ...rows.map((row) =>
          h(
            'div',
            { key: row.model, className: 'doc-table-row' },
            h(
              'span',
              { className: 'doc-table-model' },
              h('span', { className: 'doc-table-name', title: row.model }, row.model),
              h(
                'span',
                { className: 'doc-table-bar' },
                h('span', { className: 'doc-table-bar-fill', style: { width: `${((row.requests ?? 0) / peak) * 100}%` } }),
              ),
            ),
            h('span', { className: 'doc-num' }, String(row.requests ?? 0)),
            compact ? null : h('span', { className: 'doc-num' }, num(row.totalTokens)),
            compact ? null : h('span', { className: 'doc-num' }, num(row.inputTokens)),
            compact ? null : h('span', { className: 'doc-num' }, num(row.cachedTokens)),
            compact ? null : h('span', { className: 'doc-num' }, num(row.outputTokens)),
          ),
        ),
      )
    }

    // --- settings section -----------------------------------------------------

    function SettingsSection() {
      installStyles()
      const [status, setStatus] = React.useState(undefined)
      const [usage, setUsage] = React.useState(undefined)
      const [keyDraft, setKeyDraft] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [error, setError] = React.useState(undefined)
      const [notice, setNotice] = React.useState(undefined)
      // Span of the history card, and which series it plots. Tokens default on:
      // they are what the plan bar does not show, and the chart falls back to
      // requests by itself when no token columns exist for the span.
      const [span, setSpan] = React.useState('7d')
      const [metric, setMetric] = React.useState('tokens')

      const loadStatus = React.useCallback(async () => {
        try {
          const next = await call(ROUTES.status)
          setStatus(next)
          return next
        } catch (cause) {
          setError(cause.message)
          return undefined
        }
      }, [])
      const loadUsage = React.useCallback(async (force, spanKey) => {
        try {
          const query = new URLSearchParams()
          if (spanKey) query.set('span', spanKey)
          if (force) query.set('force', '1')
          const suffix = query.toString()
          const next = await call(`${ROUTES.usage}${suffix === '' ? '' : `?${suffix}`}`)
          setUsage(next.ok ? next.usage : undefined)
          if (!next.ok && next.error) setError(next.error.message)
          return next
        } catch (cause) {
          setError(cause.message)
          return undefined
        }
      }, [])

      React.useEffect(() => {
        let live = true
        loadStatus().then((next) => {
          if (live && next && next.configured) loadUsage(false, span)
        })
        return () => {
          live = false
        }
        // `span` is read once here on purpose: the effect below owns changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [loadStatus, loadUsage])

      // A span switch only re-asks the host for that span's history; the plan
      // windows and the key are untouched, so nothing else reloads.
      React.useEffect(() => {
        if (status === undefined || status.configured !== true) return
        void loadUsage(false, span)
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [span])

      const run = async (work) => {
        setBusy(true)
        setError(undefined)
        setNotice(undefined)
        try {
          await work()
        } catch (cause) {
          setError(cause.message)
        } finally {
          setBusy(false)
        }
      }
      /** Sync outcome of a write: a failed sync must never read as success. */
      const syncOf = (result) => (result && result.status && result.status.sync) || {}
      const syncError = (title, sync) => new Error(`${title}：${sync.message || sync.code || 'unknown'}`)
      const save = () =>
        run(async () => {
          const key = keyDraft.trim()
          if (key.length === 0) throw new Error(t('keyPlaceholder'))
          const result = await call(ROUTES.key, { method: 'POST', body: JSON.stringify({ key }) })
          setStatus(result.status)
          setKeyDraft('')
          const sync = syncOf(result)
          if (sync.ok !== true) throw syncError(t('keySetSyncFailed'), sync)
          setNotice(t('keySet'))
          await loadUsage(true, span)
        })
      const remove = () =>
        run(async () => {
          const result = await call(ROUTES.key, { method: 'POST', body: JSON.stringify({ remove: true }) })
          setStatus(result.status)
          setUsage(undefined)
          setNotice(t('keyRemoved'))
        })
      const resync = () =>
        run(async () => {
          const result = await call(ROUTES.sync, { method: 'POST', body: '{}' })
          setStatus(result.status)
          const sync = syncOf(result)
          if (sync.ok !== true) throw syncError(t('syncFailed'), sync)
          setNotice(sync.changed ? t('synced') : t('unchanged'))
        })
      const refreshUsage = () =>
        run(async () => {
          await loadUsage(true, span)
        })
      const configured = status !== undefined && status.configured === true
      const sync = (status && status.sync) || {}
      const lastSync =
        sync.at === undefined || sync.at === 0
          ? t('never')
          : `${new Date(sync.at).toLocaleString()}${sync.ok === false ? ` — ${sync.message || sync.code}` : ''}`
      const balance = (usage && usage.balance) || {}
      const fiveHour = usage && usage.fiveHour
      const sevenDay = usage && usage.sevenDay
      const history = (usage && usage.history) || {}
      const buckets = history.buckets || []
      const totals = history.totals || {}
      const spanName = spanLabel(span)
      const sourceNote =
        history.source === 'local'
          ? t('historyLocalNote')
          : history.source === 'server'
            ? t('historyServerNote')
            : ''
      const sinceNote =
        typeof history.since === 'string' ? `${t('historySince')} ${day(history.since)}` : ''

      return h(
        'section',
        { className: 'doc-section', 'aria-label': t('title') },
        h(
          'div',
          { className: 'doc-head' },
          h('div', null, h('h2', { className: 'doc-title' }, t('title'))),
          h(
            'span',
            { className: 'doc-status' },
            h('span', { className: 'doc-dot', 'data-missing': configured ? 'false' : 'true' }),
            status === undefined ? t('loading') : configured ? `${t('configured')} · ${status.modelCount} ${t('models')}` : t('missing'),
          ),
        ),

        h(
          'div',
          { className: 'doc-rows' },
          h(
            'div',
            { className: 'doc-card' },
            h(
              'div',
              { className: 'doc-card-head' },
              h('span', { className: 'doc-card-title' }, t('connection')),
              configured
                ? h(
                    'span',
                    { className: 'doc-card-actions' },
                    h(Button, { type: 'button', size: 'sm', variant: 'outline', onClick: resync, disabled: busy }, t('resync')),
                  )
                : null,
            ),
            h(
              'div',
              { className: 'doc-field' },
              h('span', { className: 'doc-field-label' }, t('keyLabel')),
              h('input', {
                className: 'doc-input',
                type: 'password',
                value: keyDraft,
                placeholder: configured ? '••••••••••••' : t('keyPlaceholder'),
                autoComplete: 'off',
                spellCheck: false,
                disabled: busy,
                'aria-label': t('keyLabel'),
                onChange: (event) => setKeyDraft(event.target.value),
              }),
              h(Button, { type: 'button', size: 'sm', variant: 'primary', onClick: save, disabled: busy }, busy ? t('saving') : configured ? t('replace') : t('save')),
              configured ? h(Button, { type: 'button', size: 'sm', variant: 'ghost', onClick: remove, disabled: busy }, t('remove')) : null,
            ),
            h('div', { className: 'doc-row' }, h('span', { className: 'doc-hint' }, `${t('lastSync')}：${lastSync}`)),
            error ? h('p', { className: 'doc-error' }, error) : null,
            notice ? h('p', { className: 'doc-success' }, notice) : null,
          ),

          configured
            ? h(
                'div',
                { className: 'doc-card' },
                h(
                  'div',
                  { className: 'doc-card-head' },
                  h('span', { className: 'doc-card-title' }, t('quota')),
                  h(
                    'span',
                    { className: 'doc-card-actions' },
                    h(Button, { type: 'button', size: 'sm', variant: 'ghost', onClick: refreshUsage, disabled: busy }, t('refreshUsage')),
                  ),
                ),
                h(QuotaRow, { label: `${t('session')} · 5h`, window: balance.session }),
                h(QuotaRow, { label: `${t('weekly')} · 7d`, window: balance.weekly }),
                h('div', { className: 'doc-sep' }),
                h(
                  'div',
                  { className: 'doc-stats' },
                  h(Stat, { label: `5h ${t('requestsShort')}`, value: num(fiveHour && fiveHour.requests) }),
                  h(Stat, { label: `5h ${t('totalTokens')}`, value: num(fiveHour && fiveHour.totalTokens) }),
                  h(Stat, { label: `5h ${t('outputTokens')}`, value: num(fiveHour && fiveHour.outputTokens) }),
                  h(Stat, { label: `7d ${t('requestsShort')}`, value: num(sevenDay && sevenDay.requests) }),
                  h(Stat, { label: `7d ${t('totalTokens')}`, value: num(sevenDay && sevenDay.totalTokens) }),
                  h(Stat, { label: `7d ${t('outputTokens')}`, value: num(sevenDay && sevenDay.outputTokens) }),
                ),
                h(TokenSplit, { window: sevenDay }),
                balance.purchasedUsd !== undefined && balance.purchasedUsd > 0
                  ? h('p', { className: 'doc-hint' }, `${t('purchased')}：$${balance.purchasedUsd.toFixed(2)}`)
                  : null,
                usage && usage.fetchedAt
                  ? h('p', { className: 'doc-hint' }, `${t('updated')} ${clock(new Date(usage.fetchedAt).toISOString())}`)
                  : null,
              )
            : null,

          configured
            ? h(
                'div',
                { className: 'doc-card' },
                h(
                  'div',
                  { className: 'doc-card-head' },
                  h('span', { className: 'doc-card-title' }, t('historyTitle')),
                  h(
                    'span',
                    { className: 'doc-toggle', title: t('spanTitle') },
                    ...SPAN_KEYS.map((key) =>
                      h(
                        'button',
                        { key, type: 'button', 'data-active': span === key ? 'true' : 'false', onClick: () => setSpan(key) },
                        spanLabel(key),
                      ),
                    ),
                  ),
                  h(
                    'span',
                    { className: 'doc-toggle', style: { marginLeft: 'auto' } },
                    h('button', { type: 'button', 'data-active': metric === 'requests' ? 'true' : 'false', onClick: () => setMetric('requests') }, t('metricRequests')),
                    h('button', { type: 'button', 'data-active': metric === 'tokens' ? 'true' : 'false', onClick: () => setMetric('tokens') }, t('metricTokens')),
                  ),
                ),
                h(
                  'div',
                  { className: 'doc-card-head' },
                  h('span', { className: 'doc-card-note' }, metric === 'tokens' ? t('unitTokens') : t('unitRequests')),
                  h(
                    'span',
                    { className: 'doc-card-note', style: { marginLeft: 'auto' }, title: sinceNote },
                    peakNote(buckets, metric),
                  ),
                ),
                h(CurveChart, { buckets, metric, granularity: history.granularity }),
                h(Axis, { buckets, granularity: history.granularity }),
                h('div', { className: 'doc-sep' }),
                h(
                  'div',
                  { className: 'doc-stats' },
                  h(Stat, { label: `${spanName} ${t('requestsShort')}`, value: num(totals.requests) }),
                  h(Stat, { label: `${spanName} ${t('totalTokens')}`, value: num(totals.totalTokens) }),
                  h(Stat, { label: t('inputTokens'), value: num(totals.inputTokens) }),
                  h(Stat, { label: t('cachedTokens'), value: num(totals.cachedTokens) }),
                  h(Stat, { label: t('outputTokens'), value: num(totals.outputTokens) }),
                ),
                sourceNote === '' ? null : h('p', { className: 'doc-hint' }, [sourceNote, sinceNote].filter(Boolean).join(' · ')),
                buckets.length === 0 ? h('p', { className: 'doc-hint' }, t('historyEmpty')) : null,
              )
            : null,

          configured
            ? h(
                'div',
                { className: 'doc-card' },
                h(
                  'div',
                  { className: 'doc-card-head' },
                  h('span', { className: 'doc-card-title' }, t('modelSection')),
                  h('span', { className: 'doc-card-note', style: { marginLeft: 'auto' } }, spanName),
                ),
                h(ModelTable, { models: history.models || [] }),
              )
            : null,

          !configured && status !== undefined ? h('p', { className: 'doc-hint' }, t('noUsage')) : null,
        ),
      )
    }

    // --- sidebar chip ---------------------------------------------------------

    /** Compact footer chip: the two quota bars, hidden without a key. */
    function FooterChip(props) {
      installStyles()
      const [usage, setUsage] = React.useState(undefined)
      const [visible, setVisible] = React.useState(false)

      React.useEffect(() => {
        let live = true
        const load = async () => {
          try {
            const status = await call(ROUTES.status)
            if (!live) return
            setVisible(status.configured === true)
            if (status.configured !== true) {
              setUsage(undefined)
              return
            }
            const next = await call(ROUTES.usage)
            if (live && next.ok) setUsage(next.usage)
          } catch {
            if (live) setVisible(false)
          }
        }
        load()
        const timer = setInterval(load, USAGE_POLL_MS)
        return () => {
          live = false
          clearInterval(timer)
        }
      }, [])

      const balance = usage && usage.balance
      if (!visible || balance === undefined) return null
      // The sidebar hands footer registrants its `wide` flag; the rail has room
      // for two labelled rows, the collapsed rail only for the bars themselves.
      const wide = props.wide !== false
      const row = (label, quota) => {
        if (quota === undefined || quota.usedPercent === undefined) return null
        const used = Math.min(Math.max(quota.usedPercent, 0), 100)
        const detail = [
          `${label} ${t('used')} ${used}%`,
          typeof quota.remainingPercent === 'number' ? `${t('remaining')} ${quota.remainingPercent}%` : '',
          resetText(quota.resetsAt),
        ]
          .filter(Boolean)
          .join(' · ')
        return h(
          'span',
          { key: label, className: 'doc-chip-row', title: detail },
          wide ? h('span', { className: 'doc-chip-label' }, label) : null,
          h(
            'span',
            { className: 'doc-chip-track' },
            h('span', { className: 'doc-chip-fill', style: { width: `${used}%`, background: quotaColor(used) } }),
          ),
          wide ? h('span', { className: 'doc-chip-value' }, `${used}%`) : null,
        )
      }
      return h(
        'span',
        { className: 'doc-chip', 'data-wide': wide ? 'true' : 'false', title: t('chipTitle') },
        row('5h', balance.session),
        row('7d', balance.weekly),
      )
    }

    /** 1048576 -> "1M", 262144 -> "256K". */
    const contextLabel = (value) => {
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return ''
      if (value >= 1048576) return `${Number((value / 1048576).toFixed(value % 1048576 === 0 ? 0 : 1))}M`
      if (value >= 1024) return `${Math.round(value / 1024)}K`
      return String(Math.round(value))
    }

    /**
     * Composer seat beside the model button: shows the selected route model's
     * context window and edits it in place. The model menu itself only exposes
     * a non-interactive inline label slot, so the control lives next to it.
     */
    function ContextSeat({ ctx, useProjection, sessionId }) {
      installStyles()
      const selection = useProjection('modelSelection')
      const [store, setStore] = React.useState(undefined)
      const [status, setStatus] = React.useState(undefined)
      const [open, setOpen] = React.useState(false)
      const [draft, setDraft] = React.useState('')
      const [busy, setBusy] = React.useState(false)
      const [failure, setFailure] = React.useState(undefined)
      const [anchor, setAnchor] = React.useState(undefined)
      const buttonRef = React.useRef(null)
      const panelRef = React.useRef(null)

      const loadStatus = React.useCallback(async () => {
        try {
          setStatus(await call(ROUTES.status))
        } catch {
          // the host may still be starting; keep whatever we had
        }
      }, [])
      React.useEffect(() => {
        void loadStatus()
      }, [loadStatus])
      // The session directory also resolves the catalog default, which the
      // selection projection only reports after the first pick or request.
      React.useEffect(() => {
        try {
          // `directoryFor` hands back the live directory; its `store` is what
          // the model seat itself subscribes to.
          setStore(ctx.get('modelDirectories')?.directoryFor(sessionId)?.store)
        } catch {
          setStore(undefined)
        }
      }, [ctx, sessionId])
      const subscribe = React.useCallback((onChange) => (store === undefined ? () => {} : store.subscribe(onChange)), [store])
      const read = React.useCallback(() => (store === undefined ? undefined : store.getSnapshot()), [store])
      const snapshot = React.useSyncExternalStore(subscribe, read)

      React.useEffect(() => {
        if (!open) return
        const onPointer = (event) => {
          if (panelRef.current && panelRef.current.contains(event.target)) return
          if (buttonRef.current && buttonRef.current.contains(event.target)) return
          setOpen(false)
        }
        const onKey = (event) => {
          if (event.key === 'Escape') setOpen(false)
        }
        document.addEventListener('pointerdown', onPointer, true)
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('pointerdown', onPointer, true)
          document.removeEventListener('keydown', onKey)
        }
      }, [open])

      // A brand-new session has no selection event yet: the directory (when
      // reachable) resolves the catalog default, otherwise the host reports it.
      const fallback =
        status && status.defaultModel && status.defaultModel.provider === status.provider ? status.defaultModel : undefined
      const current = (snapshot && snapshot.current) || (selection && selection.next) || fallback
      const entry =
        current && status && Array.isArray(status.catalog) ? status.catalog.find((row) => row.id === current.model) : undefined
      const visible = status !== undefined && status.configured === true && current != null && entry !== undefined && current.provider === status.provider
      if (!visible) return null

      const toggle = () => {
        if (open) {
          setOpen(false)
          return
        }
        const rect = buttonRef.current.getBoundingClientRect()
        setAnchor({
          left: Math.max(8, Math.min(rect.left, window.innerWidth - 280)),
          bottom: window.innerHeight - rect.top + 8,
        })
        setDraft(entry.contextWindow === null ? '' : String(entry.contextWindow))
        setFailure(undefined)
        setOpen(true)
      }

      const write = async (contextWindow) => {
        setBusy(true)
        setFailure(undefined)
        try {
          const result = await call(ROUTES.context, {
            method: 'POST',
            body: JSON.stringify({ model: current.model, contextWindow }),
          })
          setStatus(result.status)
          const sync = (result.status && result.status.sync) || {}
          if (sync.ok !== true) throw new Error(`${t('syncFailed')}：${sync.message || sync.code || 'unknown'}`)
          setOpen(false)
        } catch (cause) {
          setFailure(cause.message)
        } finally {
          setBusy(false)
        }
      }

      const save = () => {
        const value = Number(draft)
        if (!Number.isInteger(value) || value <= 0) {
          setFailure(t('contextInvalid'))
          return
        }
        void write(value)
      }

      const label = contextLabel(entry.contextWindow) || '—'
      return h(
        'span',
        { className: 'doc-seat' },
        h(
          'button',
          {
            type: 'button',
            ref: buttonRef,
            className: 'doc-seat-button',
            'aria-haspopup': 'dialog',
            'aria-expanded': open ? 'true' : 'false',
            title: `${t('contextSeatTitle')} · ${entry.id}`,
            onClick: toggle,
          },
          h('span', { className: 'doc-seat-key' }, t('contextSeat')),
          h('span', null, label),
        ),
        open && anchor !== undefined
          ? h(
              'div',
              {
                className: 'doc-pop',
                ref: panelRef,
                role: 'dialog',
                'aria-label': t('contextTitle'),
                style: { left: `${anchor.left}px`, bottom: `${anchor.bottom}px` },
              },
              h(
                'div',
                { className: 'doc-pop-head' },
                h('span', { className: 'doc-pop-title' }, t('contextTitle')),
                h('span', { className: 'doc-pop-sub', title: entry.id }, entry.id),
              ),
              h(
                'div',
                { className: 'doc-pop-row' },
                h('input', {
                  className: 'doc-pop-input',
                  value: draft,
                  inputMode: 'numeric',
                  autoFocus: true,
                  disabled: busy,
                  onChange: (event) => setDraft(event.target.value),
                  onKeyDown: (event) => {
                    if (event.key === 'Enter') save()
                  },
                }),
                h(Button, { type: 'button', size: 'sm', variant: 'primary', disabled: busy, onClick: save }, t('contextSave')),
              ),
              h(
                'div',
                { className: 'doc-pop-meta' },
                h('span', null, entry.overridden ? t('overridden') : t('catalogValue')),
                entry.overridden
                  ? h(Button, { type: 'button', size: 'sm', variant: 'ghost', disabled: busy, onClick: () => void write(null) }, t('contextReset'))
                  : null,
              ),
              failure ? h('p', { className: 'doc-pop-error' }, failure) : null,
            )
          : null,
      )
    }

    /** Plugin entry: the Settings section and the footer chip. */
    function apply(ctx) {
      installStyles()
      const slots = ctx.get('slots')
      if (slots === undefined) return
      ctx.effect(
        () =>
          slots.inject('settings.section', () =>
            slots.register({ name: 'settings.section', id: 'ollama-cloud', order: 46, label: () => t('nav') }, SettingsSection),
          ),
        'dsh-ollama-cloud: settings section',
      )
      ctx.effect(
        () =>
          slots.inject('sidebar.footer.action', () =>
            slots.register({ name: 'sidebar.footer.action', id: 'ollama-cloud-usage', order: 10 }, FooterChip),
          ),
        'dsh-ollama-cloud: footer chip',
      )
      ctx.effect(
        () =>
          slots.inject('conversation.input.right', () =>
            slots.register(
              { name: 'conversation.input.right', id: 'ollama-cloud-context', order: 1 },
              (props) => h(ContextSeat, { ...props, ctx }),
            ),
          ),
        'dsh-ollama-cloud: context seat',
      )
    }

    module.exports.apply = apply
    module.exports.inject = ['slots']
    return module.exports
  },
})

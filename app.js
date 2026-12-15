/* MORPHÉ — application logic, templates and local persistence. */
(function () {
  'use strict';

  var BANKS = window.MorpheBanks;

  var STORAGE_KEYS = {
    wrong: 'morphe.wrong.v1',
    stats: 'morphe.stats.v1',
    custom: 'morphe.custom.v1',
    mode: 'morphe.mode.v1'
  };

  var MODE_INFO = {
    en: {
      code: 'EN',
      label: 'English',
      cn: '词性转换',
      full: 'English · 词性转换',
      qType: 'ENGLISH · WORD FORMATION',
      instruction: '用所给词的适当形式填空',
      lemmaLabel: '基础词',
      hintText: '写出正确的词形',
      bankName: '内置题库',
      brief: '<strong>英语词性转换</strong>：给出基础词，在语境中写出正确的词性、派生形式或否定前缀。',
      pills: ['名词后缀', '形容词后缀', '动词化', '副词', '否定前缀'],
      exampleLabel: 'SAMPLE · explain → explanation',
      example: 'Her <b>explanation</b> of the theory was clear.',
      placeholder: 'Her ___ (explain) of the theory was clear. | explain | explanation | 名词 | explain 去 e 加 -ation 构成名词。',
      emptyTitle: 'English 错题本还是空的',
      emptyText: '在词性转换练习中答错的题会自动出现在这里；在错题本里重做并答对，就会自动移出。',
      resultDeco: 'Aa'
    },
    fr: {
      code: 'FR',
      label: 'Français',
      cn: '直陈式现在时',
      full: 'Français · 直陈式现在时',
      qType: 'FRANÇAIS · PRÉSENT DE L’INDICATIF',
      instruction: '用所给动词的直陈式现在时形式填空',
      lemmaLabel: '动词原形',
      hintText: '直陈式现在时 · 注意主语人称',
      bankName: '内置题库',
      brief: '<strong>法语直陈式现在时</strong>：根据主语写出动词的正确变位，覆盖第一组、第二组与常见第三组动词。',
      pills: ['-er 规则', '-ir 规则', '第三组不规则', '拼写变化', '特殊变位'],
      exampleLabel: 'SAMPLE · aller → je vais',
      example: 'Je <b>vais</b> au cours tous les jours.',
      placeholder: 'Je ___ au cours tous les jours. | aller | vais | je | aller 的 je 变位是 vais。',
      emptyTitle: 'Français 错题本还是空的',
      emptyText: '在直陈式现在时练习中答错的题会自动出现在这里；在错题本里重做并答对，就会自动移出。',
      resultDeco: 'Éé'
    }
  };

  var $ = function (id) { return document.getElementById(id); };

  var els = {
    app: $('app'),
    navWrongCount: $('navWrongCount'),
    storageWarning: $('storageWarning'),
    modalRoot: $('modalRoot'),
    toast: $('toast')
  };

  var ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) { return ESC_MAP[ch]; });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function hashString(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  function shuffle(list) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function normalizePrompt(prompt) {
    return String(prompt == null ? '' : prompt).replace(/\s+/g, ' ').trim().replace(/_{2,}/g, '___');
  }

  function splitAnswers(value) {
    if (Array.isArray(value)) return value.map(String).map(function (s) { return s.trim(); }).filter(Boolean);
    return String(value == null ? '' : value).split('/').map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function normalizeForCompare(value) {
    var str = String(value == null ? '' : value).trim().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').toLowerCase();
    if (typeof str.normalize === 'function') str = str.normalize('NFC');
    return str;
  }

  function cloneItem(raw) {
    var answers = splitAnswers(raw.answers && raw.answers.length ? raw.answers : raw.answer);
    var answer = raw.answer && answers.length ? answers[0] : (answers[0] || '');
    return {
      id: raw.id || ('custom_' + hashString(String(raw.prompt) + '|' + answer)),
      prompt: normalizePrompt(raw.prompt),
      lemma: String(raw.lemma == null ? '' : raw.lemma),
      answer: answer,
      answers: answers.length ? answers : [answer],
      hint: String(raw.hint == null ? '' : raw.hint),
      explanation: String(raw.explanation == null ? '' : raw.explanation),
      source: raw.source || 'builtin'
    };
  }

  function formatDuration(totalSeconds) {
    var sec = Math.max(0, Math.round(totalSeconds));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + pad2(s);
  }

  function formatShortDate(timestamp) {
    var ts = Number(timestamp);
    if (!ts) return '—';
    var diff = Date.now() - ts;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.max(1, Math.floor(diff / 60000)) + ' 分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
    var d = new Date(ts);
    var now = new Date();
    if (d.getFullYear() === now.getFullYear()) return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
    return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  }

  /* ------------------------------------------------------------------------
     Local storage
     ------------------------------------------------------------------------ */

  function createStorage() {
    var ok = true;
    try {
      var probe = '__morphe_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
    } catch (err) {
      ok = false;
    }
    return {
      ok: ok,
      get: function (key, fallback) {
        if (!ok) return fallback;
        try {
          var raw = window.localStorage.getItem(key);
          return raw == null ? fallback : JSON.parse(raw);
        } catch (err) {
          return fallback;
        }
      },
      set: function (key, value) {
        if (!ok) return false;
        try {
          window.localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (err) {
          return false;
        }
      }
    };
  }

  var storage = createStorage();

  function persist(key, value) {
    var ok = storage.set(key, value);
    if (!ok) els.storageWarning.hidden = false;
    return ok;
  }

  function sanitizeItem(raw, mode, source) {
    if (!raw || typeof raw !== 'object') return null;
    var prompt = String(raw.prompt == null ? '' : raw.prompt).trim();
    var lemma = String(raw.lemma == null ? '' : raw.lemma).trim();
    var answers = splitAnswers(raw.answers && raw.answers.length ? raw.answers : raw.answer);
    if (!prompt || !lemma || !answers.length) return null;
    var item = cloneItem(raw);
    item.prompt = normalizePrompt(prompt);
    item.lemma = lemma;
    item.answers = answers;
    item.answer = answers[0];
    item.source = source;
    return item;
  }

  function loadWrongBook() {
    var raw = storage.get(STORAGE_KEYS.wrong, {});
    var result = { en: [], fr: [] };
    ['en', 'fr'].forEach(function (mode) {
      var list = raw && Array.isArray(raw[mode]) ? raw[mode] : [];
      list.forEach(function (entry) {
        var base = sanitizeItem(entry, mode, (entry && entry.source) || 'builtin');
        if (!base) return;
        var item = base;
        item.id = String(entry.id || base.id);
        item.mode = mode;
        item.wrongCount = Math.max(1, Math.floor(Number(entry.wrongCount) || 1));
        item.lastWrongAt = Number(entry.lastWrongAt) || Date.now();
        item.lastAnswer = String(entry.lastAnswer == null ? '（未作答）' : entry.lastAnswer);
        result[mode].push(item);
      });
    });
    return result;
  }

  function loadStats() {
    var raw = storage.get(STORAGE_KEYS.stats, null);
    if (!raw || typeof raw !== 'object') return { answered: 0, correct: 0 };
    var answered = Math.max(0, Math.floor(Number(raw.answered) || 0));
    var correct = Math.max(0, Math.min(answered, Math.floor(Number(raw.correct) || 0)));
    return { answered: answered, correct: correct };
  }

  function loadCustomBanks() {
    var raw = storage.get(STORAGE_KEYS.custom, {});
    var result = { en: [], fr: [] };
    ['en', 'fr'].forEach(function (mode) {
      var list = raw && Array.isArray(raw[mode]) ? raw[mode] : [];
      var seen = new Set();
      list.forEach(function (entry) {
        var item = sanitizeItem(entry, mode, 'custom');
        if (!item) return;
        if (!/^custom_/.test(item.id)) item.id = 'custom_' + mode + '_' + hashString(item.prompt + '|' + item.answers.join('|').toLowerCase());
        if (seen.has(item.id)) return;
        seen.add(item.id);
        result[mode].push(item);
      });
    });
    return result;
  }

  function loadMode() {
    var saved = storage.get(STORAGE_KEYS.mode, 'en');
    return saved === 'fr' ? 'fr' : 'en';
  }

  var state = {
    view: 'home',
    mode: loadMode(),
    setup: { count: 10, source: { en: 'builtin', fr: 'builtin' } },
    wrongBook: loadWrongBook(),
    stats: loadStats(),
    custom: loadCustomBanks(),
    quiz: null,
    wrongFilter: 'en',
    modal: null,
    importMode: 'en',
    importDraft: { en: '', fr: '' },
    importFileName: '',
    toastTimer: null,
    lastFocusBeforeModal: null
  };
  state.wrongFilter = state.mode;

  if (!storage.ok) els.storageWarning.hidden = false;

  /* ------------------------------------------------------------------------
     Derived helpers
     ------------------------------------------------------------------------ */

  function wrongFor(mode) {
    return (state.wrongBook[mode] || []).slice().sort(function (a, b) {
      return (b.lastWrongAt || 0) - (a.lastWrongAt || 0);
    });
  }

  function totalWrong() {
    return state.wrongBook.en.length + state.wrongBook.fr.length;
  }

  function effectiveSource(mode) {
    if (state.setup.source[mode] === 'custom' && state.custom[mode].length > 0) return 'custom';
    return 'builtin';
  }

  function bankForMode(mode, source) {
    if (source === 'custom' && state.custom[mode].length > 0) return state.custom[mode];
    return BANKS[mode];
  }

  function availableCount(mode) {
    return bankForMode(mode, effectiveSource(mode)).length;
  }

  function displayMode() {
    if (state.view === 'quiz' && state.quiz) return state.quiz.mode;
    if (state.view === 'result' && state.quiz) return state.quiz.mode;
    if (state.view === 'wrong') return state.wrongFilter;
    return state.mode;
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-visible');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(function () {
      els.toast.classList.remove('is-visible');
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     Templates — home
     ------------------------------------------------------------------------ */

  function homeHtml() {
    var mode = state.mode;
    var info = MODE_INFO[mode];
    var source = effectiveSource(mode);
    var available = availableCount(mode);
    var effectiveCount = Math.min(state.setup.count, available);
    var answered = state.stats.answered;
    var accuracy = answered ? Math.round((state.stats.correct / answered) * 100) : null;
    var reviewCount = totalWrong();
    var modeWrong = wrongFor(mode);

    var modeButtons = ['en', 'fr'].map(function (m) {
      var mi = MODE_INFO[m];
      var active = m === mode;
      return '<button type="button" class="mode-option' + (active ? ' is-active' : '') + '" data-action="set-mode" data-mode="' + m + '" data-mode-option="' + m + '" aria-pressed="' + active + '">' +
        '<span class="mode-badge" aria-hidden="true">' + mi.code + '</span>' +
        '<span class="mode-text"><strong>' + mi.label + '</strong><small>' + mi.cn + ' · ' + BANKS[m].length + ' 题</small></span>' +
        '<span class="mode-check" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="m3.5 8.3 3 3 6-6.6"/></svg></span>' +
      '</button>';
    }).join('');

    var countChips = [5, 10, 15, 20].map(function (n) {
      return '<button type="button" class="count-chip' + (state.setup.count === n ? ' is-active' : '') + '" data-action="set-count" data-count="' + n + '" aria-pressed="' + (state.setup.count === n) + '">' + n + ' 题</button>';
    }).join('');

    var customCount = state.custom[mode].length;
    var bankButtons =
      '<button type="button" class="bank-option' + (source === 'builtin' ? ' is-active' : '') + '" data-action="set-bank" data-source="builtin" aria-pressed="' + (source === 'builtin') + '">内置题库 <small>' + BANKS[mode].length + '</small></button>' +
      '<button type="button" class="bank-option' + (source === 'custom' ? ' is-active' : '') + '" data-action="set-bank" data-source="custom" aria-pressed="' + (source === 'custom') + '"' + (customCount === 0 ? ' disabled' : '') + '>我的词库 <small>' + customCount + '</small></button>';

    var bankName = source === 'custom' ? '我的词库' : '内置题库';
    var configNote;
    if (available < state.setup.count) {
      configNote = '「' + bankName + '」目前只有 ' + available + ' 道题，本次将随机抽取 ' + effectiveCount + ' 道；同一组内不重复。';
    } else {
      configNote = '从「' + bankName + '」的 ' + available + ' 道题中随机抽取 ' + effectiveCount + ' 道；同一组内不重复，提交后立即批改。';
    }

    var previewHtml = '';
    if (modeWrong.length) {
      previewHtml = '<ul class="wrong-preview" aria-label="最近错题预览">' + modeWrong.slice(0, 2).map(function (item) {
        return '<li><span>' + esc(item.prompt) + '</span></li>';
      }).join('') + '</ul>';
    }

    var pills = info.pills.map(function (p) { return '<span class="mini-pill">' + esc(p) + '</span>'; }).join('');

    return '<section class="hero" aria-labelledby="heroTitle">' +
        '<div class="hero-copy">' +
          '<p class="eyebrow">WORD FORMATION LAB · 英法词形练习室</p>' +
          '<h1 id="heroTitle" tabindex="-1">把词形，练成<br><span class="marker">肌肉记忆。</span></h1>' +
          '<p class="hero-lede">英语词性转换 × 法语直陈式现在时。自己选题量、随机抽题、写完立刻批改；错题自动收进本机错题本，答对再移出。</p>' +
          '<div class="hero-tags">' +
            '<span class="hero-tag"><i class="en"></i> English · 词性转换</span>' +
            '<span class="hero-tag"><i class="fr"></i> Français · 直陈式现在时</span>' +
            '<span class="hero-tag"><i></i> 无需登录</span>' +
          '</div>' +
        '</div>' +
        '<div class="hero-art" aria-hidden="true">' +
          '<span class="art-note">SPECIMEN 01 / 02</span>' +
          '<div class="art-sticker">Aa → Éé</div>' +
          '<span class="art-asterisk"><svg viewBox="0 0 48 48"><path d="M24 5v38M5 24h38M10.6 10.6l26.8 26.8M37.4 10.6 10.6 37.4"/></svg></span>' +
          '<div class="specimen">' +
            '<div class="spec-card spec-en">' +
              '<div class="spec-lang">EN / Word formation</div>' +
              '<div class="spec-word">explain <span>→</span> <em>explanation</em></div>' +
              '<div class="spec-sentence">Her ___ of the theory was clear.</div>' +
              '<span class="spec-tag">Noun · -ation</span>' +
            '</div>' +
            '<div class="spec-card spec-fr">' +
              '<div class="spec-lang">FR / Présent</div>' +
              '<div class="spec-word">aller <span>→</span> <em>je vais</em></div>' +
              '<div class="spec-sentence">Je ___ au cours tous les jours.</div>' +
              '<span class="spec-tag">Indicatif présent</span>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="study-log" aria-label="学习档案">' +
        '<div class="study-intro"><p class="kicker">STUDY LOG</p><strong>学习档案</strong><small>只保存在此浏览器</small></div>' +
        '<div class="study-stat"><span class="label">累计作答</span><div class="value">' + state.stats.answered + '<small>题</small></div><span class="hint">每检查一题计一次</span></div>' +
        '<div class="study-stat"><span class="label">平均正确率</span><div class="value">' + (accuracy == null ? '—' : accuracy + '<small>%</small>') + '</div><span class="hint">' + (answered ? state.stats.correct + ' / ' + answered + ' 题答对' : '完成第一组后生成') + '</span></div>' +
        '<div class="study-stat is-review' + (reviewCount > 0 ? ' has-items' : '') + '"><span class="label">待复习错题</span><div class="value">' + reviewCount + '<small>道</small></div><span class="hint">' + (reviewCount > 0 ? '答对即自动移出' : '答错的题会收进这里') + '</span></div>' +
      '</section>' +

      '<div class="home-grid">' +
        '<section class="setup-card" aria-label="练习设置">' +
          '<header class="setup-head"><h2>练习设置</h2><span class="setup-badge">' + info.code + ' · ' + info.cn + '</span></header>' +

          '<div class="setup-section">' +
            '<p class="step-label"><span class="step-no">01</span>选择模式</p>' +
            '<div class="mode-switch" role="group" aria-label="练习模式">' + modeButtons + '</div>' +
            '<div class="mode-brief">' +
              '<div><p>' + info.brief + '</p><div class="mode-pills">' + pills + '</div></div>' +
              '<div class="mode-example"><small>' + info.exampleLabel + '</small>' + info.example + '</div>' +
            '</div>' +
          '</div>' +

          '<div class="setup-section">' +
            '<p class="step-label"><span class="step-no">02</span>组卷设置</p>' +
            '<div class="config-grid">' +
              '<div><div class="count-options" role="group" aria-label="题量">' + countChips + '</div></div>' +
              '<div><div class="bank-options" role="group" aria-label="题库来源">' + bankButtons + '</div></div>' +
            '</div>' +
            '<p class="config-note"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8.2v.2"/></svg><span>' + esc(configNote) + '</span></p>' +
          '</div>' +

          '<div class="setup-section">' +
            '<button type="button" class="btn-start" data-action="start">' +
              '<span class="btn-start-copy"><strong>开始随机练习</strong><small>随机抽题 · 即时判分 · 错题自动收录</small></span>' +
              '<span class="btn-start-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg></span>' +
            '</button>' +
            '<p class="start-footnote">同一组内不会出现重复题目；中途退出不会保存未完成的进度。</p>' +
          '</div>' +
        '</section>' +

        '<aside class="side-stack" aria-label="复习与词库">' +
          '<section class="side-card wrong-card">' +
            '<p class="side-kicker">REVIEW BOOK</p>' +
            '<div class="side-title-row"><h3>错题待复习</h3><div class="wrong-number">' + modeWrong.length + '<small>道</small></div></div>' +
            '<p class="wrong-desc">' + (modeWrong.length ? '当前模式有 ' + modeWrong.length + ' 道错题。答对即移出；再次答错会继续累计。' : '当前模式还没有错题。答错的题会自动收进这里。') + '</p>' +
            previewHtml +
            '<div class="side-actions">' +
              '<button type="button" class="btn-outline" data-action="redo-all"' + (modeWrong.length ? '' : ' disabled') + '>专项重做错题' +
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3M20 5v6h-6"/></svg>' +
              '</button>' +
              '<button type="button" class="link-btn" data-action="goto-wrong">查看全部</button>' +
            '</div>' +
          '</section>' +

          '<section class="side-card bank-card">' +
            '<p class="side-kicker">CUSTOM BANK</p>' +
            '<div class="side-title-row"><h3>自定义词库</h3></div>' +
            '<div class="bank-counts">' +
              '<div class="bank-count"><span>EN 词性转换</span><b>' + state.custom.en.length + '</b></div>' +
              '<div class="bank-count"><span>FR 现在时</span><b>' + state.custom.fr.length + '</b></div>' +
            '</div>' +
            '<p class="bank-desc">按课本单元导入自己的题目。支持 JSON 数组或逐行文本，导入后只保存在此浏览器。</p>' +
            '<div class="side-actions">' +
              '<button type="button" class="btn-outline" data-action="open-import">' +
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>' +
                '导入 / 管理词库' +
              '</button>' +
            '</div>' +
          '</section>' +
        '</aside>' +
      '</div>';
  }

  /* ------------------------------------------------------------------------
     Templates — quiz
     ------------------------------------------------------------------------ */

  function splitPrompt(prompt) {
    var match = String(prompt).match(/_{2,}/);
    if (!match) return [String(prompt), ''];
    var index = String(prompt).indexOf(match[0]);
    return [String(prompt).slice(0, index), String(prompt).slice(index + match[0].length)];
  }

  function quizHtml() {
    var q = state.quiz;
    var item = q.items[q.index];
    var info = MODE_INFO[q.mode];
    var total = q.items.length;
    var answered = q.answers.length;
    var correctSoFar = 0;
    for (var i = 0; i < q.answers.length; i += 1) {
      if (q.answers[i].correct) correctSoFar += 1;
    }
    var inFeedback = q.phase === 'feedback';
    var done = q.index + (inFeedback ? 1 : 0);
    var progress = total ? Math.round((done / total) * 100) : 0;
    var parts = splitPrompt(item.prompt);
    var value = inFeedback && q.currentUser !== '（未作答）' ? q.currentUser : '';
    var inputClass = 'blank-input' + (inFeedback ? (q.currentCorrect ? ' is-correct' : ' is-wrong') : '');
    var isLast = q.index + 1 >= total;

    var feedbackHtml = '';
    if (inFeedback) {
      var primary = item.answer;
      var altNote = '';
      if (item.answers.length > 1) {
        altNote = '<p class="feedback-alt">也可接受：' + item.answers.slice(1).map(esc).join(' / ') + '</p>';
      }
      if (q.currentCorrect) {
        var okTitle = q.currentResolved ? '答对了，这道错题已移出错题本。' : '准确！这个词形你拿下了。';
        feedbackHtml = '<div class="feedback is-correct" role="status" aria-live="polite">' +
          '<span class="feedback-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>' +
          '<div class="feedback-body">' +
            '<p class="feedback-title">' + okTitle + '</p>' +
            '<p class="feedback-sub">' + esc(item.lemma) + ' → <strong>' + esc(primary) + '</strong>，与句法位置和主语人称都匹配。</p>' +
            altNote +
            '<p class="feedback-expl"><b>解析：</b>' + esc(item.explanation) + '</p>' +
          '</div>' +
        '</div>';
      } else {
        var wrongTitle = q.currentRevealed ? '没关系，先把这个形式记牢。' : '差一点，正确答案是「' + esc(primary) + '」。';
        var answerBox = q.currentRevealed
          ? '<span>正确答案</span><strong>' + esc(primary) + '</strong>'
          : '<span>你的答案</span><del>' + esc(q.currentUser) + '</del><span class="arrow">→</span><span>正确答案</span><strong>' + esc(primary) + '</strong>';
        feedbackHtml = '<div class="feedback is-wrong" role="status" aria-live="polite">' +
          '<span class="feedback-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></span>' +
          '<div class="feedback-body">' +
            '<p class="feedback-title">' + wrongTitle + '</p>' +
            '<div class="feedback-answer">' + answerBox + '</div>' +
            altNote +
            '<p class="feedback-expl"><b>解析：</b>' + esc(item.explanation) + '</p>' +
          '</div>' +
        '</div>';
      }
    }

    var actionsHtml = inFeedback
      ? '<button type="button" class="btn-primary" id="nextBtn" data-action="next">' + (isLast ? '查看结果' : '下一题') +
          '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg></button>'
      : '<button type="submit" class="btn-primary">检查答案 <kbd>Enter</kbd></button>' +
        '<span class="spacer"></span>' +
        '<button type="button" class="btn-ghost" data-action="reveal">不会，揭晓答案</button>';

    return '<section class="quiz-view" aria-label="答题界面">' +
        '<h1 class="sr-only">' + info.full + ' 练习，第 ' + (q.index + 1) + ' 题，共 ' + total + ' 题</h1>' +
        '<div class="quiz-top">' +
          '<button type="button" class="quiz-exit" data-action="exit-quiz"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>退出练习</button>' +
          '<div class="quiz-progress-text" aria-hidden="true"><strong>' + pad2(q.index + 1) + '</strong> / ' + pad2(total) + '</div>' +
          '<div class="quiz-live-score">已答对 <strong>' + correctSoFar + '</strong></div>' +
        '</div>' +
        '<div class="quiz-progress" role="progressbar" aria-label="答题进度" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '"><span style="width:' + progress + '%"></span></div>' +
        '<div class="quiz-stage">' +
          '<form class="question-card" id="answerForm" novalidate autocomplete="off">' +
            '<div class="q-head"><span class="q-type">' + info.qType + '</span><span class="q-index">' + pad2(q.index + 1) + '<span>/' + pad2(total) + '</span></span></div>' +
            '<p class="q-instruction">' + info.instruction + '</p>' +
            '<p class="q-sentence">' + esc(parts[0]) + '<span class="blank-wrap"><input type="text" id="answerInput" class="' + inputClass + '" value="' + esc(value) + '" ' +
              'aria-label="填写第 ' + (q.index + 1) + ' 题答案" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"' + (inFeedback ? ' disabled' : '') + '></span>' + esc(parts[1]) + '</p>' +
            '<div class="q-lemma-row">' +
              '<span class="q-lemma"><small>' + info.lemmaLabel + '</small><strong>' + esc(item.lemma) + '</strong></span>' +
              '<span class="q-hint-text">' + info.hintText + '</span>' +
            '</div>' +
            feedbackHtml +
            '<div class="q-actions">' + actionsHtml + '</div>' +
          '</form>' +
          '<p class="quiz-keyhint">' + (inFeedback ? '按 <kbd>Enter</kbd> 进入下一题' : '按 <kbd>Enter</kbd> 检查答案；不确定时可以点「不会，揭晓答案」') + '</p>' +
        '</div>' +
      '</section>';
  }

  /* ------------------------------------------------------------------------
     Templates — result
     ------------------------------------------------------------------------ */

  function resultMessage(percent) {
    if (percent === 100) return '全部正确，词形变化已经形成稳定手感。';
    if (percent >= 80) return '大部分规律已经掌握，重点把错题再走一遍。';
    if (percent >= 60) return '基础不错，但还有几处词形需要再巩固。';
    return '别急，先回到错题本逐题拆解，再练一组。';
  }

  function reviewItemHtml(entry, index) {
    var item = entry.item;
    var parts = splitPrompt(item.prompt);
    var promptHtml = esc(parts[0]) + '<strong class="answer-fill">' + esc(item.answer) + '</strong>' + esc(parts[1]);
    var tags = '';
    if (entry.correct) {
      tags = '<span class="answer-tag ok">你的答案 <strong>' + esc(entry.user) + '</strong></span>';
    } else {
      tags = '<span class="answer-tag bad">你的答案 <del>' + esc(entry.user) + '</del></span>' +
        '<span class="answer-tag ok">正确答案 <strong>' + esc(item.answer) + '</strong></span>';
    }
    var alt = '';
    if (entry.correct && item.answers.length > 1) {
      alt = '<span class="answer-tag">也可写作 ' + item.answers.slice(1).map(esc).join(' / ') + '</span>';
    }
    var expl = entry.correct ? '' : '<p class="review-expl"><b>解析：</b>' + esc(item.explanation) + '</p>';
    var mark = entry.correct
      ? '<span class="review-mark" aria-label="正确"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>'
      : '<span class="review-mark" aria-label="错误"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></span>';

    return '<article class="review-item ' + (entry.correct ? 'is-correct' : 'is-wrong') + '">' +
      '<span class="review-no" aria-hidden="true">' + pad2(index + 1) + '</span>' +
      '<div class="review-body">' +
        '<p class="review-prompt">' + promptHtml + '</p>' +
        '<div class="review-tags">' + tags + alt + '</div>' +
        expl +
      '</div>' +
      mark +
    '</article>';
  }

  function resultHtml() {
    var q = state.quiz;
    if (!q) return '';
    var info = MODE_INFO[q.mode];
    var total = q.items.length;
    var correct = 0;
    var i;
    for (i = 0; i < q.answers.length; i += 1) {
      if (q.answers[i].correct) correct += 1;
    }
    var wrong = total - correct;
    var percent = total ? Math.round((correct / total) * 100) : 0;
    var seconds = q.finishedAt ? (q.finishedAt - q.startedAt) / 1000 : 0;

    var note = '';
    if (q.type === 'wrong') {
      if (wrong === 0) {
        note = q.resolvedCount > 0 ? '这组错题已全部答对，并已移出错题本。' : '这组错题已全部答对。';
      } else {
        note = '已答对 ' + q.resolvedCount + ' 道并移出错题本；其余 ' + wrong + ' 道继续保留，稍后再练。';
      }
    } else if (q.resolvedCount > 0) {
      note = '本次答对了 ' + q.resolvedCount + ' 道旧错题，它们已从错题本自动移出。';
    } else if (wrong > 0) {
      note = '本次 ' + wrong + ' 道错题已自动收进错题本，可稍后专项重做。';
    } else {
      note = '全部正确，没有新增错题；可以继续挑战下一组。';
    }

    var review = q.answers.map(reviewItemHtml).join('');
    var redoLabel = q.type === 'normal' ? '再练一组' : '随机练一组新题';

    return '<section class="result-view" aria-labelledby="viewTitle">' +
        '<h1 class="sr-only" id="viewTitle" tabindex="-1">练习结果：答对 ' + correct + ' / ' + total + ' 题</h1>' +
        '<div class="result-topline"><p class="eyebrow plain">SESSION REPORT · 练习完成</p><span class="review-sub">' + esc(info.full) + ' · 用时 ' + formatDuration(seconds) + '</span></div>' +
        '<div class="result-card">' +
          '<div class="result-hero">' +
            '<p class="result-kicker">SESSION COMPLETE</p>' +
            '<div class="result-fraction" aria-hidden="true">' + correct + '<span>/' + total + '</span></div>' +
            '<div class="result-badge-row"><span class="result-percent">正确率 ' + percent + '%</span><span class="result-mode-tag">' + esc(info.full) + '</span></div>' +
            '<p class="result-message">' + resultMessage(percent) + '</p>' +
            '<span class="result-deco" aria-hidden="true">' + info.resultDeco + '</span>' +
          '</div>' +
          '<div class="result-side">' +
            '<div class="result-stats">' +
              '<div class="result-stat"><small>本次题量</small><strong>' + total + '</strong></div>' +
              '<div class="result-stat is-correct"><small>答对</small><strong>' + correct + '</strong></div>' +
              '<div class="result-stat is-wrong"><small>答错</small><strong>' + wrong + '</strong></div>' +
            '</div>' +
            '<p class="result-note"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8.2v.2"/></svg><span>' + esc(note) + '</span></p>' +
            '<div class="result-actions">' +
              '<button type="button" class="btn-primary" data-action="result-new">' + redoLabel +
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg></button>' +
              (wrong > 0 ? '<button type="button" class="btn-secondary" data-action="result-redo-wrong">重做本次错题 (' + wrong + ')</button>' : '') +
              '<button type="button" class="btn-ghost" data-action="go-home">返回练习台</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="review-section">' +
          '<div class="review-head"><div><p class="eyebrow plain">REVIEW</p><h2>逐题复盘</h2></div><p class="review-sub">错题附带解析；答对的题只做快速回顾。</p></div>' +
          '<div class="review-list">' + review + '</div>' +
        '</div>' +
      '</section>';
  }

  /* ------------------------------------------------------------------------
     Templates — wrong book
     ------------------------------------------------------------------------ */

  function wrongCardHtml(item, index) {
    var info = MODE_INFO[item.mode];
    var delay = Math.min(index, 8) * 30;
    return '<article class="wrong-card" style="animation-delay:' + delay + 'ms">' +
        '<div class="wrong-card-head">' +
          '<span class="wrong-mode-tag"><i></i>' + esc(info.full) + '</span>' +
          '<span class="wrong-times">错 ' + item.wrongCount + ' 次</span>' +
        '</div>' +
        '<p class="wrong-prompt">' + esc(item.prompt) + '</p>' +
        '<div class="wrong-answer-row">' +
          '<span>上次作答</span><span class="wrong-you"><del>' + esc(item.lastAnswer || '（未作答）') + '</del></span>' +
          '<span>→</span><span class="wrong-correct">正确答案 <strong>' + esc(item.answer) + '</strong></span>' +
        '</div>' +
        '<p class="wrong-expl">' + esc(item.explanation) + '</p>' +
        '<div class="wrong-card-foot">' +
          '<span class="wrong-date">最近出错 · ' + formatShortDate(item.lastWrongAt) + '</span>' +
          '<div class="wrong-actions">' +
            '<button type="button" class="btn-small primary" data-action="redo-one" data-id="' + esc(item.id) + '">重做这题</button>' +
            '<button type="button" class="btn-small text" data-action="remove-wrong" data-id="' + esc(item.id) + '">移出</button>' +
          '</div>' +
        '</div>' +
      '</article>';
  }

  function wrongEmptyHtml(mode) {
    var info = MODE_INFO[mode];
    return '<div class="empty-state">' +
        '<svg viewBox="0 0 120 100" aria-hidden="true">' +
          '<rect x="28" y="12" width="64" height="78" rx="9" fill="#fffdf8" stroke="#171716" stroke-width="2.5"/>' +
          '<path d="M42 30h36M42 42h28M42 54h20" stroke="#171716" stroke-width="2.5" stroke-linecap="round" opacity=".42"/>' +
          '<circle cx="79" cy="68" r="14" fill="#dff36a" stroke="#171716" stroke-width="2.5"/>' +
          '<path d="m73 68 4 4 8-9" fill="none" stroke="#171716" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>' +
        '<h3>' + info.emptyTitle + '</h3>' +
        '<p>' + info.emptyText + '</p>' +
        '<button type="button" class="btn-primary" data-action="go-home">去练一组</button>' +
      '</div>';
  }

  function wrongHtml() {
    var filter = state.wrongFilter;
    var info = MODE_INFO[filter];
    var list = wrongFor(filter);
    var enCount = state.wrongBook.en.length;
    var frCount = state.wrongBook.fr.length;

    var tabs = ['en', 'fr'].map(function (m) {
      var active = m === filter;
      var mi = MODE_INFO[m];
      var count = state.wrongBook[m].length;
      return '<button type="button" class="wrong-tab' + (active ? ' is-active' : '') + '" role="tab" aria-selected="' + active + '" data-action="wrong-tab" data-mode="' + m + '" data-wrong-tab="' + m + '">' +
        '<span class="code">' + mi.code + '</span>' + mi.label + ' · ' + mi.cn +
        '<span class="tab-count">' + count + '</span>' +
      '</button>';
    }).join('');

    var listHtml = list.length
      ? '<div class="wrong-list">' + list.map(wrongCardHtml).join('') + '</div>'
      : wrongEmptyHtml(filter);

    return '<section class="wrong-view" aria-labelledby="viewTitle">' +
        '<header class="page-head">' +
          '<div>' +
            '<p class="eyebrow plain">REVIEW BOOK</p>' +
            '<h1 id="viewTitle" tabindex="-1">错题本</h1>' +
            '<p>答对即移出，答错继续累计。把每次错误，变成下一次的熟练；每道题都保留上次的作答与解析。</p>' +
          '</div>' +
          '<div class="page-actions">' +
            '<button type="button" class="btn-danger-ghost" data-action="clear-wrong"' + (list.length ? '' : ' disabled') + '>清空当前错题</button>' +
            '<button type="button" class="btn-primary" data-action="redo-all"' + (list.length ? '' : ' disabled') + '>重做全部错题' + (list.length ? ' (' + list.length + ')' : '') + '</button>' +
          '</div>' +
        '</header>' +
        '<div class="wrong-tabs" role="tablist" aria-label="错题本模式">' + tabs + '</div>' +
        '<div class="wrong-summary">' +
          '<p>当前显示 <strong>' + esc(info.full) + '</strong> 的错题，共 <strong>' + list.length + '</strong> 道；最近出错的排在前面。</p>' +
          '<p>全部错题：EN ' + enCount + ' 道 · FR ' + frCount + ' 道</p>' +
        '</div>' +
        listHtml +
      '</section>';
  }

  /* ------------------------------------------------------------------------
     Templates — modals
     ------------------------------------------------------------------------ */

  function importGuideHtml(mode) {
    var info = MODE_INFO[mode];
    var count = state.custom[mode].length;
    return '<div class="import-guide">' +
        '<p>每行一题，用竖线 <code>|</code> 分隔 3–5 个字段：</p>' +
        '<code class="import-format">题干（含一个 ___） | 基础词 / 动词原形 | 答案 | 提示（可选） | 解析（可选）</code>' +
        '<p>一题有多个可接受答案时，用 <code>/</code> 分隔（如 <code>color/colour</code>）；也可以直接粘贴 JSON 数组。</p>' +
        '<div class="import-guide-foot">' +
          '<span>将导入到 <strong>' + esc(info.full) + '</strong>，当前词库已有 ' + count + ' 题。</span>' +
          '<button type="button" class="btn-mini" data-action="download-sample">下载 JSON 示例</button>' +
        '</div>' +
      '</div>';
  }

  function importModalHtml() {
    var mode = state.importMode;
    var info = MODE_INFO[mode];
    var customCount = state.custom[mode].length;
    var tabs = ['en', 'fr'].map(function (m) {
      var mi = MODE_INFO[m];
      var active = m === mode;
      return '<button type="button" class="import-tab' + (active ? ' is-active' : '') + '" role="tab" aria-selected="' + active + '" data-action="import-mode" data-import-mode="' + m + '" data-mode="' + m + '">' +
        mi.code + ' · ' + mi.label + ' ' + mi.cn +
      '</button>';
    }).join('');

    return '<div class="modal-backdrop" data-action="modal-backdrop">' +
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle" tabindex="-1">' +
          '<header class="modal-head">' +
            '<div><p class="modal-kicker">CUSTOM BANK / 自定义词库</p><h2 id="modalTitle">导入题目</h2></div>' +
            '<button type="button" class="modal-close" data-action="modal-close" aria-label="关闭"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
          '</header>' +
          '<div class="modal-body">' +
            '<div class="import-tabs" role="tablist" aria-label="选择导入模式">' + tabs + '</div>' +
            importGuideHtml(mode) +
            '<div class="file-row">' +
              '<label class="file-pick">' +
                '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>' +
                '选择 .json / .txt 文件' +
                '<input type="file" id="importFile" accept=".json,.txt,application/json,text/plain">' +
              '</label>' +
              '<span class="file-name" id="importFileName">' + esc(state.importFileName || '未选择文件，可直接在下方粘贴') + '</span>' +
            '</div>' +
            '<label class="sr-only" for="importText">粘贴题目内容</label>' +
            '<textarea id="importText" class="import-textarea" spellcheck="false" placeholder="' + esc(info.placeholder) + '">' + esc(state.importDraft[mode]) + '</textarea>' +
            '<div class="import-errors" id="importErrors" hidden></div>' +
          '</div>' +
          '<footer class="modal-foot">' +
            '<button type="button" class="btn-danger-ghost" data-action="clear-custom"' + (customCount ? '' : ' disabled') + '>清空当前自定义词库' + (customCount ? ' (' + customCount + ')' : '') + '</button>' +
            '<span class="spacer"></span>' +
            '<button type="button" class="btn-ghost" data-action="modal-close">取消</button>' +
            '<button type="button" class="btn-primary" data-action="do-import">导入并保存</button>' +
          '</footer>' +
        '</div>' +
      '</div>';
  }

  function confirmModalHtml() {
    var m = state.modal;
    return '<div class="modal-backdrop" data-action="modal-backdrop">' +
        '<div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="modalTitle" tabindex="-1">' +
          '<header class="modal-head">' +
            '<div><p class="modal-kicker">PLEASE CONFIRM</p><h2 id="modalTitle">' + esc(m.title || '请确认') + '</h2></div>' +
            '<button type="button" class="modal-close" data-action="modal-close" aria-label="关闭"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>' +
          '</header>' +
          '<div class="modal-body"><p class="confirm-message">' + esc(m.message || '') + '</p></div>' +
          '<footer class="modal-foot">' +
            '<span class="spacer"></span>' +
            '<button type="button" class="btn-ghost" data-action="modal-close">' + esc(m.cancelLabel || '取消') + '</button>' +
            '<button type="button" class="btn-primary' + (m.danger ? ' is-danger' : '') + '" data-action="confirm-ok">' + esc(m.confirmLabel || '确认') + '</button>' +
          '</footer>' +
        '</div>' +
      '</div>';
  }

  /* ------------------------------------------------------------------------
     Persistence helpers
     ------------------------------------------------------------------------ */

  function saveStats() {
    persist(STORAGE_KEYS.stats, state.stats);
  }

  function saveWrong() {
    persist(STORAGE_KEYS.wrong, state.wrongBook);
  }

  function saveCustom() {
    persist(STORAGE_KEYS.custom, state.custom);
  }

  function saveMode() {
    persist(STORAGE_KEYS.mode, state.mode);
  }

  /* ------------------------------------------------------------------------
     App rendering
     ------------------------------------------------------------------------ */

  function updateHeader() {
    var homeActive = state.view === 'home' || state.view === 'quiz' || state.view === 'result';
    var links = document.querySelectorAll('.nav-link[data-nav]');
    for (var i = 0; i < links.length; i += 1) {
      var link = links[i];
      var active = (link.dataset.nav === 'home' && homeActive) || (link.dataset.nav === 'wrong' && state.view === 'wrong');
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    els.navWrongCount.textContent = String(totalWrong());
  }

  function renderApp(opts) {
    opts = opts || {};
    document.body.dataset.mode = displayMode();
    updateHeader();

    if (state.view === 'quiz' && !state.quiz) state.view = 'home';
    if (state.view === 'result' && !state.quiz) state.view = 'home';

    var html = '';
    if (state.view === 'home') html = homeHtml();
    else if (state.view === 'quiz') html = quizHtml();
    else if (state.view === 'result') html = resultHtml();
    else html = wrongHtml();

    els.app.innerHTML = html;
    els.app.dataset.view = state.view;

    if (opts.scroll) window.scrollTo(0, 0);

    if (state.view === 'quiz' && state.quiz && state.quiz.phase === 'answering') {
      var input = $('answerInput');
      if (input) {
        var coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        if (!coarse) {
          input.focus({ preventScroll: true });
          try {
            var len = input.value.length;
            input.setSelectionRange(len, len);
          } catch (err) { /* ignore */ }
        }
      }
    } else if (opts.focusNext) {
      var nextBtn = $('nextBtn');
      if (nextBtn) nextBtn.focus({ preventScroll: true });
    }

    if (opts.focusSelector) {
      var target = document.querySelector(opts.focusSelector);
      if (target) target.focus({ preventScroll: true });
    } else if (opts.focusTitle) {
      var title = document.querySelector('#viewTitle') || document.querySelector('#heroTitle');
      if (title) title.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------------
     Navigation
     ------------------------------------------------------------------------ */

  function goHome() {
    state.quiz = null;
    state.view = 'home';
    renderApp({ scroll: true, focusTitle: true });
  }

  function openWrongView(mode) {
    state.quiz = null;
    state.wrongFilter = mode === 'fr' ? 'fr' : 'en';
    state.view = 'wrong';
    renderApp({ scroll: true, focusTitle: true });
  }

  function confirmLeaveQuiz(target) {
    openConfirm({
      title: '退出本次练习？',
      message: '当前这一组的进度不会保存；已经检查过的题目仍会计入学习统计与错题本。',
      confirmLabel: '退出练习',
      cancelLabel: '继续练习',
      danger: true,
      onConfirm: function () {
        state.quiz = null;
        if (target === 'wrong') {
          state.wrongFilter = state.mode;
          state.view = 'wrong';
        } else {
          state.view = 'home';
        }
        renderApp({ scroll: true, focusTitle: true });
      }
    });
  }

  function handleNav(target) {
    var dest = target === 'wrong' ? 'wrong' : 'home';
    if (state.view === 'quiz' && state.quiz) {
      confirmLeaveQuiz(dest);
      return;
    }
    if (dest === 'wrong') openWrongView(state.mode);
    else goHome();
  }

  /* ------------------------------------------------------------------------
     Quiz lifecycle
     ------------------------------------------------------------------------ */

  function isAnswerCorrect(userAnswer, item) {
    var target = normalizeForCompare(userAnswer);
    if (!target) return false;
    for (var i = 0; i < item.answers.length; i += 1) {
      if (normalizeForCompare(item.answers[i]) === target) return true;
    }
    return false;
  }

  function upsertWrong(mode, item, lastAnswer) {
    var list = state.wrongBook[mode] || (state.wrongBook[mode] = []);
    var existing = null;
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === item.id) {
        existing = list[i];
        break;
      }
    }
    var now = Date.now();
    if (existing) {
      existing.wrongCount = (existing.wrongCount || 0) + 1;
      existing.lastWrongAt = now;
      existing.lastAnswer = lastAnswer;
      existing.prompt = item.prompt;
      existing.lemma = item.lemma;
      existing.answer = item.answer;
      existing.answers = item.answers.slice();
      existing.hint = item.hint;
      existing.explanation = item.explanation;
      existing.source = item.source || existing.source || 'builtin';
    } else {
      list.push({
        id: item.id,
        mode: mode,
        prompt: item.prompt,
        lemma: item.lemma,
        answer: item.answer,
        answers: item.answers.slice(),
        hint: item.hint,
        explanation: item.explanation,
        source: item.source || 'builtin',
        wrongCount: 1,
        lastWrongAt: now,
        lastAnswer: lastAnswer
      });
    }
    saveWrong();
  }

  function removeWrong(mode, id) {
    var list = state.wrongBook[mode] || [];
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) {
        list.splice(i, 1);
        saveWrong();
        return true;
      }
    }
    return false;
  }

  function startQuiz(opts) {
    opts = opts || {};
    var mode = opts.mode === 'fr' ? 'fr' : 'en';
    var source = opts.source === 'custom' && state.custom[mode].length > 0 ? 'custom' : 'builtin';
    var pool = bankForMode(mode, source);
    if (!pool.length) {
      showToast('当前题库为空，请切换题库或导入自定义题目');
      return;
    }
    var wanted = Math.max(1, Math.floor(Number(opts.count) || state.setup.count || 10));
    var count = Math.min(wanted, pool.length);
    var items = shuffle(pool).slice(0, count).map(cloneItem);

    state.mode = mode;
    saveMode();
    state.quiz = {
      mode: mode,
      source: source,
      type: opts.type === 'wrong' ? 'wrong' : 'normal',
      requestedCount: wanted,
      items: items,
      index: 0,
      phase: 'answering',
      answers: [],
      currentUser: '',
      currentCorrect: null,
      currentRevealed: false,
      currentResolved: false,
      resolvedCount: 0,
      startedAt: Date.now(),
      finishedAt: null
    };
    state.view = 'quiz';
    renderApp({ scroll: true });
  }

  function startWrongQuiz(pool, mode) {
    var realMode = mode === 'fr' ? 'fr' : 'en';
    if (!pool || !pool.length) {
      showToast('当前没有可重做的错题');
      return;
    }
    var items = shuffle(pool).map(cloneItem);
    state.mode = realMode;
    saveMode();
    state.quiz = {
      mode: realMode,
      source: 'wrong',
      type: 'wrong',
      requestedCount: items.length,
      items: items,
      index: 0,
      phase: 'answering',
      answers: [],
      currentUser: '',
      currentCorrect: null,
      currentRevealed: false,
      currentResolved: false,
      resolvedCount: 0,
      startedAt: Date.now(),
      finishedAt: null
    };
    state.view = 'quiz';
    renderApp({ scroll: true });
  }

  function submitAnswer(reveal) {
    var q = state.quiz;
    if (!q || q.phase !== 'answering') return;
    var item = q.items[q.index];
    var input = $('answerInput');

    if (!reveal) {
      var raw = input ? input.value : '';
      var user = raw.trim().replace(/\s+/g, ' ');
      if (!user) {
        if (input) {
          input.classList.remove('is-empty');
          void input.offsetWidth;
          input.classList.add('is-empty');
          input.focus();
        }
        showToast('先写下答案，或选择「不会，揭晓答案」');
        return;
      }
      q.currentUser = user;
    } else {
      q.currentUser = '（未作答）';
    }

    var correct = !reveal && isAnswerCorrect(q.currentUser, item);
    var existed = false;
    if (correct) {
      existed = removeWrong(q.mode, item.id);
      if (existed) q.resolvedCount += 1;
    } else {
      upsertWrong(q.mode, item, q.currentUser);
    }

    q.currentCorrect = correct;
    q.currentRevealed = !!reveal;
    q.currentResolved = existed;
    q.phase = 'feedback';
    q.answers.push({ item: item, user: q.currentUser, correct: correct, revealed: !!reveal });

    state.stats.answered += 1;
    if (correct) state.stats.correct += 1;
    saveStats();

    renderApp({ focusNext: true });
  }

  function nextQuestion() {
    var q = state.quiz;
    if (!q || q.phase !== 'feedback') return;
    if (q.index + 1 >= q.items.length) {
      q.finishedAt = Date.now();
      state.view = 'result';
      renderApp({ scroll: true, focusTitle: true });
      return;
    }
    q.index += 1;
    q.phase = 'answering';
    q.currentUser = '';
    q.currentCorrect = null;
    q.currentRevealed = false;
    q.currentResolved = false;
    renderApp({ scroll: true });
  }

  /* ------------------------------------------------------------------------
     Home & wrong-book actions
     ------------------------------------------------------------------------ */

  function setMode(mode) {
    if (mode !== 'en' && mode !== 'fr') return;
    state.mode = mode;
    saveMode();
    renderApp({ focusSelector: '.mode-option[data-mode="' + mode + '"]' });
  }

  function setCount(count) {
    var n = Math.floor(Number(count));
    if ([5, 10, 15, 20].indexOf(n) === -1) return;
    state.setup.count = n;
    renderApp({ focusSelector: '.count-chip[data-count="' + n + '"]' });
  }

  function setBank(source, mode) {
    if (source !== 'builtin' && source !== 'custom') return;
    if (source === 'custom' && state.custom[mode].length === 0) return;
    state.setup.source[mode] = source;
    renderApp({ focusSelector: '.bank-option[data-source="' + source + '"]' });
  }

  function handleClearWrong(mode) {
    var info = MODE_INFO[mode];
    var list = wrongFor(mode);
    if (!list.length) return;
    openConfirm({
      title: '清空 ' + info.label + ' 错题本？',
      message: '将删除「' + info.full + '」下的 ' + list.length + ' 道错题，且无法恢复；累计作答与正确率统计不会受影响。',
      confirmLabel: '清空错题',
      cancelLabel: '先保留',
      danger: true,
      onConfirm: function () {
        state.wrongBook[mode] = [];
        saveWrong();
        if (state.view === 'wrong') renderApp({ focusTitle: true });
        else renderApp();
        showToast('已清空 ' + info.label + ' 错题本');
      }
    });
  }

  /* ------------------------------------------------------------------------
     Modal system
     ------------------------------------------------------------------------ */

  function renderModal(opts) {
    opts = opts || {};
    if (!state.modal) {
      els.modalRoot.innerHTML = '';
      document.body.classList.remove('modal-open');
      return;
    }
    document.body.classList.add('modal-open');
    els.modalRoot.innerHTML = state.modal.type === 'import' ? importModalHtml() : confirmModalHtml();
    var modalEl = els.modalRoot.querySelector('.modal');
    if (modalEl) modalEl.focus({ preventScroll: true });
    if (opts.focusSelector) {
      var focusEl = els.modalRoot.querySelector(opts.focusSelector);
      if (focusEl) focusEl.focus({ preventScroll: true });
    }
  }

  function closeModal(restoreFocus) {
    state.modal = null;
    renderModal();
    if (restoreFocus !== false && state.lastFocusBeforeModal && document.body.contains(state.lastFocusBeforeModal)) {
      try { state.lastFocusBeforeModal.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
    state.lastFocusBeforeModal = null;
  }

  /* 取消确认框：若来源处设置了 onCancel（例如从导入框里弹出的清空确认），
     则回到来源界面，而不是直接关闭整个弹层。 */
  function cancelModal() {
    var m = state.modal;
    if (m && m.type === 'confirm' && typeof m.onCancel === 'function') {
      var callback = m.onCancel;
      state.modal = null;
      callback();
      return;
    }
    closeModal();
  }

  function openConfirm(opts) {
    if (!state.modal) state.lastFocusBeforeModal = document.activeElement;
    state.modal = {
      type: 'confirm',
      title: opts.title || '请确认',
      message: opts.message || '',
      confirmLabel: opts.confirmLabel || '确认',
      cancelLabel: opts.cancelLabel || '取消',
      danger: !!opts.danger,
      onConfirm: opts.onConfirm || null,
      onCancel: opts.onCancel || null
    };
    renderModal({ focusSelector: '.modal .btn-ghost' });
  }

  function openImportModal(mode) {
    state.lastFocusBeforeModal = document.activeElement;
    state.importMode = mode === 'fr' ? 'fr' : 'en';
    state.importFileName = '';
    state.modal = { type: 'import' };
    renderModal();
  }

  function switchImportMode(mode) {
    var ta = $('importText');
    if (ta) state.importDraft[state.importMode] = ta.value;
    state.importMode = mode === 'fr' ? 'fr' : 'en';
    state.importFileName = '';
    renderModal({ focusSelector: '.import-tab[data-import-mode="' + state.importMode + '"]' });
  }

  function setImportErrors(errors) {
    var box = $('importErrors');
    if (!box) return;
    var shown = errors.slice(0, 8);
    var more = errors.length - shown.length;
    box.innerHTML = '<strong>请先修正以下问题</strong><ul>' +
      shown.map(function (msg) { return '<li>' + esc(msg) + '</li>'; }).join('') +
      '</ul>' + (more > 0 ? '<p>另有 ' + more + ' 项未显示。</p>' : '');
    box.hidden = false;
    if (box.scrollIntoView) box.scrollIntoView({ block: 'nearest' });
  }

  function parseImportText(raw, mode) {
    var text = String(raw == null ? '' : raw).replace(/^\ufeff/, '').trim();
    if (!text) return { items: [], errors: ['请粘贴题目内容，或选择一个 .json / .txt 文件。'] };

    var rows = [];
    var errors = [];

    if (text.charAt(0) === '[' || text.charAt(0) === '{') {
      var data;
      try {
        data = JSON.parse(text);
      } catch (err) {
        return { items: [], errors: ['JSON 解析失败，请检查括号、引号与逗号是否完整。'] };
      }
      if (!Array.isArray(data)) data = [data];
      if (data.length > 300) return { items: [], errors: ['一次最多导入 300 道题，请拆分文件后重试。'] };
      data.forEach(function (obj, idx) {
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
          errors.push('第 ' + (idx + 1) + ' 题：应为对象格式（{ ... }）。');
          return;
        }
        var prompt = obj.prompt != null ? obj.prompt : obj.sentence;
        var lemma = obj.lemma != null ? obj.lemma : (obj.base != null ? obj.base : obj.word);
        var ansRaw = obj.answers != null ? obj.answers : obj.answer;
        var answerText = Array.isArray(ansRaw) ? ansRaw.join('/') : ansRaw;
        rows.push({
          index: idx + 1,
          prompt: prompt,
          lemma: lemma,
          answer: answerText,
          hint: obj.hint,
          explanation: obj.explanation
        });
      });
    } else {
      var lines = text.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(function (line) {
        return line && line.charAt(0) !== '#';
      });
      if (!lines.length) return { items: [], errors: ['没有找到可导入的题目行。'] };
      if (lines.length > 300) return { items: [], errors: ['一次最多导入 300 道题，请拆分文件后重试。'] };
      lines.forEach(function (line, idx) {
        var parts = line.split(/\s*\|\s*/);
        if (parts.length < 3) {
          errors.push('第 ' + (idx + 1) + ' 行：至少需要「题干 | 基础词 | 答案」三个字段。');
          return;
        }
        if (parts.length > 5) {
          errors.push('第 ' + (idx + 1) + ' 行：字段过多，最多 5 个（题干 | 基础词 | 答案 | 提示 | 解析）。');
          return;
        }
        rows.push({
          index: idx + 1,
          prompt: parts[0],
          lemma: parts[1],
          answer: parts[2],
          hint: parts[3] || '',
          explanation: parts[4] || ''
        });
      });
    }

    var items = [];
    rows.forEach(function (row) {
      var idx = row.index;
      var prompt = row.prompt == null ? '' : String(row.prompt).replace(/\s+/g, ' ').trim();
      if (!prompt) {
        errors.push('第 ' + idx + ' 题：题干为空。');
        return;
      }
      if (prompt.length > 500) {
        errors.push('第 ' + idx + ' 题：题干过长（最多 500 个字符）。');
        return;
      }
      var blanks = prompt.match(/_{2,}/g) || [];
      if (blanks.length !== 1) {
        errors.push('第 ' + idx + ' 题：题干必须且只能包含一个 ___ 填空位。');
        return;
      }
      prompt = prompt.replace(/_{2,}/g, '___');

      var lemma = row.lemma == null ? '' : String(row.lemma).trim();
      if (!lemma) {
        errors.push('第 ' + idx + ' 题：缺少基础词 / 动词原形。');
        return;
      }
      if (lemma.length > 40) {
        errors.push('第 ' + idx + ' 题：基础词 / 动词原形过长（最多 40 个字符）。');
        return;
      }

      var answers = splitAnswers(row.answer);
      var deduped = [];
      var seen = new Set();
      answers.forEach(function (ans) {
        var key = normalizeForCompare(ans);
        if (!key || seen.has(key)) return;
        seen.add(key);
        deduped.push(ans);
      });
      if (!deduped.length) {
        errors.push('第 ' + idx + ' 题：缺少答案。');
        return;
      }
      if (deduped.some(function (ans) { return ans.length > 60; })) {
        errors.push('第 ' + idx + ' 题：单个答案过长（最多 60 个字符）。');
        return;
      }

      var hint = row.hint == null ? '' : String(row.hint).trim();
      var explanation = row.explanation == null ? '' : String(row.explanation).trim();
      if (!hint) hint = mode === 'fr' ? '自定义题目 · 注意主语人称' : '自定义题目 · 注意句法位置';
      if (hint.length > 80) {
        errors.push('第 ' + idx + ' 题：提示过长（最多 80 个字符）。');
        return;
      }
      if (!explanation) explanation = '复习词形：' + lemma + ' → ' + deduped[0] + '。';
      if (explanation.length > 600) {
        errors.push('第 ' + idx + ' 题：解析过长（最多 600 个字符）。');
        return;
      }

      var id = 'custom_' + mode + '_' + hashString(prompt + '|' + deduped.join('|').toLowerCase());
      items.push({
        id: id,
        prompt: prompt,
        lemma: lemma,
        answer: deduped[0],
        answers: deduped,
        hint: hint,
        explanation: explanation,
        source: 'custom'
      });
    });

    if (errors.length) return { items: [], errors: errors };
    return { items: items, errors: [] };
  }

  function doImport() {
    if (!state.modal || state.modal.type !== 'import') return;
    var ta = $('importText');
    var raw = ta ? ta.value : '';
    var mode = state.importMode;
    state.importDraft[mode] = raw;

    var parsed = parseImportText(raw, mode);
    if (parsed.errors.length) {
      setImportErrors(parsed.errors);
      return;
    }

    var existing = state.custom[mode];
    var ids = new Set(existing.map(function (item) { return item.id; }));
    var fresh = [];
    var duplicates = 0;
    parsed.items.forEach(function (item) {
      if (ids.has(item.id)) {
        duplicates += 1;
        return;
      }
      ids.add(item.id);
      fresh.push(item);
    });

    if (!fresh.length) {
      setImportErrors(['这些题目已经存在于「' + MODE_INFO[mode].full + '」的词库中，无需重复导入。']);
      return;
    }

    state.custom[mode] = existing.concat(fresh);
    saveCustom();
    state.setup.source[mode] = 'custom';
    state.mode = mode;
    saveMode();
    state.importDraft[mode] = '';
    state.importFileName = '';
    state.modal = null;
    renderModal();
    state.view = 'home';
    renderApp({ scroll: false });

    showToast('已导入 ' + fresh.length + ' 题' + (duplicates ? '，跳过 ' + duplicates + ' 道重复题' : '') + '；已切换到「我的词库」');
  }

  function clearCustomFromModal() {
    var mode = state.importMode;
    var count = state.custom[mode].length;
    if (!count) return;
    var info = MODE_INFO[mode];
    var ta = $('importText');
    if (ta) state.importDraft[mode] = ta.value;
    openConfirm({
      title: '清空 ' + info.label + ' 自定义词库？',
      message: '已导入的 ' + count + ' 道题将从本机删除，且无法恢复；错题本里的题目快照不会受影响。',
      confirmLabel: '清空词库',
      cancelLabel: '先保留',
      danger: true,
      onCancel: function () {
        state.modal = { type: 'import' };
        renderModal({ focusSelector: '.modal [data-action="clear-custom"]' });
      },
      onConfirm: function () {
        state.custom[mode] = [];
        saveCustom();
        state.setup.source[mode] = 'builtin';
        state.importDraft[mode] = '';
        state.importFileName = '';
        state.modal = null;
        renderModal();
        state.view = 'home';
        renderApp({ scroll: false });
        showToast('已清空 ' + info.label + ' 自定义词库');
      }
    });
  }

  function sampleData(mode) {
    if (mode === 'fr') {
      return [
        {
          prompt: 'Nous ___ le nouveau professeur demain.',
          lemma: 'rencontrer',
          answer: 'rencontrons',
          hint: 'nous · 第一组规则动词',
          explanation: 'rencontrer 属于第一组 -er 动词，nous 形式词尾为 -ons：rencontrons。'
        },
        {
          prompt: 'Tu ___ tes erreurs avant de rendre le devoir.',
          lemma: 'corriger',
          answer: 'corriges',
          hint: 'tu · 第一组拼写变化',
          explanation: 'corriger 的 tu 形式是 corriges；nous 形式为 corrigeons，需保留 e 保持软音。'
        }
      ];
    }
    return [
      {
        prompt: 'Her ___ (confident) grew during the presentation.',
        lemma: 'confident',
        answer: 'confidence',
        hint: '名词 · 所有格后',
        explanation: 'confident 去 t 加 -ce 构成名词 confidence，表示“自信”。'
      },
      {
        prompt: 'The instructions were ___ (remark) clear, so nobody was confused.',
        lemma: 'remark',
        answer: 'remarkably',
        hint: '副词 · 修饰形容词 clear',
        explanation: 'remark 加 -able 构成 remarkable，再加 -ly 构成副词 remarkably，表示“非常、显著地”。'
      }
    ];
  }

  function downloadSample() {
    var mode = state.importMode;
    var blob = new Blob([JSON.stringify(sampleData(mode), null, 2) + '\n'], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'morphe-sample-' + mode + '.json';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('示例文件已下载，修改后即可导入');
  }

  function handleImportFile(file) {
    if (!file) return;
    var isSupported = /\.(json|txt)$/i.test(file.name || '') || file.type === 'application/json' || file.type === 'text/plain';
    if (!isSupported) {
      setImportErrors(['仅支持 .json 或 .txt 文本文件。']);
      return;
    }
    if (file.size > 300 * 1024) {
      setImportErrors(['文件过大，请选择 300 KB 以内的题目文件。']);
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result == null ? '' : reader.result).replace(/^\ufeff/, '');
      state.importDraft[state.importMode] = text;
      state.importFileName = file.name || '已选择文件';
      var ta = $('importText');
      if (ta) ta.value = text;
      var nameEl = $('importFileName');
      if (nameEl) nameEl.textContent = state.importFileName;
      var box = $('importErrors');
      if (box) box.hidden = true;
    };
    reader.onerror = function () {
      setImportErrors(['读取文件失败，请检查文件编码后重试。']);
    };
    reader.readAsText(file, 'utf-8');
  }

  /* ------------------------------------------------------------------------
     Event handling
     ------------------------------------------------------------------------ */

  function performAction(action, target) {
    var q = state.quiz;

    switch (action) {
      case 'set-mode':
        setMode(target.dataset.mode);
        break;
      case 'set-count':
        setCount(target.dataset.count);
        break;
      case 'set-bank':
        setBank(target.dataset.source, state.mode);
        break;
      case 'start':
        startQuiz({ mode: state.mode, source: effectiveSource(state.mode), count: state.setup.count, type: 'normal' });
        break;
      case 'goto-wrong':
        openWrongView(state.mode);
        break;
      case 'exit-quiz':
        confirmLeaveQuiz('home');
        break;
      case 'reveal':
        submitAnswer(true);
        break;
      case 'next':
        nextQuestion();
        break;
      case 'result-new':
        if (!q) return;
        startQuiz({ mode: q.mode, source: effectiveSource(q.mode), count: state.setup.count || q.requestedCount, type: 'normal' });
        break;
      case 'result-redo-wrong':
        if (!q) return;
        var wrongItems = q.answers.filter(function (entry) { return !entry.correct; }).map(function (entry) { return entry.item; });
        if (!wrongItems.length) {
          showToast('本次没有需要重做的错题');
          return;
        }
        startWrongQuiz(wrongItems, q.mode);
        break;
      case 'go-home':
        goHome();
        break;
      case 'wrong-tab':
        state.wrongFilter = target.dataset.mode === 'fr' ? 'fr' : 'en';
        renderApp({ focusSelector: '.wrong-tab[data-wrong-tab="' + state.wrongFilter + '"]' });
        break;
      case 'redo-all':
        var redoMode = state.view === 'wrong' ? state.wrongFilter : state.mode;
        startWrongQuiz(wrongFor(redoMode), redoMode);
        break;
      case 'redo-one':
        var oneMode = state.view === 'wrong' ? state.wrongFilter : state.mode;
        var id = target.dataset.id;
        var picked = null;
        (state.wrongBook[oneMode] || []).forEach(function (item) {
          if (item.id === id) picked = item;
        });
        if (picked) startWrongQuiz([picked], oneMode);
        else showToast('这道错题已不在错题本中');
        break;
      case 'remove-wrong':
        var removeMode = state.view === 'wrong' ? state.wrongFilter : state.mode;
        if (removeWrong(removeMode, target.dataset.id)) {
          renderApp({ focusTitle: true });
          showToast('已移出错题本');
        }
        break;
      case 'clear-wrong':
        handleClearWrong(state.view === 'wrong' ? state.wrongFilter : state.mode);
        break;
      case 'open-import':
        openImportModal(state.mode);
        break;
      default:
        break;
    }
  }

  function handleModalAction(action, target, event) {
    if (action === 'modal-backdrop') {
      if (event.target === target) cancelModal();
      return;
    }
    if (action === 'modal-close') {
      cancelModal();
      return;
    }
    if (action === 'confirm-ok') {
      var callback = state.modal && state.modal.onConfirm;
      closeModal(false);
      if (typeof callback === 'function') callback();
      return;
    }
    if (action === 'import-mode') {
      switchImportMode(target.dataset.importMode);
      return;
    }
    if (action === 'download-sample') {
      downloadSample();
      return;
    }
    if (action === 'do-import') {
      doImport();
      return;
    }
    if (action === 'clear-custom') {
      clearCustomFromModal();
    }
  }

  function trapModalFocus(event) {
    var modal = els.modalRoot.querySelector('.modal');
    if (!modal) return;
    var focusables = Array.prototype.slice.call(modal.querySelectorAll(
      'button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), a[href], [tabindex]:not([tabindex="-1"])'
    )).filter(function (el) { return el.offsetParent !== null; });
    var active = document.activeElement;

    if (!focusables.length) {
      event.preventDefault();
      modal.focus();
      return;
    }
    var first = focusables[0];
    var last = focusables[focusables.length - 1];

    if (active === modal) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && (active === first || !modal.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function bindEvents() {
    var navButtons = document.querySelectorAll('[data-nav]');
    for (var i = 0; i < navButtons.length; i += 1) {
      navButtons[i].addEventListener('click', function () {
        handleNav(this.dataset.nav);
      });
    }

    els.app.addEventListener('click', function (event) {
      var target = event.target.closest('[data-action]');
      if (!target || !els.app.contains(target)) return;
      performAction(target.dataset.action, target);
    });

    els.app.addEventListener('submit', function (event) {
      if (event.target && event.target.id === 'answerForm') {
        event.preventDefault();
        submitAnswer(false);
      }
    });

    els.app.addEventListener('input', function (event) {
      if (event.target && event.target.id === 'answerInput') {
        if (state.quiz) state.quiz.currentUser = event.target.value;
        event.target.classList.remove('is-empty');
      }
    });

    els.modalRoot.addEventListener('click', function (event) {
      var target = event.target.closest('[data-action]');
      if (!target) return;
      handleModalAction(target.dataset.action, target, event);
    });

    els.modalRoot.addEventListener('input', function (event) {
      if (event.target && event.target.id === 'importText') {
        state.importDraft[state.importMode] = event.target.value;
        var box = $('importErrors');
        if (box) box.hidden = true;
      }
    });

    els.modalRoot.addEventListener('change', function (event) {
      if (event.target && event.target.id === 'importFile') {
        var file = event.target.files && event.target.files[0];
        handleImportFile(file);
        event.target.value = '';
      }
    });

    document.addEventListener('keydown', function (event) {
      if (state.modal) {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancelModal();
          return;
        }
        if (event.key === 'Tab') {
          trapModalFocus(event);
          return;
        }
        return;
      }

      if (event.key === 'Enter' && state.view === 'quiz' && state.quiz && state.quiz.phase === 'feedback') {
        var t = event.target;
        if (t && t.closest && t.closest('button, a, input, textarea, select')) return;
        event.preventDefault();
        nextQuestion();
      }
    });
  }

  function init() {
    bindEvents();
    renderApp({ scroll: false });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

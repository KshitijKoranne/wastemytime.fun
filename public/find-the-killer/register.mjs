const key = number => 'wmt:register:v1:' + number

export function resetRegister(caseNumber) {
  try { localStorage.removeItem(key(caseNumber)) } catch { /* Private browsing */ }
}

// Plain text finds fragments. With wildcards, match a whole first or last
// name, or both names together if the search contains a space.
function matcher(query) {
  const q = query.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\*+/g, '*')
  if (!/[?*]/.test(q)) return name => name.toLowerCase().includes(q)
  if (/[^a-z?* ]/.test(q)) return () => false
  const pattern = new RegExp('^' + q.replace(/\*/g, '[a-z]*').replace(/\?/g, '[a-z]') + '$', 'i')
  return q.includes(' ') ? name => pattern.test(name) : name => name.split(' ').some(word => pattern.test(word))
}

export function registerView(pool, crossed, query, removed, page, size) {
  const filtered = pool.filter(matcher(query))
  const results = filtered.filter(name => crossed.has(name) === removed)
  const start = Math.max(0, Math.min(page, Math.ceil(results.length / size) - 1)) * size
  const remaining = removed ? filtered.length - results.length : results.length
  return {
    results, start, remaining, removedCount: filtered.length - remaining,
    visible: results.slice(start, start + size)
  }
}

const icon = path => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const close = icon('M6 6l12 12M18 6L6 18')
const undo = icon('M8 4L3 9l5 5M4 9h10a6 6 0 010 12h-3')
const format = n => n.toLocaleString('en-US')

export function setupRegister({ names, dialog, onPick, caseNumber, getClue = () => '', matchesEarlier = () => true }) {
  const guests = [...names].sort()
  let earlier = guests
  let crossed = new Set(), history = [], removed = false, page = 0, results = []
  try {
    const saved = JSON.parse(localStorage.getItem(key(caseNumber)))
    if (saved) {
      crossed = new Set(guests.filter(name => saved.crossed.includes(name)))
      history = Array.isArray(saved.history) ? saved.history.filter(a=>Array.isArray(a?.group)&&typeof a.restore==="boolean").slice(-25) : []
    }
  } catch { /* Storage may be disabled */ }

  dialog.setAttribute('aria-labelledby', 'guest-title')
  dialog.innerHTML = `
    <div class="reg-top">
      <h2 id="guest-title">Suspect list</h2>
      <button data-close aria-label="Close suspect list">${close}</button>
    </div>
    <div class="reg-clue"></div>
    <label class="reg-search">
      ${icon('M18 10.5a7.5 7.5 0 11-15 0 7.5 7.5 0 0115 0zM16 16l5 5')}
      <input type="search" maxlength="48" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="Search names" aria-label="Search names" aria-describedby="reg-tip">
    </label>
    <div id="reg-tip">Use <b>?</b> for one letter or <b>*</b> for any number. Try <b>M??? *</b></div>
    <label class="reg-filter"><input type="checkbox"> Match earlier clues <span data-count></span></label>
    <div class="reg-tabs">
      <button data-live></button><button data-removed></button>
      <button data-undo>${undo} Undo</button>
    </div>
    <div class="reg-rows"></div>
    <div class="reg-bottom">
      <button data-all></button>
      <span role="status"></span>
      <button data-prev aria-label="Previous page">${icon('M15 6l-6 6 6 6')}</button>
      <button data-next aria-label="Next page">${icon('M9 6l6 6-6 6')}</button>
    </div>
    <div class="reg-note">Tap a name to try it. Tap × to cross it out.</div>`

  const find = selector => dialog.querySelector(selector)
  const search = find('input[type=search]'), rows = find('.reg-rows')
  const filter = find('input[type=checkbox]')
  const live = find('[data-live]'), out = find('[data-removed]')
  const all = find('[data-all]'), back = find('[data-undo]')

  function draw() {
    const pool = filter.checked ? earlier : guests
    const columns = rows.clientWidth >= 490 ? 2 : 1
    const available = window.innerHeight - (dialog.scrollHeight - rows.offsetHeight) - 40
    const perColumn = Math.max(4, Math.min(10, Math.floor(available / 42)))
    const size = columns * perColumn
    const view = registerView(pool, crossed, search.value, removed, page, size)
    const {start,remaining,removedCount}=view
    results=view.results
    page=start/size
    rows.style.gridTemplateRows = 'repeat(' + perColumn + ',42px)'
    rows.style.gridTemplateColumns = 'repeat(' + columns + ',minmax(0,1fr))'
    rows.replaceChildren()
    for (const name of view.visible) {
      const row = document.createElement('div')
      row.className = 'reg-row'
      const pick = document.createElement('button')
      pick.textContent = name
      pick.title = 'Try ' + name
      pick.onclick = () => { dialog.close(); onPick(name) }
      const edit = document.createElement('button')
      edit.innerHTML = removed ? undo : close
      edit.title = (removed ? 'Restore ' : 'Cross out ') + name
      edit.setAttribute('aria-label', edit.title)
      edit.onclick = () => {
        const index = [...rows.children].indexOf(row)
        change([name])
        const next = rows.children[Math.min(index, rows.children.length - 1)]
        if (next?.lastChild) next.lastChild.focus({ preventScroll: true })
        else back.focus()
      }
      row.append(pick, edit)
      rows.append(row)
    }
    if (!results.length) {
      const message = document.createElement('div')
      message.className = 'reg-empty'
      message.textContent = remaining + removedCount === 0 ? 'No matches. Try a shorter search or clear the filter.'
        : removed ? 'No matching names crossed out.' : 'All matches are crossed out. Undo or restore a name.'
      rows.append(message)
    }
    live.textContent = 'Remaining (' + format(remaining) + ')'
    out.textContent = 'Crossed out (' + format(removedCount) + ')'
    live.setAttribute('aria-pressed', !removed)
    out.setAttribute('aria-pressed', removed)
    back.disabled = !history.length
    all.textContent = (removed ? 'Restore ' : 'Cross out ') + (results.length ? format(results.length) : 'all')
    all.disabled = !results.length || (!removed && !search.value.trim())
    all.title = removed ? 'Restore every matching name' : 'Search to cross out all matching names'
    find('[role=status]').textContent = results.length
      ? `${start + 1}–${Math.min(start + size, results.length)} of ${format(results.length)}` : '0 matches'
    find('[data-prev]').disabled = !page
    find('[data-next]').disabled = start + size >= results.length
    find('.reg-note').textContent = 'Tap a name to try it. ' + (removed ? 'Tap the arrow to restore it.' : 'Tap × to cross it out.')
  }

  function change(group, restore = removed, record = true) {
    if (record) {
      history.push({ group, restore })
      if (history.length > 25) history.shift()
    }
    for (const name of group) restore ? crossed.delete(name) : crossed.add(name)
    try {
      localStorage.setItem(key(caseNumber), JSON.stringify({ crossed: [...crossed], history }))
    } catch { /* Keep playing in memory when storage is unavailable */ }
    draw()
  }

  back.onclick = () => {
    const action = history.pop()
    if (action) change(action.group, !action.restore, false)
  }
  all.onclick = () => change(results)
  live.onclick = () => { removed = false; page = 0; draw() }
  out.onclick = () => { removed = true; page = 0; draw() }
  search.oninput = () => { page = 0; draw() }
  let matchEarlier = true
  filter.onchange = () => { matchEarlier=filter.checked; page = 0; draw() }
  find('[data-prev]').onclick = () => { page--; draw() }
  find('[data-next]').onclick = () => { page++; draw() }
  find('[data-close]').onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  }
  window.addEventListener('resize', () => { if (dialog.open) draw() })
  return function openRegister() {
    find('.reg-clue').textContent = getClue()
    earlier = guests.filter(name => matchesEarlier(name))
    filter.parentElement.hidden = earlier.length === guests.length
    find('[data-count]').textContent = '(' + format(earlier.length) + ' of ' + format(guests.length) + ')'
    filter.checked = matchEarlier && !filter.parentElement.hidden
    search.value = ""
    page = 0
    removed = false
    dialog.showModal()
    draw()
    dialog.scrollTop = 0
  }
}

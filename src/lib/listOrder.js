/** @typedef {'manual' | 'pinyin' | 'english'} SortMode */

/**
 * @param {Array<{ id: string, pinyin?: string, english?: string, label?: string }>} items
 * @param {SortMode} sortMode
 */
export function sortByMode(items, sortMode) {
  if (sortMode === 'pinyin') {
    return [...items].sort((a, b) =>
      (a.pinyin || '').localeCompare(b.pinyin || '', 'en', { sensitivity: 'base' }),
    )
  }
  if (sortMode === 'english') {
    return [...items].sort((a, b) =>
      (a.english || a.label || '').localeCompare(b.english || b.label || '', 'en', {
        sensitivity: 'base',
      }),
    )
  }
  return [...items]
}

/**
 * @param {Array<{ id: string }>} items
 * @param {string[]} orderIds
 * @param {SortMode} sortMode
 */
export function applyListOrder(items, orderIds, sortMode) {
  if (sortMode !== 'manual') return sortByMode(items, sortMode)
  if (!Array.isArray(orderIds) || orderIds.length === 0) return [...items]

  const byId = new Map(items.map((item) => [item.id, item]))
  const ordered = []
  for (const id of orderIds) {
    const item = byId.get(id)
    if (item) {
      ordered.push(item)
      byId.delete(id)
    }
  }
  for (const item of items) {
    if (byId.has(item.id)) ordered.push(item)
  }
  return ordered
}

/**
 * @param {string[]} orderIds
 * @param {string} draggedId
 * @param {string} targetId
 */
export function reorderIds(orderIds, draggedId, targetId) {
  if (!draggedId || !targetId || draggedId === targetId) return orderIds
  const next = orderIds.filter((id) => id !== draggedId)
  const targetIndex = next.indexOf(targetId)
  if (targetIndex === -1) return [...orderIds, draggedId]
  next.splice(targetIndex, 0, draggedId)
  return next
}

/**
 * @param {string[]} orderIds
 * @param {string} id
 * @param {'up' | 'down'} direction
 */
export function nudgeId(orderIds, id, direction) {
  const index = orderIds.indexOf(id)
  if (index === -1) return orderIds
  const swapWith = direction === 'up' ? index - 1 : index + 1
  if (swapWith < 0 || swapWith >= orderIds.length) return orderIds
  const next = [...orderIds]
  ;[next[index], next[swapWith]] = [next[swapWith], next[index]]
  return next
}

/**
 * @param {Array<{ id: string }>} items
 * @param {string[]} orderIds
 */
export function mergeOrderWithItems(items, orderIds) {
  const ids = items.map((item) => item.id)
  const kept = (orderIds || []).filter((id) => ids.includes(id))
  const missing = ids.filter((id) => !kept.includes(id))
  return [...kept, ...missing]
}

import en from './locale/en.json' with { type: 'json' }

// Shared by the desktop client and native DSH job progress. Only pass UI copy here.
const english = en.ui
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Only known UI fragments can be translated recursively. Other arguments are
// names, file paths, identifiers or user input and must stay byte-for-byte intact.
const localizedSlots = {
  '技能库刷新失败：{0}': [0],
  '技能未通过结构校验：{0}': [0],
  '读取安装记录失败。{0}': [0],
  'SkillNet {0}进程未返回有效结果。请检查 Python 运行环境后重试。': [0],
  '正在安装依赖（{0}）…': [0],
  '正在自动切换至{0}重试安装…': [0],
  '安装失败（{0}）：{1}': [0, 1],
  '错误详情：{0}': [0],
  '{0}服务拒绝访问，请检查访问权限。': [0],
  '{0}请求过于频繁，请稍后重试。': [0],
  '{0}响应超时，请稍后重试。': [0],
  '{0}服务暂时不可用，请稍后重试。': [0],
  '无法连接{0}服务，请检查网络后重试。': [0],
  '{0}未完成，请稍后重试。': [0],
  '{0}不能为空或超过长度限制。': [0],
  '{0}执行超时，已完成的缓存与已有图谱保留。': [0],
  '技能「{0}」：{1}': [1],
  '{0}：{1}。请重新连接。': [1],
  '{0} 项技能无法读取，{1}。请修正后重新建图。{2}': [1, 2],
  '{0}，官方归档也无法连接，请稍后重试。': [0],
  '{0}，官方归档内容无效，请稍后重试。': [0],
  '{0}；官方归档读取也未完成：{1}': [0, 1],
  '无法读取 SkillNet 的 {0}：{1}。请修复 JSON，或先备份该文件再移出此目录并重新配置。': [1],
  'DSH 模型 {0} 调用失败{1}：{2}': [2],
}
const patterns = Object.entries(english)
  .flatMap(([key, value]) => {
    if (!/\{\d+\}/.test(key)) return []
    const pieces = key.split(/(\{\d+\})/)
    const countOnly = /^\{0\}\s*[项行次对秒条]$/.test(key)
    // Adjacent unconstrained captures cannot be split unambiguously.
    if (/\{\d+\}\{\d+\}/.test(key)) return []
    // A template needs a fixed phrase to avoid matching unrelated skill content.
    if (
      !countOnly &&
      pieces
        .filter((_part, index) => index % 2 === 0)
        .join('')
        .trim().length < 2
    )
      return []
    const slots = []
    const regex = new RegExp(
      '^' +
        pieces
          .map((part, index) => {
            if (index % 2 === 0) return escape(part)
            slots.push(Number(part.slice(1, -1)))
            return countOnly ? '([\\d,.]+)' : key.includes('\n') ? '([\\s\\S]*?)' : '(.*?)'
          })
          .join('') +
        '$',
    )
    const fieldList =
      key === '请先在设置中配置：{0}' ||
      key === '建图需要先配置向量模型（缺少：{0}）。' ||
      key === '技能库已变更（{0}），点击更新图谱'
    const nested = localizedSlots[key]
    return [
      { regex, slots, value, fieldList, nested, literalLength: key.replace(/\{\d+\}/g, '').length },
    ]
  })
  .sort((a, b) => b.literalLength - a.literalLength)

export function englishText(text) {
  if (typeof text !== 'string' || !/[\u3400-\u9fff]/.test(text)) return text
  const key = text.trim()
  if (Object.hasOwn(english, key)) return text.replace(key, () => english[key])
  for (const { regex, slots, value, fieldList, nested } of patterns) {
    const match = key.match(regex)
    if (match)
      return text.replace(key, () =>
        value.replace(/\{(\d+)\}/g, (slot, n) => {
          const argument = match[slots.indexOf(Number(n)) + 1] ?? slot
          if (nested?.includes(Number(n))) return englishText(argument)
          return fieldList ? argument.split('、').map(englishText).join(', ') : argument
        }),
      )
  }
  if (key.includes('\n')) return text.split('\n').map(englishText).join('\n')
  if (key.includes(' · ')) return text.split(' · ').map(englishText).join(' · ')
  return text
}

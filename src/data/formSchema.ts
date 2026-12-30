import type { FormField } from '../types'

export const DEFAULT_FORM_TITLE = 'AI 产品体验营 · 报名表'

export const DEFAULT_FIELDS: FormField[] = [
  { key: 'name', label: '姓名', type: 'text', required: true, placeholder: '请输入真实姓名' },
  { key: 'phone', label: '手机号', type: 'phone', required: true, placeholder: '11 位手机号，用于去重与通知' },
  { key: 'email', label: '邮箱', type: 'email', placeholder: 'name@example.com' },
  {
    key: 'session',
    label: '参与场次',
    type: 'select',
    required: true,
    options: ['线上直播场', '线下工作坊', '两者都参加'],
  },
  { key: 'reason', label: '报名动机', type: 'textarea', placeholder: '简单介绍你的背景与期待' },
]

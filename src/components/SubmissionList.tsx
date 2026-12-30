import { useState } from 'react'
import type { FormField, Submission } from '../types'

interface Props {
  fields: FormField[]
  submissions: Submission[]
  onDelete: (id: string) => void
}

function exportCsv(fields: FormField[], submissions: Submission[]) {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`
  const header = ['提交时间', ...fields.map((f) => f.label)].map(escape).join(',')
  const rows = submissions.map((item) =>
    [
      new Date(item.createdAt).toLocaleString('zh-CN'),
      ...fields.map((f) => item.values[f.key] ?? ''),
    ]
      .map(escape)
      .join(','),
  )
  const csv = '\uFEFF' + [header, ...rows].join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = 'enroll-ai-submissions.csv'
  link.click()
  URL.revokeObjectURL(url)
}

export function SubmissionList({ fields, submissions, onDelete }: Props) {
  const [keyword, setKeyword] = useState('')
  const query = keyword.trim().toLowerCase()
  const filtered = query
    ? submissions.filter((item) => Object.values(item.values).some((v) => v.toLowerCase().includes(query)))
    : submissions

  return (
    <section className="card list">
      <div className="list-header">
        <h2>报名记录 <span className="count">{submissions.length}</span></h2>
        <button type="button" className="secondary" disabled={submissions.length === 0} onClick={() => exportCsv(fields, submissions)}>
          导出 CSV
        </button>
      </div>

      <input
        className="search"
        type="search"
        placeholder="搜索姓名、手机号或任意字段"
        value={keyword}
        onChange={(e) => setKeyword(e.target.value)}
      />

      {filtered.length === 0 ? (
        <p className="empty">暂无报名记录</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>提交时间</th>
                {fields.map((f) => <th key={f.key}>{f.label}</th>)}
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="muted">{new Date(item.createdAt).toLocaleString('zh-CN')}</td>
                  {fields.map((f) => <td key={f.key}>{item.values[f.key] || '—'}</td>)}
                  <td>
                    <button type="button" className="text-btn" onClick={() => onDelete(item.id)}>删除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

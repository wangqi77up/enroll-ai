import { useEffect, useState } from 'react'
import { FormRenderer } from './components/FormRenderer'
import { SubmissionList } from './components/SubmissionList'
import { DEFAULT_FIELDS, DEFAULT_FORM_TITLE } from './data/formSchema'
import type { Submission } from './types'

const STORAGE_KEY = 'enroll-ai:submissions'

function loadSubmissions(): Submission[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Submission[]) : []
  } catch {
    return []
  }
}

export default function App() {
  const [submissions, setSubmissions] = useState<Submission[]>(loadSubmissions)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(submissions))
  }, [submissions])

  const handleSubmit = (values: Record<string, string>): string | null => {
    const phone = values.phone?.trim()
    if (phone && submissions.some((item) => item.values.phone === phone)) {
      return '该手机号已报名，请勿重复提交'
    }
    const record: Submission = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      values,
    }
    setSubmissions((prev) => [record, ...prev])
    return null
  }

  const handleDelete = (id: string) => {
    setSubmissions((prev) => prev.filter((item) => item.id !== id))
  }

  return (
    <div className="page">
      <header className="header">
        <div className="brand">
          <span className="logo">E</span>
          <div>
            <h1>智报名 EnrollAI</h1>
            <p>AI 驱动的智能报名表工作台</p>
          </div>
        </div>
        <span className="badge">MVP v0.1</span>
      </header>

      <main className="grid">
        <section>
          <h2 className="section-title">{DEFAULT_FORM_TITLE}</h2>
          <FormRenderer fields={DEFAULT_FIELDS} onSubmit={handleSubmit} />
        </section>
        <SubmissionList fields={DEFAULT_FIELDS} submissions={submissions} onDelete={handleDelete} />
      </main>

      <footer className="footer">本地存储 · 支持 CSV 导出 · AI 能力规划中</footer>
    </div>
  )
}

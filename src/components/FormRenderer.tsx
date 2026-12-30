import { useState, type FormEvent } from 'react'
import type { FormField } from '../types'

interface Props {
  fields: FormField[]
  onSubmit: (values: Record<string, string>) => string | null
}

function validate(field: FormField, value: string): string | null {
  if (field.required && !value.trim()) return `请填写${field.label}`
  if (!value) return null
  if (field.type === 'phone' && !/^1\d{10}$/.test(value)) return '请输入有效的 11 位手机号'
  if (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return '请输入有效的邮箱地址'
  return null
}

export function FormRenderer({ fields, onSubmit }: Props) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const nextErrors: Record<string, string> = {}
    for (const field of fields) {
      const message = validate(field, values[field.key] ?? '')
      if (message) nextErrors[field.key] = message
    }
    setErrors(nextErrors)
    setSubmitError(null)
    if (Object.keys(nextErrors).length > 0) return

    const error = onSubmit(values)
    if (error) {
      setSubmitError(error)
      setSuccess(false)
      return
    }
    setValues({})
    setSuccess(true)
  }

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      {fields.map((field) => (
        <div className="field" key={field.key}>
          <label htmlFor={field.key}>
            {field.label}
            {field.required && <span className="required"> *</span>}
          </label>
          {field.type === 'select' ? (
            <select
              id={field.key}
              value={values[field.key] ?? ''}
              onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
            >
              <option value="">请选择</option>
              {field.options?.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          ) : field.type === 'textarea' ? (
            <textarea
              id={field.key}
              rows={3}
              placeholder={field.placeholder}
              value={values[field.key] ?? ''}
              onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
            />
          ) : (
            <input
              id={field.key}
              type="text"
              inputMode={field.type === 'phone' ? 'tel' : field.type === 'email' ? 'email' : 'text'}
              placeholder={field.placeholder}
              value={values[field.key] ?? ''}
              onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
            />
          )}
          {errors[field.key] && <p className="error">{errors[field.key]}</p>}
        </div>
      ))}

      {submitError && <p className="error banner">{submitError}</p>}
      {success && <p className="success banner">报名成功，已加入报名记录。</p>}
      <button type="submit">提交报名</button>
    </form>
  )
}

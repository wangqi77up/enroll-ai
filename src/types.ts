export type FieldType = 'text' | 'phone' | 'email' | 'select' | 'textarea'

export interface FormField {
  key: string
  label: string
  type: FieldType
  required?: boolean
  placeholder?: string
  options?: string[]
}

export interface Submission {
  id: string
  createdAt: string
  values: Record<string, string>
}

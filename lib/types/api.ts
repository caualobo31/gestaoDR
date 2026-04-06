export interface ApiResponse<T = unknown> {
  data?: T
  error?: string
  message?: string
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export interface DateRange {
  inicio: string // YYYY-MM-DD
  fim: string    // YYYY-MM-DD
}

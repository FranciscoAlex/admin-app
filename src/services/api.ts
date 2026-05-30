const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  (process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:8080/api')

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  userId: number
  email: string
  firstName?: string
  lastName?: string
  avatarUrl?: string
  rule?: string
}

export interface Post {
  id: number
  content: string
  imageUrl?: string
  imageUrls?: string[]
  votes: number
  commentsCount: number
  sharesCount: number
  views: number
  status: string
  createdAt: string
  pinned: boolean
  author: {
    id: number
    email: string
    firstName?: string
    lastName?: string
    avatar?: string
  }
}

export interface UserStatistics {
  totalUsers: number
  newUsersThisMonth: number
  newUsersThisWeek: number
  activeUsersLast30Days: number
  activeUsersLast7Days: number
  adminUsers: number
  regularUsers: number
}

export interface ContentStatistics {
  totalPosts: number
  approvedPosts: number
  pendingPosts: number
  rejectedPosts: number
  postsToday: number
  postsThisWeek: number
  postsThisMonth: number
  totalViews: number
  totalLikes: number
  totalComments: number
  totalShares: number
  avgViews: number
  avgLikes: number
  avgComments: number
  mostViewedPost?: { id: number; content: string; authorName: string; views: number; votes: number }
  mostLikedPost?: { id: number; content: string; authorName: string; views: number; votes: number }
  mostCommentedPost?: { id: number; content: string; authorName: string; views: number; votes: number; commentsCount?: number }
}

export interface Event {
  id: number
  title: string
  description: string
  location?: string
  startDate: string
  endDate?: string
  imageUrl?: string
  maxAttendees?: number
  currentAttendees: number
  published: boolean
  createdAt: string
  organizer?: { id: number; firstName?: string; lastName?: string; email: string }
}

export interface EventRequest {
  title: string
  description: string
  location?: string
  startDate: string
  endDate?: string
  imageUrl?: string
  maxAttendees?: number
}

export interface BannerConfig {
  id: number
  pageKey: string
  title: string
  subtitle?: string
  imageUrl?: string
  linkUrl?: string
  active: boolean
  createdAt: string
}

export interface BannerConfigRequest {
  pageKey: string
  title: string
  subtitle?: string
  imageUrl?: string
  linkUrl?: string
  active?: boolean
}

export interface SlideshowConfig {
  id: number
  pageKey: string
  title: string
  description?: string
  imageUrl?: string
  linkUrl?: string
  order: number
  active: boolean
}

export interface SlideshowConfigRequest {
  pageKey: string
  title: string
  description?: string
  imageUrl?: string
  linkUrl?: string
  order?: number
  active?: boolean
}

export interface Assembleia {
  id?: number
  empresa: string
  tipoEmpresa: string
  dataAssembleia: string  // e.g. "2025-06-15"
  hora: string            // e.g. "14:00"
  local: string
  logoUrl?: string
  notas?: string
}

export interface ShortVideo {
  id?: number
  pageKey: string
  title: string
  description?: string
  videoUrl: string
  sourceType?: string   // "YOUTUBE" | "TIKTOK" | "INSTAGRAM" | "DIRECT"
  thumbnailUrl?: string
  displayOrder?: number
  enabled?: boolean
  createdAt?: string
  updatedAt?: string
}

export interface PlanConfig {
  planId: string        // "weekly" | "monthly" | "annual"
  name: string
  stripePriceId: string
  displayPrice: number  // AOA, e.g. 4990
  originalPrice?: number
  discount?: string
  period: string
  popular: boolean
  exchangeRate: number  // EUR to AOA
  features: string[]
  updatedAt?: string
}

export interface NewsSource {
  id?: number
  name: string
  baseUrl: string
  listUrl: string
  enabled: boolean
  articlesPerRun: number
  selectorsJson?: string
  legacy?: boolean
  status?: string         // "ACTIVE" | "ERROR" | "NEEDS_CONFIG"
  lastScrapedAt?: string
  lastError?: string
  // Returned from /analyze only
  previewTitles?: string[]
  analyzeMessage?: string
}

export interface PaginatedResponse<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

// ─── API Client ───────────────────────────────────────────────────────────────

class AdminApiService {
  private getHeaders(): Record<string, string> {
    const token = typeof window !== 'undefined' ? localStorage.getItem('adminAccessToken') : null
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    }
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: { ...this.getHeaders(), ...(options.headers as Record<string, string> || {}) },
    })

    if (res.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('adminAccessToken')
        localStorage.removeItem('adminUser')
        window.location.href = '/login'
      }
      throw new Error('Unauthorized')
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}))
      throw new Error(body.message || `HTTP ${res.status}`)
    }

    if (res.status === 204) return undefined as T
    return res.json()
  }

  // ── Auth ──────────────────────────────────────────────────────────────────

  async login(email: string, password: string): Promise<AuthResponse> {
    return this.request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  }

  async logout(refreshToken: string): Promise<void> {
    await this.request('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    }).catch(() => {})
  }

  // ── Statistics ────────────────────────────────────────────────────────────

  async getUserStatistics(): Promise<UserStatistics> {
    return this.request<UserStatistics>('/users/admin/statistics')
  }

  async getContentStatistics(): Promise<ContentStatistics> {
    return this.request<ContentStatistics>('/posts/admin/statistics')
  }

  // ── Post Moderation ───────────────────────────────────────────────────────

  async getPendingPosts(page = 0, size = 20): Promise<PaginatedResponse<Post>> {
    return this.request<PaginatedResponse<Post>>(`/posts/admin/pending?page=${page}&size=${size}`)
  }

  async approvePost(id: number): Promise<void> {
    return this.request(`/posts/admin/${id}/approve`, { method: 'PUT' })
  }

  async rejectPost(id: number, reason?: string): Promise<void> {
    return this.request(`/posts/admin/${id}/reject`, {
      method: 'PUT',
      body: JSON.stringify({ reason }),
    })
  }

  // ── Events ────────────────────────────────────────────────────────────────

  async getAllEvents(page = 0, size = 20): Promise<PaginatedResponse<Event>> {
    return this.request<PaginatedResponse<Event>>(`/events?page=${page}&size=${size}`)
  }

  async createEvent(data: EventRequest): Promise<Event> {
    return this.request<Event>('/events', { method: 'POST', body: JSON.stringify(data) })
  }

  async updateEvent(id: number, data: EventRequest): Promise<Event> {
    return this.request<Event>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(data) })
  }

  async publishEvent(id: number): Promise<Event> {
    return this.request<Event>(`/events/${id}/publish`, { method: 'PUT' })
  }

  async unpublishEvent(id: number): Promise<Event> {
    return this.request<Event>(`/events/${id}/unpublish`, { method: 'PUT' })
  }

  async deleteEvent(id: number): Promise<void> {
    return this.request(`/events/${id}`, { method: 'DELETE' })
  }

  // ── Banners ───────────────────────────────────────────────────────────────

  async getAllBanners(): Promise<BannerConfig[]> {
    return this.request<BannerConfig[]>('/banner/admin/all')
  }

  async createOrUpdateBanner(data: BannerConfigRequest): Promise<BannerConfig> {
    return this.request<BannerConfig>('/banner/admin', { method: 'POST', body: JSON.stringify(data) })
  }

  async deleteBanner(id: number): Promise<void> {
    return this.request(`/banner/admin/${id}`, { method: 'DELETE' })
  }

  // ── Slideshows ────────────────────────────────────────────────────────────

  async getAllSlideshows(pageKey: string): Promise<SlideshowConfig[]> {
    return this.request<SlideshowConfig[]>(`/slideshow/admin/${pageKey}`)
  }

  async createSlideshow(data: SlideshowConfigRequest): Promise<SlideshowConfig> {
    return this.request<SlideshowConfig>('/slideshow/admin', { method: 'POST', body: JSON.stringify(data) })
  }

  async updateSlideshow(id: number, data: SlideshowConfigRequest): Promise<SlideshowConfig> {
    return this.request<SlideshowConfig>(`/slideshow/admin/${id}`, { method: 'PUT', body: JSON.stringify(data) })
  }

  async deleteSlideshow(id: number): Promise<void> {
    return this.request(`/slideshow/admin/${id}`, { method: 'DELETE' })
  }

  // ── Plans / Pricing ───────────────────────────────────────────────────────

  async getAllPlans(): Promise<PlanConfig[]> {
    return this.request<PlanConfig[]>('/admin/plans')
  }

  // ── App Config ────────────────────────────────────────────────────────────

  async getAllConfig(): Promise<{ configKey: string; configValue: string; description: string }[]> {
    return this.request('/admin/config')
  }

  async setConfig(key: string, value: string): Promise<void> {
    return this.request(`/admin/config/${key}`, { method: 'PUT', body: JSON.stringify({ value }) })
  }

  async setAllConfig(values: Record<string, string>): Promise<void> {
    return this.request('/admin/config', { method: 'PUT', body: JSON.stringify(values) })
  }

  async triggerBot(): Promise<{ status: string; message: string }> {
    return this.request('/admin/config/bot/trigger', { method: 'POST' })
  }

  async updatePlan(planId: string, data: Partial<PlanConfig>): Promise<PlanConfig> {
    return this.request<PlanConfig>(`/admin/plans/${planId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  // ── Assembleias ───────────────────────────────────────────────────────────

  async getAllAssembleias(): Promise<Assembleia[]> {
    return this.request<Assembleia[]>('/assembleias')
  }

  async createAssembleia(data: Assembleia): Promise<Assembleia> {
    return this.request<Assembleia>('/assembleias', { method: 'POST', body: JSON.stringify(data) })
  }

  async updateAssembleia(id: number, data: Assembleia): Promise<Assembleia> {
    return this.request<Assembleia>(`/assembleias/${id}`, { method: 'PUT', body: JSON.stringify(data) })
  }

  async deleteAssembleia(id: number): Promise<void> {
    return this.request(`/assembleias/${id}`, { method: 'DELETE' })
  }

  // ── Short Videos ──────────────────────────────────────────────────────────

  async getAllVideos(pageKey: string): Promise<ShortVideo[]> {
    return this.request<ShortVideo[]>(`/videos/admin/${pageKey}`)
  }

  async createVideo(data: ShortVideo): Promise<ShortVideo> {
    return this.request<ShortVideo>('/videos/admin', { method: 'POST', body: JSON.stringify(data) })
  }

  async updateVideo(id: number, data: Partial<ShortVideo>): Promise<ShortVideo> {
    return this.request<ShortVideo>(`/videos/admin/${id}`, { method: 'PUT', body: JSON.stringify(data) })
  }

  async deleteVideo(id: number): Promise<void> {
    return this.request(`/videos/admin/${id}`, { method: 'DELETE' })
  }

  // ── News Sources ──────────────────────────────────────────────────────────

  async getAllSources(): Promise<NewsSource[]> {
    return this.request<NewsSource[]>('/admin/sources')
  }

  async createSource(data: NewsSource): Promise<NewsSource> {
    return this.request<NewsSource>('/admin/sources', { method: 'POST', body: JSON.stringify(data) })
  }

  async updateSource(id: number, data: Partial<NewsSource>): Promise<NewsSource> {
    return this.request<NewsSource>(`/admin/sources/${id}`, { method: 'PUT', body: JSON.stringify(data) })
  }

  async deleteSource(id: number): Promise<void> {
    return this.request(`/admin/sources/${id}`, { method: 'DELETE' })
  }

  async analyzeSource(url: string, sourceId?: number): Promise<NewsSource> {
    return this.request<NewsSource>('/admin/sources/analyze', {
      method: 'POST',
      body: JSON.stringify({ url, sourceId }),
    })
  }
}

export const api = new AdminApiService()

import { CountStat } from './countStat'

export interface DashboardStats {
  manga: CountStat
  chapters: CountStat
  pages: CountStat
  users: CountStat
  views: number
  comments: number
  favorites: number
  bookmarks: number
  rating: {
    average: number
    count: number
  }
}

export interface MonthlyGrowth {
  /** Format: YYYY-MM */
  month: string
  manga: number
  chapters: number
  users: number
}

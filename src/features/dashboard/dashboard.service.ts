import { PrismaClient } from '../../../prisma/generated/prisma'
import { commentSelector } from '../../adapters/prisma/selectors/comment.selector'
import { joinedUserSelector } from '../../adapters/prisma/selectors/user.selector'
import { cacheService } from '../../config/cache'
import { CacheService } from '../../core/cache/cache.service'
import { CACHE_DISABLED, CachePolicy } from '../../core/cache/cachePolicy'
import { DashboardStats, MonthlyGrowth } from './types/dashboard'
import { commonSelector } from '../../adapters/prisma/selectors/common.selector'
import { RecentComment } from './types/recentComment'
import { CommentSource } from './enum/commentSource'

export class DashboardService {
  protected readonly cachePolicy: CachePolicy = CACHE_DISABLED

  protected readonly cache: CacheService = cacheService

  private thirtyDaysAgo: Date
  constructor(private readonly prisma: PrismaClient) {
    this.thirtyDaysAgo = new Date()
    this.thirtyDaysAgo.setDate(this.thirtyDaysAgo.getDate() - 30)
  }

  private setThirtyDaysAgo() {
    const now = new Date()

    if (this.thirtyDaysAgo.toDateString() === now.toDateString()) {
      return
    }

    this.thirtyDaysAgo = new Date(now)
    this.thirtyDaysAgo.setDate(this.thirtyDaysAgo.getDate() - 30)
  }

  async refreshStats(): Promise<DashboardStats> {
    this.invalidateCache()

    return this.getCachedStats()
  }

  async getCachedStats(): Promise<DashboardStats> {
    this.setThirtyDaysAgo()

    return await this.cached('one', this.thirtyDaysAgo, () => this.getStats())
  }

  private async getStats(): Promise<DashboardStats> {
    const [
      mangaTotal,
      mangaRecent,
      totalViews,
      chapterTotal,
      chapterRecent,
      pageTotal,
      pageRecent,
      userTotal,
      userRecent,
      mangaCommentsTotal,
      chapterCommentsTotal,
      postCommentsTotal,
      mangaBookmarksTotal,
      chapterBookmarksTotal,
      mangaFavoritesTotal,
      chapterFavoritesTotal,
      ratingStats
    ] = await Promise.all([
      this.prisma.manga.count(),

      this.prisma.manga.count({
        where: {
          createdAt: {
            gte: this.thirtyDaysAgo
          }
        }
      }),

      this.prisma.manga.aggregate({
        _sum: {
          views: true
        }
      }),

      this.prisma.chapter.count(),

      this.prisma.chapter.count({
        where: {
          createdAt: {
            gte: this.thirtyDaysAgo
          }
        }
      }),

      this.prisma.page.count(),

      this.prisma.page.count({
        where: {
          createdAt: {
            gte: this.thirtyDaysAgo
          }
        }
      }),

      this.prisma.user.count(),

      this.prisma.user.count({
        where: {
          createdAt: {
            gte: this.thirtyDaysAgo
          }
        }
      }),

      this.prisma.mangaComment.count(),
      this.prisma.chapterComment.count(),
      this.prisma.postComment.count(),
      this.prisma.mangaFavorite.count(),
      this.prisma.chapterFavorite.count(),
      this.prisma.mangaBookmark.count(),
      this.prisma.chapterBookmark.count(),
      this.prisma.rating.aggregate({
        _count: {
          id: true
        },
        _avg: {
          score: true
        }
      })
    ])

    return {
      manga: { total: mangaTotal, recent: mangaRecent },
      chapters: { total: chapterTotal, recent: chapterRecent },
      pages: { total: pageTotal, recent: pageRecent },
      users: { total: userTotal, recent: userRecent },
      views: totalViews._sum.views || 0,
      comments: mangaCommentsTotal + chapterCommentsTotal + postCommentsTotal,
      bookmarks: mangaBookmarksTotal + chapterBookmarksTotal,
      favorites: mangaFavoritesTotal + chapterFavoritesTotal,
      rating: {
        average: ratingStats._avg.score || 0,
        count: ratingStats._count.id || 0
      }
    }
  }

  async getCachedGrowth(months: number): Promise<MonthlyGrowth[]> {
    return await this.cached('list', { months }, () => this.getGrowth(months))
  }

  async refreshGrowth(months: number): Promise<MonthlyGrowth[]> {
    this.invalidateCache()
    return await this.getCachedGrowth(months)
  }

  async getGrowth(months: number): Promise<MonthlyGrowth[]> {
    const now = new Date()
    const startDate = new Date(
      now.getFullYear(),
      now.getMonth() - months + 1,
      1
    )

    return Promise.all(
      Array.from({ length: months }, async (_, index) => {
        const monthStart = new Date(
          startDate.getFullYear(),
          startDate.getMonth() + index,
          1
        )

        const nextMonthStart = new Date(
          monthStart.getFullYear(),
          monthStart.getMonth() + 1,
          1
        )

        const manga = await this.prisma.manga.count({
          where: {
            createdAt: {
              gte: monthStart,
              lt: nextMonthStart
            }
          }
        })
        const chapters = await this.prisma.chapter.count({
          where: {
            createdAt: {
              gte: monthStart,
              lt: nextMonthStart
            }
          }
        })
        const users = await this.prisma.user.count({
          where: {
            createdAt: {
              gte: monthStart,
              lt: nextMonthStart
            }
          }
        })

        return {
          month: monthStart.toLocaleDateString('en-US', {
            month: 'short',
            year: 'numeric'
          }),
          manga,
          chapters,
          users
        }
      })
    )
  }

  async getCachedRecentComments(): Promise<RecentComment[]> {
    return this.cached('list', {}, () => {
      return this.getRecentComments()
    })
  }

  async refreshRecentComments(): Promise<RecentComment[]> {
    this.invalidateCache()
    return this.getCachedRecentComments()
  }

  private async getRecentComments(): Promise<RecentComment[]> {
    const [mangaComments, chapterComments, postComments] = await Promise.all([
      this.prisma.mangaComment.findMany({
        select: {
          ...commentSelector,
          ...commonSelector,
          user: { select: joinedUserSelector }
        },
        take: 5,
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.chapterComment.findMany({
        select: {
          ...commentSelector,
          ...commonSelector,
          user: { select: joinedUserSelector }
        },
        take: 5,
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.postComment.findMany({
        select: {
          ...commentSelector,
          ...commonSelector,
          user: { select: joinedUserSelector }
        },
        take: 5,
        orderBy: { createdAt: 'desc' }
      })
    ])

    const sorted = [
      ...mangaComments.map((c) => ({ ...c, source: CommentSource.MANGA })),
      ...chapterComments.map((c) => ({ ...c, source: CommentSource.CHAPTER })),
      ...postComments.map((c) => ({ ...c, source: CommentSource.POST }))
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

    return Promise.resolve(sorted.slice(5))
  }

  protected cached<T>(
    kind: 'one' | 'list',
    params: unknown,
    loader: () => Promise<T>
  ): Promise<T> {
    const policy = this.cachePolicy

    if (!policy.enabled) return loader()

    return this.cache.remember(
      {
        table: 'dashboard',
        dependsOn: policy.dependsOn,
        kind,
        params,
        ttl: kind === 'list' ? policy.listTtl : policy.oneTtl
      },
      loader
    )
  }

  /**
   * Marks the cached reads of this table as stale. Call it from any
   * feature-specific method that writes to the repository directly.
   */
  protected async invalidateCache(): Promise<void> {
    await this.cache.invalidate('dashboard')
  }
}

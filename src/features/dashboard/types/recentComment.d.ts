import { CommentStatus } from '../../../../prisma/generated/prisma'

export enum CommentSource {
  MANGA = 'manga',
  CHAPTER = 'chapter',
  POST = 'post'
}

export interface RecentComment {
  id: string
  content: string
  status: CommentStatus
  userId: string
  parentId: string | null
  referenceId: string | null
  createdAt: Date
  updatedAt: Date
  source: CommentSource
  user: {
    id: string
    username: string
    email: string | null
    avatar: string | null
  }
  images: {
    id: string
    createdAt: Date
    updatedAt: Date
    imageUrl: string
  }[]
}

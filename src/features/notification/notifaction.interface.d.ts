export enum NotificationTypes {
  COMMENT_REPLY = 'comment_reply',
  REACTION = 'reaction',
  CHAPTER_RELEASE = 'chapter_release'
}

export interface Notifaction {
  id: number

  title: string

  message: string

  userId: number

  type: NotificationTypes

  link: string | null

  metadata: Record<string, number> // { commentId, mangaId, etc }

  isRead: boolean

  isSeen: boolean

  createdAt: Date

  updatedAt: Date
}

export interface Notifaction {
  id: string

  title: string

  message: string

  userId: string

  type: NotificationTypes

  link: string | null

  metadata: Record<string, number> // { commentId, mangaId, etc }

  isRead: boolean

  isSeen: boolean

  createdAt: Date

  updatedAt: Date
}

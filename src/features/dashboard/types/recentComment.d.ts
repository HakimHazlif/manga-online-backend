export interface RecentComment {
  id: string
  content: string
  status: $Enums.CommentStatus
  userId: string
  parentId: string | null
  referenceId: string | null
  createdAt: Date
  updatedAt: Date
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

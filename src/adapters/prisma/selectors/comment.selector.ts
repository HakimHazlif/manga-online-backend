export const commentSelector = {
  content: true,
  commentableType: true,
  commentableId: true,
  status: true,
  userId: true,
  images: {
    select: { id: true, imageUrl: true, createdAt: true, updatedAt: true }
  }
}
